// Calls Google Gemini with the owner's own key (GEMINI_API_KEY, read on the server only).
type Row = Record<string, unknown>;
export type ChatTurn = { role: "user" | "assistant"; content: string };
export type ModelTool = { name: string; description: string; parameters: Row };
export type ModelFailure = "no_key" | "bad_key" | "busy" | "upstream";
export type ModelResult =
  | { ok: true; text: string; call: { name: string; args: Row } | null; tokensIn: number; tokensOut: number }
  | { ok: false; code: ModelFailure; detail: string };

const BASE = "https://generativelanguage.googleapis.com/v1beta/openai";
const isRow = (v: unknown): v is Row => typeof v === "object" && v !== null && !Array.isArray(v);

/** Reads Gemini's answer: the reply text, the first tool call (the assistant takes one action per reply) and the token counts. */
export function parseCompletion(body: unknown): ModelResult {
  if (!isRow(body)) return { ok: false, code: "upstream", detail: "unreadable reply" };
  const usage = isRow(body["usage"]) ? body["usage"] : {};
  const tokensIn = typeof usage["prompt_tokens"] === "number" ? usage["prompt_tokens"] : 0;
  const tokensOut = typeof usage["completion_tokens"] === "number" ? usage["completion_tokens"] : 0;
  const choices = body["choices"];
  const first: unknown = Array.isArray(choices) ? choices[0] : null;
  const message = isRow(first) && isRow(first["message"]) ? first["message"] : {};
  const text = typeof message["content"] === "string" ? message["content"].trim() : "";
  let call: { name: string; args: Row } | null = null;
  const calls = message["tool_calls"];
  const firstCall: unknown = Array.isArray(calls) ? calls[0] : null;
  const fn = isRow(firstCall) && isRow(firstCall["function"]) ? firstCall["function"] : null;
  if (fn && typeof fn["name"] === "string" && fn["name"]) {
    let args: Row = {};
    try {
      const raw = fn["arguments"];
      const parsed: unknown = typeof raw === "string" && raw ? JSON.parse(raw) : raw;
      if (isRow(parsed)) args = parsed;
    } catch {
      return { ok: false, code: "upstream", detail: `unreadable arguments for ${fn["name"]}` };
    }
    call = { name: fn["name"], args };
  }
  if (!text && !call) return { ok: false, code: "upstream", detail: "empty reply" };
  return { ok: true, text, call, tokensIn, tokensOut };
}

/** Why Gemini refused, from its HTTP status. */
export function failureOf(status: number): ModelFailure {
  if (status === 429) return "busy";
  if (status === 401 || status === 403) return "bad_key";
  return "upstream";
}

export async function askModel(input: {
  model: string;
  system: string;
  turns: ChatTurn[];
  temperature: number;
  maxOutputTokens: number;
  tools?: ModelTool[];
}): Promise<ModelResult> {
  const key = process.env["GEMINI_API_KEY"];
  if (!key) return { ok: false, code: "no_key", detail: "GEMINI_API_KEY is not set" };
  try {
    const response = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(60_000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: input.model,
        messages: [{ role: "system", content: input.system }, ...input.turns],
        temperature: input.temperature,
        max_tokens: input.maxOutputTokens,
        ...(input.tools?.length
          ? { tools: input.tools.map((tool) => ({ type: "function", function: tool })), tool_choice: "auto" }
          : {}),
      }),
    });
    const raw = await response.text();
    if (!response.ok) {
      const code = response.status === 400 && /api key/i.test(raw) ? "bad_key" : failureOf(response.status);
      return { ok: false, code, detail: `[${response.status}] ${raw}`.slice(0, 480) };
    }
    return parseCompletion(JSON.parse(raw) as unknown);
  } catch (error) {
    return { ok: false, code: "upstream", detail: String(error).slice(0, 480) };
  }
}

/** The Gemini chat models the owner's key can use, for the picker in the admin panel. */
export async function listGeminiModels(): Promise<string[]> {
  const key = process.env["GEMINI_API_KEY"];
  if (!key) return [];
  const response = await fetch(`${BASE}/models`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`models [${response.status}]`);
  const body: unknown = await response.json();
  const data = isRow(body) && Array.isArray(body["data"]) ? (body["data"] as unknown[]) : [];
  return data
    .map((m) => (isRow(m) && typeof m["id"] === "string" ? m["id"].replace(/^models\//, "") : ""))
    .filter((id) => /^gemini-/.test(id) && !/embedding|image|tts|audio|live|veo|imagen/i.test(id))
    .sort();
}
