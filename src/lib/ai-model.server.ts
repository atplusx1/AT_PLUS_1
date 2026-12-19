// Calls the chat model through Lovable AI (the gateway reads LOVABLE_API_KEY on the server).
import { GatewayError, PaymentRequiredError, RateLimitError, streamChatCompletion } from "@lovable.dev/ai-gateway";
import type { AiModelId } from "./ai-models";

type Row = Record<string, unknown>;
export type ChatTurn = { role: "user" | "assistant"; content: string };
export type ModelTool = { name: string; description: string; parameters: Row };
export type ModelResult =
  | { ok: true; text: string; call: { name: string; args: Row } | null; tokensIn: number; tokensOut: number }
  | { ok: false; code: "busy" | "credits" | "upstream"; detail: string };

const isRow = (v: unknown): v is Row => typeof v === "object" && v !== null && !Array.isArray(v);

/** Joins the streamed pieces into the reply text, the tool call (if any) and the token counts. */
export async function collectChat(events: AsyncIterable<unknown>): Promise<ModelResult> {
  let text = "";
  let callName = "";
  let callArgs = "";
  let tokensIn = 0;
  let tokensOut = 0;
  for await (const event of events) {
    if (!isRow(event)) continue;
    const usage = event["usage"];
    if (isRow(usage)) {
      if (typeof usage["prompt_tokens"] === "number") tokensIn = usage["prompt_tokens"];
      if (typeof usage["completion_tokens"] === "number") tokensOut = usage["completion_tokens"];
    }
    const choices = event["choices"];
    const choice = Array.isArray(choices) ? (choices[0] as unknown) : null;
    const delta = isRow(choice) ? choice["delta"] : null;
    if (!isRow(delta)) continue;
    if (typeof delta["content"] === "string") text += delta["content"];
    const calls = delta["tool_calls"];
    if (Array.isArray(calls)) {
      for (const call of calls) {
        // Only the first tool call is used; the assistant takes one action per reply.
        if (!isRow(call) || (typeof call["index"] === "number" && call["index"] > 0)) continue;
        const fn = call["function"];
        if (!isRow(fn)) continue;
        if (typeof fn["name"] === "string" && fn["name"]) callName = fn["name"];
        if (typeof fn["arguments"] === "string") callArgs += fn["arguments"];
      }
    }
  }
  let call: { name: string; args: Row } | null = null;
  if (callName) {
    let args: Row = {};
    try {
      const parsed: unknown = callArgs ? JSON.parse(callArgs) : {};
      if (isRow(parsed)) args = parsed;
    } catch {
      return { ok: false, code: "upstream", detail: `unreadable arguments for ${callName}` };
    }
    call = { name: callName, args };
  }
  if (!text.trim() && !call) return { ok: false, code: "upstream", detail: "empty reply" };
  return { ok: true, text: text.trim(), call, tokensIn, tokensOut };
}

export async function askModel(input: {
  model: AiModelId;
  system: string;
  turns: ChatTurn[];
  temperature: number;
  maxOutputTokens: number;
  tools?: ModelTool[];
}): Promise<ModelResult> {
  try {
    const stream = await streamChatCompletion({
      model: input.model,
      messages: [{ role: "system", content: input.system }, ...input.turns],
      temperature: input.temperature,
      max_completion_tokens: input.maxOutputTokens,
      stream_options: { include_usage: true },
      ...(input.tools?.length
        ? { tools: input.tools.map((tool) => ({ type: "function" as const, function: tool })), tool_choice: "auto" as const }
        : {}),
    });
    return await collectChat(stream);
  } catch (error) {
    if (error instanceof GatewayError) {
      const detail = `${error.code} [${error.httpStatus ?? "-"}] ${error.message}`.slice(0, 480);
      if (error instanceof RateLimitError) return { ok: false, code: "busy", detail };
      if (error instanceof PaymentRequiredError) return { ok: false, code: "credits", detail };
      return { ok: false, code: "upstream", detail };
    }
    return { ok: false, code: "upstream", detail: String(error).slice(0, 480) };
  }
}
