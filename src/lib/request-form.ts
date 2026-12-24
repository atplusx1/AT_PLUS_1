import { supabase } from "./supabase";

type L = { ar: string; en: string };

/** Private storage bucket for what clients attach to a website request; files live under `<client id>/<folder>/`. */
export const REQUEST_BUCKET = "request-files";
/** The bucket itself refuses anything larger, whatever the admin sets. */
export const UPLOAD_CEILING_MB = 10;
const SETTINGS_KEY = "request_upload_limits";

export type UploadLimits = { imageMb: number; fileMb: number; maxFiles: number };
export const DEFAULT_UPLOAD_LIMITS: UploadLimits = { imageMb: 1, fileMb: 2, maxFiles: 5 };

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const FILE_EXTENSIONS = ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "zip"];
export const UPLOAD_ACCEPT = [...IMAGE_TYPES, ...FILE_EXTENSIONS.map((e) => `.${e}`)].join(",");

export type UploadProblem = "type" | "image_too_large" | "file_too_large";
type FileInfo = { name: string; type: string; size: number };

const extension = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";
export const isImageUpload = (file: Pick<FileInfo, "type">) => IMAGE_TYPES.includes(file.type);

/** null when the file may be attached; images and other files have separate size limits. */
export function checkUpload(file: FileInfo, limits: UploadLimits): UploadProblem | null {
  const mb = file.size / (1024 * 1024);
  if (isImageUpload(file)) return mb > limits.imageMb ? "image_too_large" : null;
  if (!FILE_EXTENSIONS.includes(extension(file.name))) return "type";
  return mb > limits.fileMb ? "file_too_large" : null;
}

const clamp = (value: unknown, fallback: number, max: number) => {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.min(max, n) : fallback;
};

export function parseUploadLimits(value: unknown): UploadLimits {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return {
    imageMb: clamp(v["imageMb"], DEFAULT_UPLOAD_LIMITS.imageMb, UPLOAD_CEILING_MB),
    fileMb: clamp(v["fileMb"], DEFAULT_UPLOAD_LIMITS.fileMb, UPLOAD_CEILING_MB),
    maxFiles: Math.round(clamp(v["maxFiles"], DEFAULT_UPLOAD_LIMITS.maxFiles, 20)),
  };
}

/** The limits the admin saved, or 1 MB per image and 2 MB per file when none are saved or readable. */
export async function loadUploadLimits(): Promise<UploadLimits> {
  if (!supabase) return DEFAULT_UPLOAD_LIMITS;
  const { data, error } = await supabase.from("system_settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
  if (error) {
    console.error("[requests] upload limits:", error.message);
    return DEFAULT_UPLOAD_LIMITS;
  }
  return parseUploadLimits((data as { value?: unknown } | null)?.value);
}

export async function saveUploadLimits(limits: UploadLimits) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase
    .from("system_settings")
    .upsert({ key: SETTINGS_KEY, value: parseUploadLimits(limits) }, { onConflict: "key" });
  if (error) throw new Error(error.message);
}

export const SITE_TYPES: Record<string, L> = {
  website: { ar: "موقع إلكتروني", en: "Website" },
  ecommerce: { ar: "متجر إلكتروني", en: "E-commerce" },
  landing_page: { ar: "صفحة هبوط", en: "Landing page" },
  ui_ux: { ar: "تصميم واجهات", en: "UI/UX design" },
  web_app: { ar: "تطبيق ويب أو نظام", en: "Web app or system" },
  maintenance: { ar: "صيانة وتطوير", en: "Maintenance and improvements" },
  other: { ar: "أخرى", en: "Other" },
};

export const PAGE_COUNTS: Record<string, L> = {
  one: { ar: "صفحة واحدة", en: "One page" },
  few: { ar: "من 2 إلى 5 صفحات", en: "2 to 5 pages" },
  medium: { ar: "من 6 إلى 10 صفحات", en: "6 to 10 pages" },
  many: { ar: "أكثر من 10 صفحات", en: "More than 10 pages" },
  unsure: { ar: "لست متأكدًا", en: "Not sure yet" },
};

export const SITE_LANGUAGES: Record<string, L> = {
  ar: { ar: "العربية فقط", en: "Arabic only" },
  en: { ar: "الإنجليزية فقط", en: "English only" },
  both: { ar: "العربية والإنجليزية", en: "Arabic and English" },
};

