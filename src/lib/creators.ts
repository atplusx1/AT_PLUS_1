import type { L } from "./preferences";
import { supabase } from "./supabase";

// ---------- shapes returned by the database ----------
export const PLATFORMS = ["facebook", "instagram", "tiktok", "youtube", "other"] as const;
export const PLATFORM_LABELS: Record<string, L> = {
  facebook: { ar: "فيسبوك", en: "Facebook" },
  instagram: { ar: "إنستجرام", en: "Instagram" },
  tiktok: { ar: "تيك توك", en: "TikTok" },
  youtube: { ar: "يوتيوب", en: "YouTube" },
  other: { ar: "أخرى", en: "Other" },
};

export type Creator = {
  id: string;
  name: string;
  social_url: string | null;
  platform: string;
  contact: string | null;
  discount_percent: number;
  commission_percent: number;
  attribution_days: number;
  status: "active" | "suspended";
  ref_code: string;
  discount_code: string;
  link_revoked: boolean;
  user_id: string | null;
  claimed_at: string | null;
  created_at: string;
};

export type CreatorNumbers = {
  id: string;
  visits: number;
  visitors: number;
  registered: number;
  customers: number;
  requests: number;
  code_requests: number;
  paid_customers: number;
  sales: number;
  commission: number;
  cost: number;
  refunded: number;
};
export type SeriesPoint = { day: string; visits: number; registered: number; paid: number };
export type CreatorOverview = { creators: CreatorNumbers[]; series: SeriesPoint[] };
export type CreatorRow = Creator & CreatorNumbers;

export type RequestState = "none" | "new" | "under_review" | "in_progress" | "completed" | "rejected";
export type PaymentState = "unpaid" | "pending" | "confirmed" | "refunded";

export type DetailCustomer = {
  client_id: string;
  name: string | null;
  customer_number: number | null;
  client_status: string;
  registered_at: string;
  attributed_at: string;
  method: string;
  new_account: boolean;
  first_creator: string | null;
  first_touch_at: string | null;
  first_source: string | null;
  last_creator: string | null;
  last_touch_at: string | null;
  last_source: string | null;
  requests: number;
  discount_code: string | null;
  request_status: RequestState;
  payment_status: PaymentState;
  paid_total: number;
};
export type DetailPayment = {
  payment_id: string;
  client_id: string;
  client_name: string | null;
  project: string | null;
  amount: number;
  currency: string | null;
  method: string | null;
  status: string | null;
  created_at: string;
  confirmed_at: string | null;
  confirmed_by: string | null;
  commission_percent: number | null;
  commission_amount: number | null;
  cost: number | null;
  sale_status: string | null;
};
export type DetailSource = { at: string; creator: string; source: string | null; path: string | null; client_name: string | null; own: boolean };
export type CreatorDetail = {
  customers: DetailCustomer[];
  payments: DetailPayment[];
  sources: DetailSource[];
  access: { pending: boolean; issued_at?: string; expires_at?: string };
  account_name: string | null;
};

export type CreatorSettings = { suspend_disables_link: boolean; suspend_disables_code: boolean };
export type AuditLog = { id: number; actor_id: string | null; action: string; creator_id: string | null; entity_id: string | null; details: Record<string, unknown>; created_at: string };

/** What a creator sees about themselves: counts and statuses only, never money or customer identities. */
export type MyDashboard = {
  creator: {
    name: string;
    platform: string;
    status: string;
    ref_code: string;
    discount_code: string;
    discount_percent: number;
    attribution_days: number;
    link_active: boolean;
    code_active: boolean;
  };
  totals: { visits: number; requests: number; registered: number; paid: number };
  customers: { ref: string; registered_at: string; client_status: string; request_status: RequestState; payment_status: PaymentState }[];
  series: SeriesPoint[];
};

export type CreatorInput = {
  name: string;
  social_url: string;
  platform: string;
  contact: string;
  discount: number;
  commission: number;
  days: number;
  status: string;
  discount_code: string;
  ref_code: string;
};

