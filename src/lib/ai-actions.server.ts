// The tools Gemini may propose and the code that carries a confirmed action out.
// Writes use the caller's own token, so the database rules decide what that person may change.
import type { SupabaseClient } from "@supabase/supabase-js";
import { ACTIONS, ACTION_TYPES, CONTENT_SECTIONS, CONTENT_SECTION_KEYS, actionAllowed, contentValues, type ActionType, type ContentKind } from "./ai-actions";
import type { ModelTool } from "./ai-model.server";
import { PROJECT_STATUSES, REQUEST_STATUSES } from "./status";

type Row = Record<string, unknown>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = SupabaseClient<any, "public", any>;
type Lang = "ar" | "en";
export type ActionOutcome = { ok: true; result: Row } | { ok: false; message: string };

const str = (v: unknown, max = 4000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const numOrNull = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);
const text = { type: "string" } as const;
const SITE_TYPES = ["website", "ecommerce", "landing_page", "ui_ux", "web_app", "maintenance"];
// "converted" creates a project and stays a manual step in the admin panel.
const SETTABLE_REQUEST_STATUSES = REQUEST_STATUSES.filter((s) => s !== "converted");

const KIND_SCHEMA: Record<ContentKind, Row> = {
  text,
  long: text,
  url: { type: "string", description: "Full link starting with https://" },
  number: { type: "number" },
  int: { type: "number" },
  bool: { type: "boolean" },
  list: { type: "array", items: text },
};
// One flat list of every content field; the server keeps only the ones that belong to the chosen section.
const CONTENT_PROPERTIES: Row = { section: { type: "string", enum: CONTENT_SECTION_KEYS } };
for (const key of CONTENT_SECTION_KEYS) {
  for (const field of CONTENT_SECTIONS[key].fields) CONTENT_PROPERTIES[field.key] = KIND_SCHEMA[field.kind];
}
const CONTENT_FIELDS_HELP =
  "Sections and their fields: faq (question_ar, answer_ar, question_en, answer_en, sort_order); package (name, price, delivery_days, revision_rounds, features, is_published); service (title_ar, title_en, summary_ar, summary_en, base_price, estimated_days, sort_order, is_published); portfolio (title, category, summary, image_url, live_url, is_published). Use only the fields of the chosen section and never invent prices or facts the admin did not give.";

const SCHEMAS: Record<ActionType, { description: string; properties: Row; required: string[] }> = {
  create_request: {
    description:
      "Show the client a summary card of a new website request. Call ONLY after you collected the details and the client said they want to submit. Never invent missing details; ask instead.",
    properties: {
      title: { type: "string", description: "Short request title" },
      site_type: { type: "string", enum: SITE_TYPES },
      description: { type: "string", description: "Organised summary: business, goal, audience, pages, features, design, references, deadline" },
      pages: { type: "array", items: text },
      features: { type: "array", items: text },
      design: { type: "string", description: "Preferred style and colours" },
      references: { type: "array", items: text },
      deadline: text,
      budget_min: { type: "number" },
      budget_max: { type: "number" },
    },
    required: ["title", "site_type", "description"],
  },
  support_message: {
    description:
      "Prepare a written message from the client to the support team. Give project_number or request_number (from the client's data) when the message is about one of them; leave both out for a general message.",
    properties: { subject: text, message: text, project_number: text, request_number: text },
    required: ["subject", "message"],
  },
  change_request: {
    description: "Prepare a change (revision) request on one of the client's own projects.",
    properties: { project_number: text, description: { type: "string", description: "What should be changed, clearly" } },
    required: ["project_number", "description"],
  },
  update_request: {
    description: "Prepare an update to a client request: status, quote, notes or rejection reason. Include only the fields that change.",
    properties: {
      request_number: text,
      status: { type: "string", enum: SETTABLE_REQUEST_STATUSES },
      quoted_price: { type: "number" },
      quoted_days: { type: "number" },
      admin_notes: text,
      rejection_reason: text,
    },
    required: ["request_number"],
  },
  update_project: {
    description: "Prepare an update to a project: status, progress percentage or due date. Include only the fields that change.",
    properties: {
      project_number: text,
      status: { type: "string", enum: [...PROJECT_STATUSES] },
      progress: { type: "number", description: "0 to 100" },
      due_date: { type: "string", description: "YYYY-MM-DD" },
    },
    required: ["project_number"],
  },
  message_client: {
    description: "Prepare a message from the team to a client inside the conversation of a project or a request. Give exactly one of project_number or request_number.",
    properties: { project_number: text, request_number: text, body: text },
    required: ["body"],
  },
  notify_client: {
    description: "Prepare an in-app notification to one client, identified by customer_number from the clients data.",
    properties: { customer_number: { type: "number" }, title: text, body: text },
    required: ["customer_number", "title", "body"],
  },
  add_knowledge: {
    description: "Prepare a new knowledge-base entry the assistant will use when answering clients.",
    properties: { title: text, content: text, category: text },
    required: ["title", "content"],
  },
  add_content: {
    description: `Prepare a new item for the public site: a FAQ, a package, a service or a portfolio item. ${CONTENT_FIELDS_HELP} A FAQ needs question_ar and answer_ar (add the English pair when you can), a package needs name, a service needs title_ar and title_en, a portfolio item needs title.`,
    properties: CONTENT_PROPERTIES,
    required: ["section"],
  },
  update_content: {
    description: `Prepare an edit to an existing site item. current_name is the item's exact current Arabic question (faq), package name, Arabic service name or portfolio title, copied from the data. Include only the fields that change. ${CONTENT_FIELDS_HELP} Items cannot be deleted; to hide one set is_published to false.`,
    properties: { ...CONTENT_PROPERTIES, current_name: { type: "string", description: "Exact current name of the item to edit" } },
    required: ["section", "current_name"],
  },
};

