// What the assistant is allowed to do, shared by the server, the chat window and the admin panel.
// Every action is only prepared by the assistant; it runs when the person presses confirm.
import type { L } from "./preferences";

export const ACTIONS = {
  create_request: { tool: "propose_website_request", scope: "client", label: { ar: "إنشاء طلب موقع", en: "Create a website request" } },
  support_message: { tool: "propose_support_message", scope: "client", label: { ar: "إرسال رسالة للدعم", en: "Send a support message" } },
  change_request: { tool: "propose_change_request", scope: "client", label: { ar: "طلب تعديل على مشروع", en: "Request a project change" } },
  update_request: { tool: "propose_request_update", scope: "admin", label: { ar: "تحديث طلب عميل", en: "Update a client request" } },
  update_project: { tool: "propose_project_update", scope: "admin", label: { ar: "تحديث مشروع", en: "Update a project" } },
  message_client: { tool: "propose_client_message", scope: "admin", label: { ar: "إرسال رسالة لعميل", en: "Message a client" } },
  notify_client: { tool: "propose_client_notification", scope: "admin", label: { ar: "إرسال إشعار لعميل", en: "Notify a client" } },
  add_knowledge: { tool: "propose_knowledge_entry", scope: "admin", label: { ar: "إضافة معلومة لقاعدة المعرفة", en: "Add a knowledge entry" } },
  add_content: { tool: "propose_site_content", scope: "admin", label: { ar: "إضافة محتوى للموقع", en: "Add site content" } },
  update_content: { tool: "propose_site_content_edit", scope: "admin", label: { ar: "تعديل محتوى في الموقع", en: "Edit site content" } },
} as const satisfies Record<string, { tool: string; scope: "client" | "admin"; label: L }>;

export type ActionType = keyof typeof ACTIONS;
export const ACTION_TYPES = Object.keys(ACTIONS) as ActionType[];

export const isActionType = (value: unknown): value is ActionType => typeof value === "string" && value in ACTIONS;

export function actionForTool(tool: string): ActionType | null {
  return ACTION_TYPES.find((type) => ACTIONS[type].tool === tool) ?? null;
}

/** Client actions run only in client chats, admin actions only in an admin's admin-mode chat, and never when the owner switched the action off. */
export function actionAllowed(type: ActionType, adminMode: boolean, disabled: readonly unknown[]): boolean {
  if (disabled.includes(type)) return false;
  return ACTIONS[type].scope === (adminMode ? "admin" : "client");
}

// Site content the assistant may add or edit for an admin. Anything outside these sections and
// fields (accounts, roles, payments, settings, deleting) has no tool at all, so it cannot be done.
export type ContentKind = "text" | "long" | "number" | "int" | "bool" | "list" | "url";
type ContentField = { key: string; kind: ContentKind; required?: boolean; label: L };
const publishedField: ContentField = { key: "is_published", kind: "bool", label: { ar: "منشور في الموقع", en: "Published on the site" } };
const orderField: ContentField = { key: "sort_order", kind: "int", label: { ar: "الترتيب", en: "Order" } };