// ---------- labels ----------
export const REQUEST_STATE_LABELS: Record<RequestState, L> = {
  none: { ar: "لا يوجد طلب", en: "No request" },
  new: { ar: "جديد", en: "New" },
  under_review: { ar: "قيد المراجعة", en: "Under review" },
  in_progress: { ar: "قيد التنفيذ", en: "In progress" },
  completed: { ar: "مكتمل", en: "Completed" },
  rejected: { ar: "مرفوض", en: "Rejected" },
};
export const PAYMENT_STATE_LABELS: Record<PaymentState, L> = {
  unpaid: { ar: "لم يدفع", en: "Not paid" },
  pending: { ar: "في انتظار التأكيد", en: "Awaiting confirmation" },
  confirmed: { ar: "تم تأكيد الدفع", en: "Payment confirmed" },
  refunded: { ar: "مسترد", en: "Refunded" },
};
export const AUDIT_LABELS: Record<string, L> = {
  creator_created: { ar: "إنشاء مسوّق", en: "Creator created" },
  creator_updated: { ar: "تعديل بيانات مسوّق", en: "Creator updated" },
  creator_suspended: { ar: "إيقاف مسوّق", en: "Creator suspended" },
  creator_reactivated: { ar: "إعادة تفعيل مسوّق", en: "Creator reactivated" },
  link_revoked: { ar: "إلغاء رابط الإحالة", en: "Referral link revoked" },
  link_restored: { ar: "استعادة رابط الإحالة", en: "Referral link restored" },
  access_regenerated: { ar: "إعادة توليد رابط اللوحة", en: "Dashboard link regenerated" },
  access_revoked: { ar: "إلغاء الوصول للوحة", en: "Dashboard access revoked" },
  access_claimed: { ar: "ربط حساب المسوّق باللوحة", en: "Dashboard linked to an account" },
  settings_updated: { ar: "تغيير الإعدادات", en: "Settings changed" },
  payment_confirmed: { ar: "تأكيد دفعة", en: "Payment confirmed" },
  payment_reversed: { ar: "التراجع عن دفعة", en: "Payment reversed" },
  payment_amount_changed: { ar: "تغيير مبلغ دفعة", en: "Payment amount changed" },
  sale_cost_set: { ar: "تحديد تكلفة الخدمة", en: "Service cost set" },
  sale_voided: { ar: "إلغاء بيعة", en: "Sale voided" },
};

// ---------- errors ----------
const ERRORS: Record<string, L> = {
  CR_NAME: { ar: "اكتب اسم المسوّق (من حرفين إلى 80 حرفًا).", en: "Enter the creator's name (2 to 80 characters)." },
  CR_URL: { ar: "رابط الحساب يجب أن يبدأ بـ http:// أو https://.", en: "The account link must start with http:// or https://." },
  CR_PLATFORM: { ar: "اختر منصة من القائمة.", en: "Choose a platform from the list." },
  CR_CONTACT: { ar: "وسيلة التواصل طويلة جدًا (160 حرفًا كحد أقصى).", en: "The contact is too long (160 characters at most)." },
  CR_PERCENT: { ar: "نسبة الخصم ونسبة العمولة بين 0 و100.", en: "Discount and commission must be between 0 and 100." },
  CR_DAYS: { ar: "مدة الإحالة بين يوم و365 يومًا.", en: "The attribution period must be between 1 and 365 days." },
  CR_STATUS: { ar: "الحالة غير صحيحة.", en: "The status is not valid." },
  CR_FORBIDDEN: { ar: "هذا الإجراء متاح للإدارة فقط.", en: "Only an admin can do this." },
  CR_AUTH: { ar: "سجّل الدخول أولًا.", en: "Sign in first." },
  CR_CODE_FORMAT: { ar: "كود الخصم: حروف إنجليزية وأرقام فقط، يبدأ بحرف، من 3 إلى 24 خانة.", en: "Discount code: English letters and digits only, starting with a letter, 3 to 24 characters." },
  CR_REF_FORMAT: { ar: "كود الرابط: حروف إنجليزية وأرقام فقط، يبدأ بحرف، من 3 إلى 20 خانة.", en: "Link code: English letters and digits only, starting with a letter, 3 to 20 characters." },
  CR_CODE_TAKEN: { ar: "كود الخصم مستخدم لمسوّق آخر. اختر كودًا مختلفًا.", en: "This discount code belongs to another creator. Choose a different one." },
  CR_REF_TAKEN: { ar: "كود الرابط مستخدم لمسوّق آخر. اختر كودًا مختلفًا.", en: "This link code belongs to another creator. Choose a different one." },
  CR_NOT_FOUND: { ar: "العنصر غير موجود.", en: "This item was not found." },
  CR_ALREADY_PAID: { ar: "هذه الدفعة مؤكدة بالفعل.", en: "This payment is already confirmed." },
  CR_AMOUNT: { ar: "أدخل مبلغًا صحيحًا.", en: "Enter a valid amount." },
  CR_ADMIN_ACCOUNT: { ar: "حساب الإدارة لا يمكن ربطه بلوحة مسوّق. ادخل بحساب المسوّق.", en: "An admin account cannot be linked to a creator dashboard. Sign in with the creator's account." },
  CR_LINK_INVALID: { ar: "رابط اللوحة غير صالح أو انتهت صلاحيته أو استُخدم من قبل. اطلب رابطًا جديدًا من الإدارة.", en: "This dashboard link is invalid, expired or already used. Ask the admin for a new one." },
  CR_ALREADY_CREATOR: { ar: "هذا الحساب مربوط بلوحة مسوّق آخر.", en: "This account is already linked to another creator dashboard." },
  CR_CODE_LATE: { ar: "انتهت مهلة إضافة كود الخصم لهذا الطلب.", en: "The time to add a discount code to this request has passed." },
  CR_CODE_INVALID: { ar: "كود الخصم غير صالح.", en: "The discount code is not valid." },
  CR_CODE_SELF: { ar: "لا يمكنك استخدام هذا الكود من حسابك.", en: "You cannot use this code from your own account." },
  CR_CODE_USED: { ar: "تم تطبيق كود خصم على هذا الطلب من قبل.", en: "A discount code was already applied to this request." },
};
const GENERAL: L = { ar: "تعذّر تنفيذ العملية. حاول مرة أخرى.", en: "Could not complete this. Please try again." };