const HANDOFF_TOOL: ModelTool = {
  name: "request_human_support",
  description: "Hand the conversation to a human team member. Call when the client asks for a person or the issue needs human review.",
  parameters: { type: "object", properties: { reason: text }, required: ["reason"] },
};

/** The tools offered to Gemini for this chat: only the actions allowed for the mode and not switched off by the owner. */
export function toolsFor(adminMode: boolean, disabled: readonly unknown[]): ModelTool[] {
  const tools = ACTION_TYPES.filter((type) => actionAllowed(type, adminMode, disabled)).map((type) => ({
    name: ACTIONS[type].tool,
    description: `${SCHEMAS[type].description} Nothing happens until the person presses confirm on the card.`,
    parameters: { type: "object", properties: SCHEMAS[type].properties, required: SCHEMAS[type].required },
  }));
  return adminMode ? tools : [...tools, HANDOFF_TOOL];
}

type Ctx = { db: Db; service: Db; userId: string; email: string; lang: Lang };
const t = (lang: Lang, ar: string, en: string) => (lang === "en" ? en : ar);
const fail = (message: string): ActionOutcome => ({ ok: false, message });

async function one(query: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<Row | null> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data as Row | null) ?? null;
}
async function write(query: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await query;
  if (error) throw new Error(error.message);
}
// A notification is a courtesy; failing to write one never fails the action itself.
async function notify(db: Db, rows: Row[]) {
  if (!rows.length) return;
  const { error } = await db.from("notifications").insert(rows);
  if (error) console.error("[ai-actions] notification failed:", error.message);
}
async function notifyAdmins(service: Db, title: string, body: string) {
  const { data } = await service.from("user_roles").select("user_id").eq("role", "admin");
  const admins = (data as { user_id: string }[] | null) ?? [];
  await notify(service, admins.map((a) => ({ user_id: a.user_id, title, body: body.slice(0, 300), link: "/admin", category: "support" })));
}

/** Finds the project or request a tool call names. `ownerId` limits it to that client's own rows. */
async function findThread(db: Db, args: Row, ownerId?: string) {
  const projectNumber = str(args["project_number"], 60);
  const requestNumber = str(args["request_number"], 60);
  if (projectNumber) {
    let q = db.from("projects").select("id,title,client_id,status").eq("project_number", projectNumber);
    if (ownerId) q = q.eq("client_id", ownerId);
    const row = await one(q.maybeSingle());
    return row ? { kind: "project" as const, row } : null;
  }
  if (requestNumber) {
    let q = db.from("requests").select("id,title,client_id,status,quoted_price").eq("request_number", requestNumber);
    if (ownerId) q = q.eq("client_id", ownerId);
    const row = await one(q.maybeSingle());
    return row ? { kind: "request" as const, row } : null;
  }
  return null;
}

