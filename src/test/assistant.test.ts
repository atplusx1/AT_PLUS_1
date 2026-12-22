import { describe, expect, it } from "vitest";
import { mayAsk, resolveDailyLimit, usageOf } from "@/lib/ai-limits";
import { actionAllowed, actionForTool, contentValues } from "@/lib/ai-actions";
import { parseCompletion } from "@/lib/ai-model.server";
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

  it("keeps the owner's Gemini model name and falls back for anything else", () => {
    expect(resolveModel("gemini-3.5-flash-lite")).toBe("gemini-3.5-flash-lite");
    expect(resolveModel("google/gemini-3.1-flash-lite")).toBe("gemini-3.1-flash-lite");
    expect(resolveModel("gpt-x")).toBe("gemini-3.5-flash-lite");
  });

  it("reads Gemini's reply text and tool call", () => {
    expect(parseCompletion({ choices: [{ message: { content: "Hello" } }], usage: { prompt_tokens: 10, completion_tokens: 2 } })).toEqual({ ok: true, text: "Hello", call: null, tokensIn: 10, tokensOut: 2 });
    const tool = parseCompletion({ choices: [{ message: { tool_calls: [{ function: { name: "request_human_support", arguments: '{"reason":"x"}' } }] } }] });
    expect(tool.ok && tool.call).toEqual({ name: "request_human_support", args: { reason: "x" } });
    expect(parseCompletion({ choices: [] }).ok).toBe(false);
  });

  it("never lets a client chat run an admin action, or any action the owner switched off", () => {
    expect(actionAllowed("create_request", false, [])).toBe(true);
    expect(actionAllowed("update_project", false, [])).toBe(false);
    expect(actionAllowed("update_project", true, [])).toBe(true);
    expect(actionAllowed("support_message", false, ["support_message"])).toBe(false);
  });
});

describe("site content the assistant may change", () => {
  it("lets only an admin chat add or edit site content", () => {
    expect(actionAllowed("add_content", true, [])).toBe(true);
    expect(actionAllowed("add_content", false, [])).toBe(false);
    expect(actionAllowed("update_content", false, [])).toBe(false);
    expect(actionAllowed("update_content", true, ["update_content"])).toBe(false);
  });

  it("accepts a new FAQ and a new package with their own fields", () => {
    expect(contentValues({ section: "faq", question_ar: " كم المدة؟ ", answer_ar: "أسبوعان" }, "add")).toEqual({
      ok: true,
      section: "faq",
      values: { question_ar: "كم المدة؟", answer_ar: "أسبوعان" },
    });
    const pack = contentValues({ section: "package", name: "Pro", price: 5000, delivery_days: 10.4, features: ["SEO", " "] }, "add");
    expect(pack.ok && pack.values).toEqual({ name: "Pro", price: 5000, delivery_days: 10, features: ["SEO"] });
  });

  it("refuses a new item without its required fields and an edit that changes nothing", () => {
    expect(contentValues({ section: "faq", question_ar: "س" }, "add")).toMatchObject({ ok: false, problem: "missing" });
    expect(contentValues({ section: "package", current_name: "Pro" }, "update")).toMatchObject({ ok: false, problem: "empty" });
  });

  it("drops anything sensitive or outside the four content sections", () => {
    expect(contentValues({ section: "user_roles", role: "admin" }, "add")).toMatchObject({ ok: false, problem: "section" });
    const edit = contentValues({ section: "package", price: 900, id: "x", role: "admin", client_id: "y", price_usd: 1 }, "update");
    expect(edit.ok && edit.values).toEqual({ price: 900 });
    expect(contentValues({ section: "portfolio", title: "x", live_url: "javascript:alert(1)" }, "add")).toMatchObject({ ok: false, problem: "url" });
  });

  it("offers no tool for deleting or for accounts, roles, payments or settings", () => {
    for (const tool of ["delete_content", "propose_role_change", "propose_payment", "propose_settings_update"]) {
      expect(actionForTool(tool)).toBeNull();
    }
  });
});