export const CONTENT_SECTIONS = {
  faq: {
    table: "faqs",
    titleKey: "question_ar",
    label: { ar: "الأسئلة الشائعة", en: "FAQs" },
    fields: [
      { key: "question_ar", kind: "text", required: true, label: { ar: "السؤال بالعربية", en: "Question in Arabic" } },
      { key: "answer_ar", kind: "long", required: true, label: { ar: "الإجابة بالعربية", en: "Answer in Arabic" } },
      { key: "question_en", kind: "text", label: { ar: "السؤال بالإنجليزية", en: "Question in English" } },
      { key: "answer_en", kind: "long", label: { ar: "الإجابة بالإنجليزية", en: "Answer in English" } },
      orderField,
    ],
  },
  package: {
    table: "packages",
    titleKey: "name",
    label: { ar: "الباقات", en: "Packages" },
    fields: [
      { key: "name", kind: "text", required: true, label: { ar: "اسم الباقة", en: "Package name" } },
      { key: "price", kind: "number", label: { ar: "السعر", en: "Price" } },
      { key: "delivery_days", kind: "int", label: { ar: "مدة التسليم (أيام)", en: "Delivery time (days)" } },
      { key: "revision_rounds", kind: "int", label: { ar: "عدد جولات التعديل", en: "Revision rounds" } },
      { key: "features", kind: "list", label: { ar: "المميزات", en: "Features" } },
      publishedField,
    ],
  },
  service: {
    table: "services",
    titleKey: "title_ar",
    label: { ar: "الخدمات", en: "Services" },
    fields: [
      { key: "title_ar", kind: "text", required: true, label: { ar: "الاسم بالعربية", en: "Name in Arabic" } },
      { key: "title_en", kind: "text", required: true, label: { ar: "الاسم بالإنجليزية", en: "Name in English" } },
      { key: "summary_ar", kind: "long", label: { ar: "الوصف بالعربية", en: "Description in Arabic" } },
      { key: "summary_en", kind: "long", label: { ar: "الوصف بالإنجليزية", en: "Description in English" } },
      { key: "base_price", kind: "number", label: { ar: "السعر يبدأ من", en: "Starting price" } },
      { key: "estimated_days", kind: "int", label: { ar: "مدة التنفيذ (أيام)", en: "Delivery time (days)" } },
      orderField,
      publishedField,
    ],
  },
  portfolio: {
    table: "portfolio_items",
    titleKey: "title",
    label: { ar: "معرض الأعمال", en: "Portfolio" },
    fields: [
      { key: "title", kind: "text", required: true, label: { ar: "اسم المشروع", en: "Project name" } },
      { key: "category", kind: "text", label: { ar: "التصنيف", en: "Category" } },
      { key: "summary", kind: "long", label: { ar: "نبذة", en: "Summary" } },
      { key: "image_url", kind: "url", label: { ar: "رابط الصورة", en: "Image link" } },
      { key: "live_url", kind: "url", label: { ar: "رابط الموقع", en: "Site link" } },
      publishedField,
    ],
  },
} as const satisfies Record<string, { table: string; titleKey: string; label: L; fields: readonly ContentField[] }>;

export type ContentSection = keyof typeof CONTENT_SECTIONS;
export const CONTENT_SECTION_KEYS = Object.keys(CONTENT_SECTIONS) as ContentSection[];
export const isContentSection = (value: unknown): value is ContentSection => typeof value === "string" && value in CONTENT_SECTIONS;

export type ContentCheck =
  | { ok: true; section: ContentSection; values: Record<string, unknown> }
  | { ok: false; problem: "section" | "missing" | "empty" | "url"; field?: L };

function contentValue(kind: ContentKind, raw: unknown): unknown {
  if (kind === "bool") return typeof raw === "boolean" ? raw : undefined;
  if (kind === "number" || kind === "int") {
    if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0 || raw > 1_000_000_000) return undefined;
    return kind === "int" ? Math.round(raw) : raw;
  }
  if (kind === "list") {
    if (!Array.isArray(raw)) return undefined;
    const items = raw.filter((v): v is string => typeof v === "string").map((v) => v.trim().slice(0, 200)).filter(Boolean).slice(0, 30);
    return items.length ? items : undefined;
  }
  if (typeof raw !== "string") return undefined;
  const text = raw.trim().slice(0, kind === "long" ? 4000 : kind === "url" ? 500 : 300);
  return text || undefined;
}

/** Keeps only the fields that belong to the named site section, in the right type; anything else the model sent is dropped. */
export function contentValues(args: Record<string, unknown>, mode: "add" | "update"): ContentCheck {
  const section = args["section"];
  if (!isContentSection(section)) return { ok: false, problem: "section" };
  const values: Record<string, unknown> = {};
  for (const field of CONTENT_SECTIONS[section].fields as readonly ContentField[]) {
    const value = contentValue(field.kind, args[field.key]);
    if (value === undefined) {
      if (mode === "add" && field.required) return { ok: false, problem: "missing", field: field.label };
      continue;
    }
    if (field.kind === "url" && !/^https?:\/\/\S+$/i.test(value as string)) return { ok: false, problem: "url", field: field.label };
    values[field.key] = value;
  }
  if (!Object.keys(values).length) return { ok: false, problem: "empty" };
  return { ok: true, section, values };
}