/** Carries out one confirmed action. Throws only on a database failure; a missing or invalid detail comes back as a message. */
export async function runAction(type: ActionType, args: Row, ctx: Ctx): Promise<ActionOutcome> {
  const { db, service, userId, lang } = ctx;
  const notFound = fail(t(lang, "لم أجد الطلب أو المشروع المقصود.", "The request or project was not found."));
  switch (type) {
    case "create_request": {
      const siteType = str(args["site_type"], 60);
      // Created by the server for the signed-in client only; client_id never comes from the model.
      const created = await one(
        service
          .from("requests")
          .insert({
            request_number: `REQ-${crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`,
            client_id: userId,
            title: str(args["title"], 200) || "طلب موقع جديد",
            site_type: SITE_TYPES.includes(siteType) ? siteType : "website",
            description: str(args["description"], 6000),
            specs: { pages: args["pages"] ?? [], features: args["features"] ?? [], deadline: args["deadline"] ?? null, source: "ai_assistant" },
            design_prefs: { style: args["design"] ?? null, references: args["references"] ?? [] },
            budget_min: numOrNull(args["budget_min"]),
            budget_max: numOrNull(args["budget_max"]),
          })
          .select("id,request_number")
          .single(),
      );
      await notifyAdmins(service, "طلب موقع جديد عبر المساعد الذكي", str(args["title"], 200));
      return { ok: true, result: { entity_type: "request", entity_id: created?.["id"], request_number: created?.["request_number"] } };
    }
    case "support_message": {
      const subject = str(args["subject"], 150);
      const message = str(args["message"], 3000);
      if (!message) return fail(t(lang, "نص الرسالة فارغ.", "The message is empty."));
      const thread = await findThread(db, args, userId);
      if (thread) {
        await write(
          db.from("messages").insert({
            sender_id: userId,
            body: subject ? `${subject}\n\n${message}` : message,
            ...(thread.kind === "project" ? { project_id: thread.row["id"] } : { request_id: thread.row["id"] }),
          }),
        );
      } else {
        const profile = await one(db.from("profiles").select("full_name,phone").eq("id", userId).maybeSingle());
        await write(
          db.from("contact_messages").insert({
            name: str(profile?.["full_name"], 100) || ctx.email,
            email: ctx.email,
            phone: str(profile?.["phone"], 30) || null,
            subject: subject || "رسالة دعم من المساعد الذكي",
            message,
          }),
        );
      }
      await notifyAdmins(service, "رسالة دعم جديدة عبر المساعد الذكي", subject || message);
      return { ok: true, result: { sent_to: thread ? thread.kind : "inbox", entity_type: thread?.kind ?? "contact_message", entity_id: thread?.row["id"] ?? null } };
    }
    case "change_request": {
      const description = str(args["description"], 3000);
      const thread = await findThread(db, { project_number: args["project_number"] }, userId);
      if (!thread || !description) return notFound;
      await write(db.from("revisions").insert({ client_id: userId, project_id: thread.row["id"], description }));
      await notifyAdmins(service, "طلب تعديل جديد عبر المساعد الذكي", `${str(thread.row["title"], 100)}: ${description}`);
      return { ok: true, result: { entity_type: "project", entity_id: thread.row["id"] } };
    }
    case "update_request": {
      const thread = await findThread(db, { request_number: args["request_number"] });
      if (!thread) return notFound;
      const fields: Row = {};
      const status = str(args["status"], 40);
      if (status) {
        if (!SETTABLE_REQUEST_STATUSES.some((s) => s === status)) return fail(t(lang, "حالة الطلب غير صحيحة.", "That request status is not valid."));
        fields["status"] = status;
      }
      if (numOrNull(args["quoted_price"]) !== null) fields["quoted_price"] = args["quoted_price"];
      if (numOrNull(args["quoted_days"]) !== null) fields["quoted_days"] = Math.round(args["quoted_days"] as number);
      if (str(args["admin_notes"])) fields["admin_notes"] = str(args["admin_notes"], 2000);
      if (str(args["rejection_reason"])) fields["rejection_reason"] = str(args["rejection_reason"], 2000);
      if (!Object.keys(fields).length) return fail(t(lang, "لا يوجد تغيير لتنفيذه.", "There is nothing to change."));
      await write(db.from("requests").update({ ...fields, updated_at: new Date().toISOString() }).eq("id", thread.row["id"]));
      if ("status" in fields || "quoted_price" in fields) {
        await notify(db, [{ user_id: thread.row["client_id"], title: "تحديث على طلبك", body: `تم تحديث طلبك «${str(thread.row["title"], 120)}». افتح «طلباتي» لمعرفة التفاصيل.`, category: "requests" }]);
      }
      return { ok: true, result: { entity_type: "request", entity_id: thread.row["id"] } };
    }
    case "update_project": {
      const thread = await findThread(db, { project_number: args["project_number"] });
      if (!thread) return notFound;
      const fields: Row = {};
      const status = str(args["status"], 40);
      if (status) {
        if (!PROJECT_STATUSES.some((s) => s === status)) return fail(t(lang, "حالة المشروع غير صحيحة.", "That project status is not valid."));
        fields["status"] = status;
      }
      const progress = numOrNull(args["progress"]);
      if (progress !== null) fields["progress"] = Math.min(100, Math.round(progress));
      const due = str(args["due_date"], 10);
      if (due) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || Number.isNaN(Date.parse(due))) return fail(t(lang, "تاريخ التسليم غير صحيح.", "That due date is not valid."));
        fields["due_date"] = due;
      }
      if (!Object.keys(fields).length) return fail(t(lang, "لا يوجد تغيير لتنفيذه.", "There is nothing to change."));
      await write(db.from("projects").update(fields).eq("id", thread.row["id"]));
      if ("status" in fields && fields["status"] !== thread.row["status"]) {
        await notify(db, [{ user_id: thread.row["client_id"], title: "تحديث على مشروعك", body: `تم تحديث حالة مشروعك «${str(thread.row["title"], 120)}».`, category: "projects" }]);
      }
      return { ok: true, result: { entity_type: "project", entity_id: thread.row["id"] } };
    }
    case "message_client": {
      const body = str(args["body"], 4000);
      const thread = await findThread(db, args);
      if (!thread || !body) return notFound;
      await write(
        db.from("messages").insert({ sender_id: userId, body, ...(thread.kind === "project" ? { project_id: thread.row["id"] } : { request_id: thread.row["id"] }) }),
      );
      await notify(db, [{ user_id: thread.row["client_id"], title: "رد جديد من فريق AT_PLUS_1", body: `لديك رد جديد بخصوص «${str(thread.row["title"], 120)}». افتح «المحادثات» لقراءته.`, category: "messages" }]);
      return { ok: true, result: { entity_type: thread.kind, entity_id: thread.row["id"] } };
    }
    case "notify_client": {
      const title = str(args["title"], 150);
      const number = numOrNull(args["customer_number"]);
      if (number === null || !title) return fail(t(lang, "بيانات الإشعار ناقصة.", "The notification details are incomplete."));
      const client = await one(db.from("profiles").select("id").eq("customer_number", number).maybeSingle());
      if (!client) return fail(t(lang, "لم أجد عميلًا بهذا الرقم.", "No client has that number."));
      await write(db.from("notifications").insert({ user_id: client["id"], title, body: str(args["body"], 1000) || null }));
      return { ok: true, result: { entity_type: "profile", entity_id: client["id"] } };
    }
    case "add_knowledge": {
      const title = str(args["title"], 200);
      const content = str(args["content"], 6000);
      if (!title || !content) return fail(t(lang, "العنوان أو المحتوى ناقص.", "The title or the content is missing."));
      const created = await one(db.from("ai_knowledge").insert({ title, content, category: str(args["category"], 60) || null }).select("id").single());
      return { ok: true, result: { entity_type: "ai_knowledge", entity_id: created?.["id"] } };
    }
    case "add_content":
    case "update_content": {
      const checked = contentValues(args, type === "add_content" ? "add" : "update");
      if (!checked.ok) {
        const field = checked.field ? t(lang, checked.field.ar, checked.field.en) : "";
        const messages = {
          section: t(lang, "قسم المحتوى غير معروف.", "That content section is not known."),
          missing: t(lang, `حقل مطلوب ناقص: ${field}.`, `A required field is missing: ${field}.`),
          empty: t(lang, "لا يوجد تغيير لتنفيذه.", "There is nothing to change."),
          url: t(lang, `الرابط غير صحيح: ${field}. يجب أن يبدأ بـ https://`, `That link is not valid: ${field}. It must start with https://`),
        };
        return fail(messages[checked.problem]);
      }
      const { table, titleKey } = CONTENT_SECTIONS[checked.section];
      // Written with the admin's own token: the database rules refuse anyone who is not an admin.
      if (type === "add_content") {
        const created = await one(db.from(table).insert(checked.values).select("id").single());
        return { ok: true, result: { entity_type: table, entity_id: created?.["id"] } };
      }
      const wanted = str(args["current_name"], 300).toLowerCase();
      const { data: existing, error } = await db.from(table).select(`id,${titleKey}`).limit(500);
      if (error) throw new Error(error.message);
      const matches = ((existing as Row[] | null) ?? []).filter((row) => str(row[titleKey], 300).toLowerCase() === wanted);
      if (!wanted || !matches.length) return fail(t(lang, "لم أجد عنصرًا بهذا الاسم في هذا القسم.", "No item with that name was found in this section."));
      if (matches.length > 1) return fail(t(lang, "يوجد أكثر من عنصر بهذا الاسم. عدّله من «محتوى الموقع».", "More than one item has that name. Edit it under “Site content”."));
      await write(db.from(table).update(checked.values).eq("id", matches[0]?.["id"]));
      return { ok: true, result: { entity_type: table, entity_id: matches[0]?.["id"] } };
    }
  }
}
