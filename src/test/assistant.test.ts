import { describe, expect, it } from "vitest";
import { mayAsk, resolveDailyLimit, usageOf } from "@/lib/ai-limits";
import { collectChat } from "@/lib/ai-model.server";
import { resolveModel } from "@/lib/ai-models";
import { classifyFailure, extractUsage, parseAction } from "@/lib/assistant";

const settings = { daily_limit_client: 30, daily_limit_admin: 200 };

describe("daily assistant limit", () => {
  it("uses the limit the owner set for the caller's role", () => {
    expect(resolveDailyLimit(undefined, false, settings)).toBe(30);
    expect(resolveDailyLimit(null, true, settings)).toBe(200);
  });

  it("lets the owner's per-user limit win, including zero", () => {
    expect(resolveDailyLimit(5, false, settings)).toBe(5);
    expect(resolveDailyLimit(0, true, settings)).toBe(0);
  });

  it("blocks a message once today's replies reach the limit", () => {
    expect(mayAsk(29, 30)).toBe(true);
    expect(mayAsk(30, 30)).toBe(false);
    expect(mayAsk(0, 0)).toBe(false);
    expect(usageOf(31, 30)).toEqual({ used: 31, limit: 30, remaining: 0 });
  });
});

describe("assistant replies", () => {
  it("reads the remaining daily allowance", () => {
    expect(extractUsage({ reply: "x", usage: { used: 7, limit: 20 } })).toEqual({ used: 7, limit: 20, remaining: 13 });
    expect(extractUsage({ daily_limit: 30, used_today: 4, remaining: 26 })).toEqual({ used: 4, limit: 30, remaining: 26 });
    expect(extractUsage({ reply: "x" })).toBeNull();
  });

  it("tells a reached daily limit apart from other failures", () => {
    expect(classifyFailure(429, { error: "daily_limit" })).toBe("limit");
    expect(classifyFailure(401, { error: "unauthorized" })).toBe("auth");
    expect(classifyFailure(503, { error: "disabled" })).toBe("disabled");
    expect(classifyFailure(503, { error: "busy" })).toBe("busy");
    expect(classifyFailure(503, { error: "unavailable" })).toBe("server");
  });

  it("only accepts a request card it understands", () => {
    expect(parseAction({ type: "create_request", status: "pending", args: { title: "x" } })?.status).toBe("pending");
    expect(parseAction({ type: "delete_everything", status: "pending" })).toBeNull();
    expect(parseAction(null)).toBeNull();
  });

  it("falls back to the default model when the saved one is not offered", () => {
    expect(resolveModel("gemini-3.5-flash-lite")).toBe("google/gemini-3.8-flash");
    expect(resolveModel("google/gemini-3.1-flash-lite")).toBe("google/gemini-3.1-flash-lite");
  });

  it("joins a streamed reply and a streamed tool call", async () => {
    async function* stream(events: unknown[]) {
      for (const event of events) yield event;
    }
    const textResult = await collectChat(
      stream([
        { choices: [{ delta: { content: "He" } }] },
        { choices: [{ delta: { content: "llo" } }] },
        { choices: [], usage: { prompt_tokens: 10, completion_tokens: 2 } },
      ]),
    );
    expect(textResult).toEqual({ ok: true, text: "Hello", call: null, tokensIn: 10, tokensOut: 2 });
    const toolResult = await collectChat(
      stream([
        { choices: [{ delta: { tool_calls: [{ index: 0, function: { name: "request_human_support", arguments: '{"rea' } }] } }] },
        { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: 'son":"x"}' } }] } }] },
      ]),
    );
    expect(toolResult.ok && toolResult.call).toEqual({ name: "request_human_support", args: { reason: "x" } });
    expect((await collectChat(stream([]))).ok).toBe(false);
  });
});