/** The message shown for a failed creator action; an unknown failure gets a general one. */
export function creatorError(cause: unknown): L {
  const message = cause instanceof Error ? cause.message : typeof cause === "object" && cause !== null && "message" in cause ? String(cause.message) : String(cause ?? "");
  const code = /CR_[A-Z_]+/.exec(message)?.[0];
  if (code && ERRORS[code]) return ERRORS[code];
  if (/creators_discount_code_key/.test(message)) return ERRORS["CR_CODE_TAKEN"] ?? GENERAL;
  if (/creators_ref_code_key/.test(message)) return ERRORS["CR_REF_TAKEN"] ?? GENERAL;
  return GENERAL;
}

// ---------- pure rules ----------
/** A creator's link code: starts with a letter, so it never collides with the numeric customer-invite ?ref=. */
export function creatorRef(value: string | null | undefined): string | null {
  const ref = (value ?? "").trim().toUpperCase();
  return /^[A-Z][A-Z0-9]{2,19}$/.test(ref) ? ref : null;
}
export const referralLink = (origin: string, ref: string) => `${origin}/?ref=${ref}`;
export const claimLink = (origin: string, token: string) => `${origin}/creator/claim?token=${token}`;

export type Analytics = {
  creators: number;
  visits: number;
  registered: number;
  requests: number;
  paidCustomers: number;
  sales: number;
  discountsUsed: number;
  commission: number;
  cost: number;
  net: number;
  refunded: number;
  /** Paying customers per 100 visits; 0 when there were no visits. */
  conversion: number;
};
const round2 = (value: number) => Math.round(value * 100) / 100;

/** Totals across creators. Net revenue is confirmed sales minus commissions and service cost. */
export function analytics(rows: CreatorNumbers[]): Analytics {
  const sum = (key: keyof Omit<CreatorNumbers, "id">) => round2(rows.reduce((total, row) => total + Number(row[key] ?? 0), 0));
  const visits = sum("visits");
  const paidCustomers = sum("paid_customers");
  const sales = sum("sales");
  const commission = sum("commission");
  const cost = sum("cost");
  return {
    creators: rows.length,
    visits,
    registered: sum("registered"),
    requests: sum("requests"),
    paidCustomers,
    sales,
    discountsUsed: sum("code_requests"),
    commission,
    cost,
    net: round2(sales - commission - cost),
    refunded: sum("refunded"),
    conversion: visits > 0 ? round2((paidCustomers / visits) * 100) : 0,
  };
}

const EMPTY_NUMBERS: Omit<CreatorNumbers, "id"> = { visits: 0, visitors: 0, registered: 0, customers: 0, requests: 0, code_requests: 0, paid_customers: 0, sales: 0, commission: 0, cost: 0, refunded: 0 };
/** Each creator with their numbers for the chosen period; a creator the overview did not return counts as zero. */
export function mergeCreators(creators: Creator[], numbers: CreatorNumbers[]): CreatorRow[] {
  const byId = new Map(numbers.map((n) => [n.id, n]));
  return creators.map((c) => ({ ...EMPTY_NUMBERS, ...byId.get(c.id), ...c }));
}

