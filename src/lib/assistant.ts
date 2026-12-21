import { isActionType, type ActionType } from "./ai-actions";
import { supabase } from "./supabase";

// The site's own assistant endpoint. It checks the signed-in user's token and enforces the daily limit.
export const ASSISTANT_ENDPOINT = "/api/ai-chat";

export type AssistantRole = "user" | "assistant";
export type AssistantMode = "client" | "admin";
export type AssistantUsage = { used: number | undefined; limit: number | undefined; remaining: number | undefined };
export type AssistantFailure = "auth" | "limit" | "disabled" | "busy" | "network" | "server";
export type AssistantAction = {
  type: ActionType;
  status: "pending" | "running" | "done";
  args: Record<string, unknown>;
  request_number?: string;
  /** Where a support message went: the project or request conversation, or the team's inbox. */
  sent_to?: string;
};
export type Rating = "helpful" | "not_helpful" | "report";

export class AssistantError extends Error {
  kind: AssistantFailure;
  constructor(kind: AssistantFailure, message: string) {
    super(message);
    this.kind = kind;
  }
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const text = (v: unknown) => (typeof v === "string" ? v : "");

/** Reads how much of the daily allowance is used from a reply or from the saved configuration. */
export function extractUsage(body: unknown): AssistantUsage | null {
  if (!isObject(body)) return null;
  for (const source of [body["usage"], body]) {
    if (!isObject(source)) continue;
    const limit = num(source["limit"]) ?? num(source["daily_limit"]);
    const used = num(source["used"]) ?? num(source["used_today"]);
    const remaining =
      num(source["remaining"]) ?? (limit !== undefined && used !== undefined ? Math.max(0, limit - used) : undefined);
    if (remaining !== undefined || limit !== undefined) return { used, limit, remaining };
  }
  return null;
}

/** Turns a failed response into the reason shown to the user. */
export function classifyFailure(status: number, body: unknown): AssistantFailure {
  const code = isObject(body) ? text(body["error"]) : "";
  if (status === 429 || code === "daily_limit") return "limit";
  if (status === 401 || status === 403) return "auth";
  if (code === "disabled") return "disabled";
  if (code === "busy") return "busy";
  return "server";
}

export function parseAction(value: unknown): AssistantAction | null {
  if (!isObject(value)) return null;
  const type = value["type"];
  if (!isActionType(type)) return null;
  const status = value["status"];
  if (status !== "pending" && status !== "running" && status !== "done") return null;
  return {
    type,
    status,
    args: isObject(value["args"]) ? value["args"] : {},
    ...(typeof value["request_number"] === "string" ? { request_number: value["request_number"] } : {}),
    ...(typeof value["sent_to"] === "string" ? { sent_to: value["sent_to"] } : {}),
  };
}

async function call(token: string, payload: Json, signal?: AbortSignal): Promise<Json> {
  let response: Response;
  try {
    response = await fetch(ASSISTANT_ENDPOINT, {
      method: "POST",
      signal: signal ?? null,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new AssistantError("network", "network");
  }
  const raw = await response.text();
  let body: unknown = null;
  try {
    body = JSON.parse(raw);
  } catch {
    // not JSON
  }
  if (!response.ok || !isObject(body)) {
    console.error(`[assistant] request failed [${response.status}]`, raw.slice(0, 300));
    const said = isObject(body) ? text(body["message"]) : "";
    throw new AssistantError(classifyFailure(response.status, body), said || raw.slice(0, 200));
  }
  return body;
}

export type AssistantReply = {
  reply: string;
  conversationId: string;
  messageId: string | null;
  action: AssistantAction | null;
  handedOff: boolean;
  usage: AssistantUsage | null;
};

export async function askAssistant(input: {
  token: string;
  message: string;
  conversationId: string | null;
  mode: AssistantMode;
  lang: "ar" | "en";
  signal?: AbortSignal;
}): Promise<AssistantReply> {
  const body = await call(
    input.token,
    { action: "chat", message: input.message, conversation_id: input.conversationId, mode: input.mode, lang: input.lang },
    input.signal,
  );
  const reply = text(body["reply"]);
  if (!reply) throw new AssistantError("server", "empty reply");
  return {
    reply,
    conversationId: text(body["conversation_id"]),
    messageId: text(body["message_id"]) || null,
    action: parseAction(body["action"]),
    handedOff: body["handed_off"] === true,
    usage: extractUsage(body),
  };
}

export async function confirmAssistantAction(input: {
  token: string;
  conversationId: string;
  messageId: string;
  lang: "ar" | "en";
}): Promise<AssistantAction> {
  const body = await call(input.token, {
    action: "confirm",
    conversation_id: input.conversationId,
    message_id: input.messageId,
    lang: input.lang,
  });
  const action = parseAction(body["action"]);
  if (!action) throw new AssistantError("server", "no action");
  return action;
}

export type AssistantHealth = { ok: boolean; keySet: boolean; model: string; error: string | null };
export async function checkAssistantHealth(token: string): Promise<AssistantHealth> {
  const body = await call(token, { action: "health" });
  return { ok: body["ok"] === true, keySet: body["key_set"] === true, model: text(body["model"]), error: text(body["error"]) || null };
}

/** The Gemini models the owner's key can use (admins only). */
export async function loadGeminiModels(token: string): Promise<{ keySet: boolean; models: string[] }> {
  const body = await call(token, { action: "models" });
  const models = Array.isArray(body["models"]) ? body["models"].filter((m): m is string => typeof m === "string") : [];
  return { keySet: body["key_set"] === true, models };
}

// Reads and writes below go straight to the database; row-level security limits them to the signed-in user.
function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

export type AssistantConfig = {
  enabled: boolean;
  isAdmin: boolean;
  welcome: { ar: string; en: string };
  disabled: { ar: string; en: string };
  quick: { ar: string; en: string }[];
  usage: AssistantUsage | null;
};

export async function loadAssistantConfig(): Promise<AssistantConfig | null> {
  const { data, error } = await db().rpc("ai_client_config");
  if (error) throw new Error(error.message);
  if (!isObject(data)) return null;
  const quick = Array.isArray(data["quick_questions"]) ? data["quick_questions"] : [];
  return {
    enabled: data["enabled"] !== false,
    isAdmin: data["is_admin"] === true,
    welcome: { ar: text(data["welcome_ar"]), en: text(data["welcome_en"]) },
    disabled: { ar: text(data["disabled_ar"]), en: text(data["disabled_en"]) },
    quick: quick.filter(isObject).map((q) => ({ ar: text(q["ar"]), en: text(q["en"]) || text(q["ar"]) })).filter((q) => q.ar),
    usage: extractUsage(data),
  };
}

export type ConversationSummary = { id: string; title: string; lastAt: string; count: number; handedOff: boolean };

export async function listConversations(mode: AssistantMode, search: string): Promise<ConversationSummary[]> {
  let query = db()
    .from("ai_conversations")
    .select("id,title,last_message_at,message_count,handed_off_to_human")
    .eq("mode", mode)
    .eq("is_archived", false)
    .order("last_message_at", { ascending: false })
    .limit(50);
  const term = search.trim().replace(/[%_,()]/g, " ");
  if (term) query = query.ilike("title", `%${term}%`);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return ((data as Json[] | null) ?? []).map((row) => ({
    id: text(row["id"]),
    title: text(row["title"]),
    lastAt: text(row["last_message_at"]),
    count: num(row["message_count"]) ?? 0,
    handedOff: row["handed_off_to_human"] === true,
  }));
}

export type StoredMessage = { id: string; role: AssistantRole; content: string; at: number; action: AssistantAction | null };

export async function loadConversationMessages(conversationId: string): Promise<StoredMessage[]> {
  const { data, error } = await db()
    .from("ai_messages")
    .select("id,role,content,tool_calls,created_at")
    .eq("conversation_id", conversationId)
    .in("role", ["user", "assistant"])
    .order("created_at", { ascending: true })
    .limit(400);
  if (error) throw new Error(error.message);
  return ((data as Json[] | null) ?? []).map((row) => ({
    id: text(row["id"]),
    role: row["role"] === "user" ? "user" : "assistant",
    content: text(row["content"]),
    at: Date.parse(text(row["created_at"])) || Date.now(),
    action: parseAction(row["tool_calls"]),
  }));
}

export async function deleteConversation(conversationId: string) {
  const { error } = await db().from("ai_conversations").delete().eq("id", conversationId);
  if (error) throw new Error(error.message);
}

export async function sendFeedback(input: { messageId: string; conversationId: string; rating: Rating; comment?: string }) {
  const client = db();
  const fields = { rating: input.rating, comment: input.comment?.trim() ? input.comment.trim().slice(0, 1000) : null };
  const { data: existing, error: readError } = await client.from("ai_feedback").select("id").eq("message_id", input.messageId).limit(1);
  if (readError) throw new Error(readError.message);
  const current = (existing as { id: string }[] | null)?.[0];
  const { error } = current
    ? await client.from("ai_feedback").update(fields).eq("id", current.id)
    : await client.from("ai_feedback").insert({ message_id: input.messageId, conversation_id: input.conversationId, ...fields });
  if (error) throw new Error(error.message);
}