export const FEATURES: Record<string, L> = {
  payments: { ar: "دفع إلكتروني", en: "Online payments" },
  booking: { ar: "حجز مواعيد", en: "Appointment booking" },
  accounts: { ar: "حسابات للمستخدمين", en: "User accounts" },
  dashboard: { ar: "لوحة تحكم", en: "Admin dashboard" },
  blog: { ar: "مدونة أو أخبار", en: "Blog or news" },
  whatsapp: { ar: "زر واتساب", en: "WhatsApp button" },
  contact_form: { ar: "نموذج تواصل", en: "Contact form" },
  seo: { ar: "تهيئة لمحركات البحث", en: "Search engine setup" },
};

export const READY_ASSETS: Record<string, L> = {
  logo: { ar: "شعار", en: "Logo" },
  brand: { ar: "هوية بصرية وألوان", en: "Brand identity and colours" },
  texts: { ar: "نصوص ومحتوى", en: "Texts and content" },
  photos: { ar: "صور وفيديوهات", en: "Photos and videos" },
};

/** Whether the client already owns it, does not, or wants the team to arrange it. */
export const OWNERSHIP: Record<string, L> = {
  yes: { ar: "نعم، متوفر", en: "Yes, I have one" },
  no: { ar: "لا، غير متوفر", en: "No, I don't" },
  help: { ar: "أريد مساعدتكم في توفيره", en: "I want you to arrange it" },
};

export type RequestAttachment = { path: string; name: string; size: number; kind: "image" | "file" };

export type RequestForm = {
  title: string;
  siteType: string;
  description: string;
  businessField: string;
  targetAudience: string;
  pageCount: string;
  siteLanguage: string;
  features: string[];
  otherFeatures: string;
  hasDomain: string;
  domainName: string;
  hasHosting: string;
  readyAssets: string[];
  style: string;
  references: string;
  deadline: string;
  budgetMin: number | null;
  budgetMax: number | null;
};

export const EMPTY_REQUEST_FORM: RequestForm = {
  title: "",
  siteType: "website",
  description: "",
  businessField: "",
  targetAudience: "",
  pageCount: "unsure",
  siteLanguage: "both",
  features: [],
  otherFeatures: "",
  hasDomain: "no",
  domainName: "",
  hasHosting: "no",
  readyAssets: [],
  style: "",
  references: "",
  deadline: "",
  budgetMin: null,
  budgetMax: null,
};

const text = (value: string) => value.trim() || null;
const lines = (value: string) =>
  value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 10);

/**
 * The row columns that hold the answers; the same keys the assistant writes, plus the new ones.
 * `previous` is the saved specs of a request being edited, so answers this form does not show are kept.
 */
export function requestColumns(form: RequestForm, attachments: RequestAttachment[], previous?: { specs: unknown; designPrefs: unknown }) {
  const before = previous ? record(previous.specs) : { source: "client_form" };
  return {
    title: form.title.trim(),
    site_type: form.siteType,
    description: text(form.description),
    budget_min: form.budgetMin,
    budget_max: form.budgetMax,
    specs: {
      ...before,
      business_field: text(form.businessField),
      target_audience: text(form.targetAudience),
      page_count: form.pageCount,
      site_language: form.siteLanguage,
      features: form.features,
      other_features: text(form.otherFeatures),
      has_domain: form.hasDomain,
      domain_name: form.hasDomain === "yes" ? text(form.domainName) : null,
      has_hosting: form.hasHosting,
      ready_assets: form.readyAssets,
      deadline: form.deadline || null,
      attachments,
    },
    design_prefs: { ...(previous ? record(previous.designPrefs) : {}), style: text(form.style), references: lines(form.references) },
  };
}

export type RequestDetails = {
  businessField: string;
  targetAudience: string;
  pageCount: string;
  pages: string[];
  siteLanguage: string;
  features: string[];
  otherFeatures: string;
  hasDomain: string;
  domainName: string;
  hasHosting: string;
  readyAssets: string[];
  deadline: string;
  style: string;
  references: string[];
  attachments: RequestAttachment[];
};

const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
const str = (value: unknown) => (typeof value === "string" ? value : "");
const strList = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && v !== "") : []);