export function toCsv(head: string[], rows: unknown[][]): string {
  const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [head.map(cell).join(","), ...rows.map((r) => r.map(cell).join(","))].join("\n");
}
export function creatorsCsv(rows: CreatorRow[], origin: string): string {
  return toCsv(
    ["name", "platform", "status", "discount_code", "discount_percent", "commission_percent", "referral_link", "visits", "registered", "requests", "paid_customers", "sales", "commission", "cost", "net"],
    rows.map((r) => [r.name, r.platform, r.status, r.discount_code, r.discount_percent, r.commission_percent, referralLink(origin, r.ref_code), r.visits, r.registered, r.requests, r.paid_customers, r.sales, r.commission, r.cost, round2(r.sales - r.commission - r.cost)]),
  );
}
export function detailCsv(detail: CreatorDetail): string {
  return toCsv(
    ["customer", "customer_number", "registered_at", "method", "requests", "discount_code", "request_status", "payment_status", "paid_total", "first_source", "last_source"],
    detail.customers.map((c) => [c.name, c.customer_number, c.registered_at, c.method, c.requests, c.discount_code, c.request_status, c.payment_status, c.paid_total, c.first_source, c.last_source]),
  );
}

// ---------- database calls ----------
function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}
async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

const CREATOR_COLUMNS = "id,name,social_url,platform,contact,discount_percent,commission_percent,attribution_days,status,ref_code,discount_code,link_revoked,user_id,claimed_at,created_at";

export async function loadCreatorsAdmin(from: string | null, to: string | null) {
  const client = db();
  const [creators, overview, settings] = await Promise.all([
    client.from("creators").select(CREATOR_COLUMNS).order("created_at", { ascending: false }).limit(1000),
    rpc<CreatorOverview>("creator_admin_overview", { p_from: from, p_to: to }),
    client.from("creator_settings").select("suspend_disables_link,suspend_disables_code").eq("id", 1).maybeSingle(),
  ]);
  if (creators.error) throw new Error(creators.error.message);
  if (settings.error) throw new Error(settings.error.message);
  return {
    rows: mergeCreators((creators.data ?? []) as Creator[], overview.creators),
    series: overview.series,
    settings: (settings.data ?? { suspend_disables_link: true, suspend_disables_code: true }) as CreatorSettings,
  };
}
export async function loadAuditLogs(): Promise<AuditLog[]> {
  const { data, error } = await db().from("creator_audit_logs").select("id,actor_id,action,creator_id,entity_id,details,created_at").order("created_at", { ascending: false }).limit(300);
  if (error) throw new Error(error.message);
  return (data ?? []) as AuditLog[];
}

const args = (input: CreatorInput) => ({
  p_name: input.name,
  p_social_url: input.social_url,
  p_platform: input.platform,
  p_contact: input.contact,
  p_discount: input.discount,
  p_commission: input.commission,
  p_days: input.days,
});
export const suggestCodes = (name: string, discount: number) => rpc<{ ref_code: string | null; discount_code: string | null }>("creator_admin_suggest", { p_name: name, p_discount: discount });
export const createCreator = (input: CreatorInput) =>
  rpc<{ id: string; ref_code: string; discount_code: string; access_token: string }>("creator_admin_create", {
    ...args(input),
    p_status: input.status,
    p_discount_code: input.discount_code || null,
    p_ref_code: input.ref_code || null,
  });
export const updateCreator = (id: string, input: CreatorInput) => rpc<void>("creator_admin_update", { p_id: id, ...args(input), p_discount_code: input.discount_code, p_ref_code: input.ref_code });
export const setCreatorStatus = (id: string, status: "active" | "suspended") => rpc<void>("creator_admin_set_status", { p_id: id, p_status: status });
export const setCreatorLink = (id: string, revoked: boolean) => rpc<void>("creator_admin_set_link", { p_id: id, p_revoked: revoked });
export const newCreatorAccess = (id: string) => rpc<string>("creator_admin_new_access", { p_id: id });
export const revokeCreatorAccess = (id: string) => rpc<void>("creator_admin_revoke_access", { p_id: id });
export const saveCreatorSettings = (s: CreatorSettings) => rpc<void>("creator_admin_set_settings", { p_link: s.suspend_disables_link, p_code: s.suspend_disables_code });
export const confirmCreatorPayment = (paymentId: string) => rpc<void>("creator_admin_confirm_payment", { p_payment: paymentId });
export const setSaleCost = (paymentId: string, cost: number) => rpc<void>("creator_admin_set_cost", { p_payment: paymentId, p_cost: cost });
export const loadCreatorDetail = (id: string) => rpc<CreatorDetail>("creator_admin_detail", { p_creator: id });

