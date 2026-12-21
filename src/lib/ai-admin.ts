// Reads and writes for the admin "AI management" screen. They go straight to the database,
// where the rules allow them for admins only.
import { supabase } from "./supabase";

type Json = Record<string, unknown>;

function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}
function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export type AiSettings = {
  enabled: boolean;
  model_name: string;
  temperature: number;
  max_output_tokens: number;
  system_prompt: string;
  persona: string | null;
  welcome_message_ar: string;
  welcome_message_en: string;
  disabled_message_ar: string;
  disabled_message_en: string;
  quick_questions: { ar: string; en: string }[];
  daily_limit_client: number;
  daily_limit_admin: number;
  max_history_messages: number;
  disabled_actions: string[];
};

export async function loadAiSettings(): Promise<AiSettings> {
  const { data, error } = await db().from("ai_settings").select("*").eq("id", 1).single();
  check(error);
  const row = data as Json;
  const quick = Array.isArray(row["quick_questions"]) ? (row["quick_questions"] as unknown[]) : [];
  const actions = Array.isArray(row["disabled_actions"]) ? (row["disabled_actions"] as unknown[]) : [];
  return {
    ...(row as unknown as AiSettings),
    temperature: Number(row["temperature"]),
    quick_questions: quick
      .filter((q): q is Json => typeof q === "object" && q !== null)
      .map((q) => ({ ar: String(q["ar"] ?? ""), en: String(q["en"] ?? "") })),
    disabled_actions: actions.filter((a): a is string => typeof a === "string"),
  };
}

/** A limit typed in the admin panel: a whole number from 0 up; anything else is refused. */
export function parseLimit(value: string): number | null {
  const text = value.trim();
  if (!/^\d{1,6}$/.test(text)) return null;
  return Number(text);
}

export async function saveAiSettings(adminId: string, fields: AiSettings) {
  const { error } = await db()
    .from("ai_settings")
    .update({
      enabled: fields.enabled,
      model_name: fields.model_name,
      temperature: fields.temperature,
      max_output_tokens: fields.max_output_tokens,
      system_prompt: fields.system_prompt,
      persona: fields.persona,
      welcome_message_ar: fields.welcome_message_ar,
      welcome_message_en: fields.welcome_message_en,
      disabled_message_ar: fields.disabled_message_ar,
      disabled_message_en: fields.disabled_message_en,
      quick_questions: fields.quick_questions,
      daily_limit_client: fields.daily_limit_client,
      daily_limit_admin: fields.daily_limit_admin,
      max_history_messages: fields.max_history_messages,
      disabled_actions: fields.disabled_actions,
      updated_by: adminId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);
  check(error);
}

export type UserLimit = { user_id: string; daily_limit: number; note: string | null };

export async function loadUserLimits(): Promise<UserLimit[]> {
  const { data, error } = await db().from("ai_user_limits").select("user_id,daily_limit,note").order("updated_at", { ascending: false });
  check(error);
  return (data ?? []) as UserLimit[];
}

export async function saveUserLimit(adminId: string, limit: UserLimit) {
  const { error } = await db()
    .from("ai_user_limits")
    .upsert({ ...limit, updated_by: adminId, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  check(error);
}

export async function removeUserLimit(userId: string) {
  const { error } = await db().from("ai_user_limits").delete().eq("user_id", userId);
  check(error);
}

export type UsageRow = {
  user_id: string | null;
  kind: string;
  status: string;
  model: string | null;
  tokens_in: number;
  tokens_out: number;
  error_code: string | null;
  error_message: string | null;
  created_at: string;
};

export async function loadUsage(days = 7): Promise<UsageRow[]> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data, error } = await db()
    .from("ai_usage_logs")
    .select("user_id,kind,status,model,tokens_in,tokens_out,error_code,error_message,created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(5000);
  check(error);
  return (data ?? []) as UsageRow[];
}

export type UsageSummary = { replies: number; blocked: number; errors: number; actions: number; tokens: number };

/** Counts for the rows at or after `since` (an ISO time). */
export function summarizeUsage(rows: UsageRow[], since: string): UsageSummary {
  const out: UsageSummary = { replies: 0, blocked: 0, errors: 0, actions: 0, tokens: 0 };
  for (const row of rows) {
    if (row.created_at < since) continue;
    if (row.status === "rate_limited") out.blocked += 1;
    else if (row.status === "error" || row.status === "quota_exceeded") out.errors += 1;
    else if (row.status === "ok" && row.kind === "chat") out.replies += 1;
    else if (row.status === "ok" && row.kind === "action") out.actions += 1;
    out.tokens += (row.tokens_in ?? 0) + (row.tokens_out ?? 0);
  }
  return out;
}

export type FeedbackItem = {
  id: string;
  user_id: string;
  rating: string;
  comment: string | null;
  review_status: string;
  created_at: string;
  answer: string;
};

export async function loadFeedback(): Promise<FeedbackItem[]> {
  const client = db();
  const { data, error } = await client
    .from("ai_feedback")
    .select("id,message_id,user_id,rating,comment,review_status,created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  check(error);
  const rows = (data ?? []) as (Omit<FeedbackItem, "answer"> & { message_id: string })[];
  const ids = rows.map((r) => r.message_id);
  const answers = new Map<string, string>();
  if (ids.length) {
    const { data: messages, error: messageError } = await client.from("ai_messages").select("id,content").in("id", ids);
    check(messageError);
    for (const m of (messages ?? []) as { id: string; content: string }[]) answers.set(m.id, m.content);
  }
  return rows.map((r) => ({ ...r, answer: answers.get(r.message_id) ?? "" }));
}

export async function setFeedbackStatus(adminId: string, id: string, status: "reviewed" | "resolved") {
  const { error } = await db()
    .from("ai_feedback")
    .update({ review_status: status, reviewed_by: adminId, reviewed_at: new Date().toISOString() })
    .eq("id", id);
  check(error);
}

export type KnowledgeEntry = { id: string; title: string; content: string; category: string | null; is_active: boolean; sort_order: number };
export type KnowledgeDraft = Omit<KnowledgeEntry, "id">;

export async function loadKnowledge(): Promise<KnowledgeEntry[]> {
  const { data, error } = await db().from("ai_knowledge").select("id,title,content,category,is_active,sort_order").order("sort_order").order("created_at");
  check(error);
  return (data ?? []) as KnowledgeEntry[];
}

export async function saveKnowledge(id: string | null, values: KnowledgeDraft) {
  const { error } = id ? await db().from("ai_knowledge").update(values).eq("id", id) : await db().from("ai_knowledge").insert(values);
  check(error);
}

export async function deleteKnowledge(id: string) {
  const { error } = await db().from("ai_knowledge").delete().eq("id", id);
  check(error);
}

export type ClientChat = { id: string; user_id: string; title: string | null; message_count: number; handed_off_to_human: boolean; last_message_at: string };

/** Clients' chats with the assistant, newest first. Admins' own admin-mode chats stay private. */
export async function loadClientChats(): Promise<ClientChat[]> {
  const { data, error } = await db()
    .from("ai_conversations")
    .select("id,user_id,title,message_count,handed_off_to_human,last_message_at")
    .eq("mode", "client")
    .order("last_message_at", { ascending: false })
    .limit(100);
  check(error);
  return (data ?? []) as ClientChat[];
}