/** Reads a request's saved answers whatever wrote them (this form or the assistant); missing answers come back empty. */
export function readRequestDetails(specs: unknown, designPrefs: unknown): RequestDetails {
  const s = record(specs);
  const d = record(designPrefs);
  const attachments = (Array.isArray(s["attachments"]) ? s["attachments"] : []).flatMap((item): RequestAttachment[] => {
    const a = record(item);
    const path = str(a["path"]);
    if (!path) return [];
    return [{ path, name: str(a["name"]) || path, size: Number(a["size"]) || 0, kind: a["kind"] === "image" ? "image" : "file" }];
  });
  return {
    businessField: str(s["business_field"]),
    targetAudience: str(s["target_audience"]),
    pageCount: str(s["page_count"]),
    pages: strList(s["pages"]),
    siteLanguage: str(s["site_language"]),
    features: strList(s["features"]),
    otherFeatures: str(s["other_features"]),
    hasDomain: str(s["has_domain"]),
    domainName: str(s["domain_name"]),
    hasHosting: str(s["has_hosting"]),
    readyAssets: strList(s["ready_assets"]),
    deadline: str(s["deadline"]),
    style: str(d["style"]),
    references: strList(d["references"]),
    attachments,
  };
}

type SavedRequest = {
  id: string;
  title: string;
  site_type: string;
  description: string | null;
  budget_min: number | null;
  budget_max: number | null;
  specs?: unknown;
  design_prefs?: unknown;
};

/** A saved request as form values, for editing; answers it never had take the form's defaults. */
export function requestToForm(row: Omit<SavedRequest, "id">): RequestForm {
  const d = readRequestDetails(row.specs, row.design_prefs);
  return {
    title: row.title,
    siteType: row.site_type || EMPTY_REQUEST_FORM.siteType,
    description: row.description ?? "",
    businessField: d.businessField,
    targetAudience: d.targetAudience,
    pageCount: d.pageCount || EMPTY_REQUEST_FORM.pageCount,
    siteLanguage: d.siteLanguage || EMPTY_REQUEST_FORM.siteLanguage,
    features: d.features,
    otherFeatures: d.otherFeatures,
    hasDomain: d.hasDomain || EMPTY_REQUEST_FORM.hasDomain,
    domainName: d.domainName,
    hasHosting: d.hasHosting || EMPTY_REQUEST_FORM.hasHosting,
    readyAssets: d.readyAssets,
    style: d.style,
    references: d.references.join("\n"),
    deadline: d.deadline,
    budgetMin: row.budget_min,
    budgetMax: row.budget_max,
  };
}

/** Saves an admin's edit of a request's answers, then deletes the attachments the edit removed. */
export async function updateRequestDetails(row: SavedRequest, form: RequestForm, keep: RequestAttachment[]) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const removed = readRequestDetails(row.specs, row.design_prefs)
    .attachments.filter((a) => !keep.some((k) => k.path === a.path))
    .map((a) => a.path);
  const { data, error } = await supabase
    .from("requests")
    .update({ ...requestColumns(form, keep, { specs: row.specs, designPrefs: row.design_prefs }), updated_at: new Date().toISOString() })
    .eq("id", row.id)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("The request was not updated.");
  if (removed.length) {
    const { error: removeError } = await supabase.storage.from(REQUEST_BUCKET).remove(removed);
    if (removeError) console.error("[requests] removing attachments:", removeError.message);
  }
}

/** Uploads the attachments, then saves the request; nothing is left behind when either step fails. */
export async function createClientRequest(userId: string, form: RequestForm, files: File[]): Promise<string> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const bucket = supabase.storage.from(REQUEST_BUCKET);
  const folder = `${userId}/${crypto.randomUUID()}`;
  const attachments: RequestAttachment[] = [];
  const cleanUp = async () => {
    if (attachments.length) await bucket.remove(attachments.map((a) => a.path));
  };
  for (const [index, file] of files.entries()) {
    const ext = extension(file.name).replace(/[^a-z0-9]/g, "") || "bin";
    const path = `${folder}/${index + 1}.${ext}`;
    const { error } = await bucket.upload(path, file, { contentType: file.type || "application/octet-stream" });
    if (error) {
      await cleanUp();
      throw new Error(`upload: ${error.message}`);
    }
    attachments.push({ path, name: file.name.slice(0, 200), size: file.size, kind: isImageUpload(file) ? "image" : "file" });
  }
  const requestNumber = `REQ-${crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  const { error } = await supabase.from("requests").insert({
    client_id: userId,
    request_number: requestNumber,
    ...requestColumns(form, attachments),
  });
  if (error) {
    await cleanUp();
    throw new Error(error.message);
  }
  return requestNumber;
}

/** A link to one attachment that works for ten minutes, for its owner or an admin. */
export async function attachmentUrl(path: string): Promise<string> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.storage.from(REQUEST_BUCKET).createSignedUrl(path, 600);
  if (error || !data) throw new Error(error?.message ?? "No link");
  return data.signedUrl;
}