export const claimCreatorAccess = (token: string) => rpc<boolean>("creator_claim", { p_token: token });
export const loadMyDashboard = () => rpc<MyDashboard | null>("creator_my_dashboard");
export const checkDiscountCode = (code: string) => rpc<{ ok: boolean; percent?: number }>("creator_check_code", { p_code: code });
export const applyDiscountCode = (requestNumber: string, code: string) => rpc<{ percent: number }>("creator_use_code", { p_request_number: requestNumber, p_code: code });

/** Live refresh for the admin screen. Returns the unsubscribe. */
export function subscribeToCreators(onChange: () => void) {
  const client = db();
  let channel = client.channel(`admin-creators-${Math.random().toString(36).slice(2)}`);
  for (const table of ["creator_visits", "creator_sales", "creator_attributions", "creator_requests", "creators"]) {
    channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, onChange);
  }
  channel.subscribe();
  return () => void client.removeChannel(channel);
}

// ---------- visit tracking in the browser ----------
const VISITOR_KEY = "atp_visitor";
const REF_KEY = "atp_creator_ref";
const ATTACHED_KEY = "atp_creator_attached";
const CLAIM_KEY = "atp_creator_claim";
const REF_DAYS = 30;

function storage(kind: "local" | "session"): Storage | null {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

/** This browser's stable visitor id; created the first time it is needed. null when storage is blocked. */
export function visitorKey(create: boolean): string | null {
  const store = storage("local");
  if (!store) return null;
  const saved = store.getItem(VISITOR_KEY);
  if (saved && /^[0-9a-f-]{36}$/i.test(saved)) return saved;
  if (!create) return null;
  const key = crypto.randomUUID();
  store.setItem(VISITOR_KEY, key);
  return key;
}

/** The first visit source worth recording: the referring site when it is another site, else utm_source. */
export function visitSource(referrer: string, search: string, host: string): string | null {
  let external = "";
  try {
    if (referrer && new URL(referrer).host !== host) external = referrer;
  } catch {
    external = "";
  }
  return external || new URLSearchParams(search).get("utm_source") || null;
}

/** Records a creator-link visit when the address carries ?ref=CODE, then takes the code out of the address. */
export async function trackCreatorVisit(): Promise<void> {
  if (typeof window === "undefined" || !supabase) return;
  const url = new URL(window.location.href);
  const ref = creatorRef(url.searchParams.get("ref"));
  if (!ref) return;
  url.searchParams.delete("ref");
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  if (navigator.webdriver) return;
  const key = visitorKey(true);
  if (!key) return;
  storage("local")?.setItem(REF_KEY, JSON.stringify({ ref, until: Date.now() + REF_DAYS * 86400000 }));
  const { error } = await supabase.rpc("creator_track_visit", {
    p_ref: ref,
    p_visitor: key,
    p_source: visitSource(document.referrer, url.search, window.location.host),
    p_path: url.pathname,
  });
  if (error) console.error("[creators] visit not recorded:", error.message);
}

/** Once per account in this browser, links the signed-in customer to the creator link they came through. */
export async function attachCreatorVisitor(userId: string): Promise<void> {
  if (typeof window === "undefined" || !supabase) return;
  const store = storage("local");
  if (store?.getItem(ATTACHED_KEY) === userId) return;
  const { error } = await supabase.rpc("creator_attach", { p_visitor: visitorKey(false) });
  if (error) {
    console.error("[creators] attach failed:", error.message);
    return;
  }
  store?.setItem(ATTACHED_KEY, userId);
}

// The invite token waits here while the creator signs in; it is dropped once it has been used.
export const rememberClaimToken = (token: string) => storage("session")?.setItem(CLAIM_KEY, token);
export const pendingClaimToken = () => storage("session")?.getItem(CLAIM_KEY) ?? null;
export const forgetClaimToken = () => storage("session")?.removeItem(CLAIM_KEY);
