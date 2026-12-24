// AT_POINT: reads and actions for the points system. Balances, codes and prices are decided in the
// database (the at_point_* functions); this file only calls them and shapes what the screens show.
import type { L } from "./preferences";
import { supabase } from "./supabase";

function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

export type PointsSettings = {
  is_enabled: boolean;
  name_ar: string;
  name_en: string;
  max_balance: number | null;
  new_customer_days: number;
  policy_ar: string | null;
  policy_en: string | null;
};
export type EarnRule = { key: string; points: number; is_enabled: boolean };
export type Wallet = {
  user_id: string;
  balance: number;
  earned_total: number;
  spent_total: number;
  is_frozen: boolean;
  frozen_reason: string | null;
  referred_by: string | null;
};
export type PointsTx = {
  id: string;
  tx_number: number;
  user_id: string;
  points: number;
  balance_after: number;
  source: string;
  reason: string | null;
  admin_id: string | null;
  created_at: string;
};
export type PointsTask = {
  id: string;
  title_ar: string;
  title_en: string | null;
  platform: string | null;
  url: string | null;
  instructions_ar: string | null;
  instructions_en: string | null;
  points: number;
  is_active: boolean;
  sort_order: number;
};
export type TaskSubmission = {
  id: string;
  task_id: string;
  user_id: string;
  proof: string;
  status: string;
  admin_note: string | null;
  created_at: string;
};
export type PointsService = {
  id: string;
  category: string;
  title_ar: string;
  title_en: string | null;
  description_ar: string | null;
  description_en: string | null;
  image_url: string | null;
  preview_url: string | null;
  points_price: number;
  is_active: boolean;
  sort_order: number;
};
export type PointsPackage = {
  id: string;
  name_ar: string;
  name_en: string | null;
  color: string | null;
  points: number;
  bonus_points: number;
  price: number | null;
  currency: string;
  features: unknown;
  max_per_user: number | null;
  is_active: boolean;
  sort_order: number;
};
export type PackageOrder = {
  id: string;
  order_number: number;
  user_id: string;
  package_id: string | null;
  package_name: string;
  points: number;
  price: number | null;
  currency: string | null;
  payment_note: string | null;
  status: string;
  admin_note: string | null;
  created_at: string;
};
export type PointsOffer = {
  id: string;
  title_ar: string;
  title_en: string | null;
  description_ar: string | null;
  description_en: string | null;
  image_url: string | null;
  discount_type: string;
  discount_value: number;
  service_ids: string[] | null;
  starts_at: string | null;
  ends_at: string | null;
  max_uses: number | null;
  uses_count: number;
  stackable: boolean;
  is_active: boolean;
};
export type Redemption = {
  id: string;
  order_number: number;
  user_id: string;
  service_id: string | null;
  service_title: string;
  base_points: number;
  discount_points: number;
  points: number;
  details: string | null;
  status: string;
  admin_note: string | null;
  delivery_url: string | null;
  created_at: string;
};
export type PointsCode = {
  id: string;
  code: string;
  kind: string;
  points: number | null;
  discount_type: string | null;
  discount_value: number | null;
  package_id: string | null;
  starts_at: string | null;
  ends_at: string | null;
  max_uses: number | null;
  max_uses_per_user: number;
  user_id: string | null;
  is_active: boolean;
  uses_count: number;
  batch: string | null;
};
export type CodeUse = {
  id: string;
  code_id: string | null;
  code: string;
  user_id: string;
  points_granted: number;
  discount_points: number;
  created_at: string;
};
export type Quote = { base: number; discount: number; final: number; code_applied: boolean; offer_applied: boolean; balance: number };
export type Overview = {
  granted: number;
  used: number;
  outstanding: number;
  participants: number;
  topups: number;
  redemptions: number;
  discount_given: number;
  code_uses: number;
  pending_tasks: number;
  pending_orders: number;
  pending_redemptions: number;
  active_packages: number;
  active_codes: number;
  active_offers: number;
  top_services: { title: string; n: number; points: number }[];
  top_sources: { source: string; n: number; points: number }[];
};

export const EMPTY_WALLET = { balance: 0, earned_total: 0, spent_total: 0, is_frozen: false, frozen_reason: null, referred_by: null };

// ---------- labels ----------
export const RULE_LABELS: Record<string, L> = {
  signup: { ar: "إنشاء حساب جديد", en: "Creating a new account" },
  profile_complete: { ar: "استكمال بيانات الملف الشخصي", en: "Completing your profile" },
  daily_login: { ar: "تسجيل الدخول اليومي", en: "Daily sign-in" },
  request_created: { ar: "إنشاء طلب موقع جديد", en: "Creating a new website request" },
  payment_paid: { ar: "اعتماد دفعة مدفوعة", en: "A payment marked as paid" },
  project_delivered: { ar: "تسليم المشروع بنجاح", en: "A project delivered successfully" },
};
const SOURCE_LABELS: Record<string, L> = {
  ...RULE_LABELS,
  referral_inviter: { ar: "مكافأة إحالة عميل جديد", en: "Referral reward" },
  referral_invited: { ar: "نقاط ترحيبية عبر رابط دعوة", en: "Welcome points from an invite link" },
  referral_purchase: { ar: "مكافأة أول شراء لعميل مدعو", en: "Invited customer's first purchase bonus" },
  task: { ar: "مهمة", en: "Task" },
  code: { ar: "كود", en: "Code" },
  package: { ar: "باقة نقاط", en: "Points package" },
  redemption: { ar: "استبدال نقاط", en: "Redemption" },
  refund: { ar: "استرجاع نقاط", en: "Refund" },
  manual: { ar: "تعديل من الإدارة", en: "Admin adjustment" },
};
export const sourceLabel = (source: string): L => SOURCE_LABELS[source] ?? { ar: source, en: source };

export const SERVICE_CATEGORIES: Record<string, L> = {
  ready_site: { ar: "مواقع جاهزة", en: "Ready-made websites" },
  new_site: { ar: "تصميم موقع جديد", en: "New website design" },
  modification: { ar: "تعديلات وتطوير", en: "Changes & development" },
  extra: { ar: "خدمات إضافية", en: "Extra services" },
};
export const CODE_KINDS: Record<string, L> = {
  topup: { ar: "شحن نقاط", en: "Points top-up" },
  discount: { ar: "خصم", en: "Discount" },
  bonus: { ar: "مكافأة", en: "Bonus" },
  welcome: { ar: "ترحيبي (للعملاء الجدد)", en: "Welcome (new customers)" },
  campaign: { ar: "حملة", en: "Campaign" },
  package: { ar: "باقة", en: "Package" },
};
export const ORDER_STATUSES: Record<string, L> = {
  pending: { ar: "بانتظار المراجعة", en: "Awaiting review" },
  approved: { ar: "معتمد", en: "Approved" },
  in_progress: { ar: "قيد التنفيذ", en: "In progress" },
  completed: { ar: "مكتمل", en: "Completed" },
  rejected: { ar: "مرفوض", en: "Rejected" },
};
export const orderStatus = (status: string): L => ORDER_STATUSES[status] ?? { ar: status, en: status };

const ERRORS: Record<string, L> = {
  AP_AUTH: { ar: "سجّل الدخول أولًا.", en: "Sign in first." },
  AP_DISABLED: { ar: "نظام النقاط متوقف حاليًا.", en: "The points system is switched off right now." },
  AP_FROZEN: { ar: "محفظتك مجمّدة مؤقتًا. تواصل مع الدعم.", en: "Your wallet is frozen for now. Contact support." },
  AP_INSUFFICIENT: { ar: "رصيد النقاط لا يكفي.", en: "Not enough points." },
  AP_MAX_BALANCE: { ar: "هذه العملية تتجاوز الحد الأقصى للرصيد.", en: "This would go over the maximum balance." },
  AP_CODE_INVALID: { ar: "الكود غير صحيح أو غير متاح.", en: "This code is wrong or not available." },
  AP_CODE_EXPIRED: { ar: "انتهت صلاحية هذا الكود.", en: "This code has expired." },
  AP_CODE_EXHAUSTED: { ar: "تم استخدام هذا الكود بالكامل.", en: "This code has been fully used." },
  AP_CODE_USED: { ar: "استخدمت هذا الكود من قبل.", en: "You have already used this code." },
  AP_CODE_NEW_ONLY: { ar: "هذا الكود للعملاء الجدد فقط.", en: "This code is for new customers only." },
  AP_CODE_IS_DISCOUNT: { ar: "هذا كود خصم: أدخله عند طلب خدمة بالنقاط.", en: "This is a discount code: enter it when ordering a service with points." },
  AP_CODE_NOT_DISCOUNT: { ar: "هذا ليس كود خصم. استخدمه من قسم الأكواد.", en: "This is not a discount code. Use it in the codes section." },
  AP_CODE_NOT_FOR_SERVICE: { ar: "هذا الكود لا يعمل على هذه الخدمة.", en: "This code does not work for this service." },
  AP_CODE_MIN_ORDER: { ar: "قيمة الطلب أقل من الحد الأدنى لهذا الكود.", en: "The order is below this code's minimum." },
  AP_SERVICE_UNAVAILABLE: { ar: "هذه الخدمة غير متاحة الآن.", en: "This service is not available right now." },
  AP_PACKAGE_UNAVAILABLE: { ar: "هذه الباقة غير متاحة الآن.", en: "This package is not available right now." },
  AP_PACKAGE_PENDING: { ar: "لديك طلب قيد المراجعة لهذه الباقة.", en: "You already have an order under review for this package." },
  AP_PACKAGE_LIMIT: { ar: "وصلت للحد المسموح لهذه الباقة.", en: "You have reached the limit for this package." },
  AP_PROFILE_INCOMPLETE: { ar: "أكمل الاسم ورقم الهاتف والدولة والمدينة في ملفك الشخصي أولًا.", en: "Fill in your name, phone, country and city in your profile first." },
  AP_PROOF_REQUIRED: { ar: "اكتب اسم حسابك أو ما يثبت تنفيذ المهمة.", en: "Enter your account name or proof that you did the task." },
  AP_TASK_UNAVAILABLE: { ar: "هذه المهمة غير متاحة الآن.", en: "This task is not available right now." },
  AP_TASK_DONE: { ar: "أرسلت هذه المهمة من قبل.", en: "You have already sent this task." },
  AP_ALREADY_HANDLED: { ar: "تمت مراجعة هذا الطلب من قبل.", en: "This was already handled." },
  AP_REASON_REQUIRED: { ar: "اكتب سبب العملية.", en: "Enter the reason." },
  PKG_UNAVAILABLE: { ar: "هذه الباقة غير متاحة الآن.", en: "This package is not available right now." },
  PKG_PAY_MODE: { ar: "طريقة الدفع هذه غير متاحة لهذه الباقة.", en: "This way of paying is not available for this package." },
  PKG_PRICE_CHANGED: { ar: "تغيّر سعر الباقة أو انتهى العرض. راجع السعر الحالي ثم أكّد الطلب من جديد.", en: "The package price changed or the offer ended. Check the current price, then confirm again." },
  PKG_BAD_KEY: { ar: "تعذّر إرسال الطلب. أعد المحاولة.", en: "The order could not be sent. Please try again." },
  REF_ALREADY_HANDLED: { ar: "تمت مراجعة هذه الإحالة من قبل.", en: "This referral was already handled." },
  REF_REASON_REQUIRED: { ar: "اكتب سبب الرفض.", en: "Enter the reason for rejecting." },
  REF_NOT_EXPIRED: { ar: "رابط الدعوة الحالي ما زال صالحًا.", en: "Your current invite link is still valid." },
  REF_CODE_OFF: { ar: "رابط الدعوة الخاص بك متوقف. تواصل مع الدعم.", en: "Your invite link is switched off. Contact support." },
  AP_NOT_ALLOWED: { ar: "غير مصرح لك بهذه العملية.", en: "You are not allowed to do this." },
};
/** The message shown for a failed points action; unknown failures get a general one. */
export function pointsError(cause: unknown): L {
  const message = cause instanceof Error ? cause.message : typeof cause === "object" && cause !== null && "message" in cause ? String(cause.message) : "";
  const code = /(?:AP|PKG|REF)_[A-Z_]+/.exec(message)?.[0];
  return (code && ERRORS[code]) || { ar: "تعذّر تنفيذ العملية. حاول مرة أخرى.", en: "Could not complete this. Please try again." };
}

// ---------- pure rules shared by the screens ----------
type OfferLike = Pick<PointsOffer, "discount_type" | "discount_value" | "service_ids" | "starts_at" | "ends_at" | "max_uses" | "uses_count" | "is_active">;

/** True while an offer is switched on, inside its dates and under its usage limit. */
export function offerIsLive(offer: OfferLike, now: number): boolean {
  if (!offer.is_active) return false;
  if (offer.starts_at && Date.parse(offer.starts_at) > now) return false;
  if (offer.ends_at && Date.parse(offer.ends_at) <= now) return false;
  return offer.max_uses === null || offer.uses_count < offer.max_uses;
}

/** Points taken off a price: a percentage (capped at 100) rounded down, or a fixed amount, never more than the price. */
export function discountPoints(price: number, type: string, value: number): number {
  if (type === "percent") return Math.floor((price * Math.min(value, 100)) / 100);
  return Math.min(value, price);
}

/** The price shown on a service card: the largest live offer that covers the service. The database decides the charged price. */
export function offerPrice<T extends OfferLike>(service: { id: string; points_price: number }, offers: T[], now: number): { final: number; offer: T | null } {
  let best: T | null = null;
  let off = 0;
  for (const offer of offers) {
    if (!offerIsLive(offer, now)) continue;
    if (offer.service_ids && offer.service_ids.length > 0 && !offer.service_ids.includes(service.id)) continue;
    const amount = discountPoints(service.points_price, offer.discount_type, offer.discount_value);
    if (amount > off) {
      off = amount;
      best = offer;
    }
  }
  return { final: service.points_price - off, offer: best };
}

/** Points waiting for the team's approval: tasks sent for review and package orders not yet approved. */
export function pendingPoints(
  submissions: Pick<TaskSubmission, "task_id" | "status">[],
  tasks: Pick<PointsTask, "id" | "points">[],
  orders: Pick<PackageOrder, "status" | "points">[],
): number {
  const taskPoints = new Map(tasks.map((t) => [t.id, t.points]));
  return (
    submissions.filter((s) => s.status === "pending").reduce((sum, s) => sum + (taskPoints.get(s.task_id) ?? 0), 0) +
    orders.filter((o) => o.status === "pending").reduce((sum, o) => sum + o.points, 0)
  );
}

const cairoDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" });
export type DayPoints = { day: string; granted: number; used: number };
/** Points granted and used on each of the last `days` days (Cairo dates, oldest first); days without activity are zero. */
export function dailyPoints(transactions: Pick<PointsTx, "points" | "created_at">[], days: number, now: number): DayPoints[] {
  const series: DayPoints[] = [];
  for (let i = days - 1; i >= 0; i--) series.push({ day: cairoDay.format(now - i * 86_400_000), granted: 0, used: 0 });
  const byDay = new Map(series.map((d) => [d.day, d]));
  for (const tx of transactions) {
    const bucket = byDay.get(cairoDay.format(Date.parse(tx.created_at)));
    if (!bucket) continue;
    if (tx.points > 0) bucket.granted += tx.points;
    else bucket.used -= tx.points;
  }
  return series;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Random codes without look-alike characters (no 0/O or 1/I), all different. */
export function generateCodes(count: number, prefix: string, random: (max: number) => number): string[] {
  const clean = prefix.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
  const codes = new Set<string>();
  while (codes.size < Math.min(Math.max(Math.floor(count), 1), 500)) {
    let body = "";
    for (let i = 0; i < 10; i++) body += CODE_ALPHABET[random(CODE_ALPHABET.length)] ?? "A";
    codes.add(clean ? `${clean}-${body}` : body);
  }
  return [...codes];
}
export const secureRandom = (max: number) => {
  const box = new Uint32Array(1);
  crypto.getRandomValues(box);
  return (box[0] ?? 0) % max;
};

/** Why a code cannot be saved, or null when its settings are complete for its type. */
export function codeProblem(values: Record<string, unknown>): L | null {
  const kind = values["kind"];
  if (kind === "discount") {
    if (!values["discount_type"] || typeof values["discount_value"] !== "number")
      return { ar: "كود الخصم يحتاج نوع الخصم وقيمته.", en: "A discount code needs a discount type and value." };
    if (values["discount_type"] === "percent" && values["discount_value"] > 100)
      return { ar: "نسبة الخصم لا تتجاوز 100.", en: "A percentage cannot be over 100." };
    return null;
  }
  if (kind === "package") return values["package_id"] ? null : { ar: "اختر الباقة التي يمنحها الكود.", en: "Choose the package this code grants." };
  return typeof values["points"] === "number" && values["points"] > 0 ? null : { ar: "حدد عدد النقاط التي يمنحها الكود.", en: "Set how many points the code grants." };
}

export function codesCsv(codes: PointsCode[]): string {
  const head = "code,kind,points,discount_type,discount_value,uses_count,max_uses,ends_at,is_active,batch";
  const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [head, ...codes.map((c) => [c.code, c.kind, c.points, c.discount_type, c.discount_value, c.uses_count, c.max_uses, c.ends_at, c.is_active, c.batch].map(cell).join(","))].join("\n");
}

// ---------- reads ----------
type Res = { data: unknown; error: { message: string } | null };
function rows<T>(res: Res): T[] {
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as T[];
}
function one<T>(res: Res): T | null {
  if (res.error) throw new Error(res.error.message);
  return (res.data as T | null) ?? null;
}
const latest = { ascending: false } as const;

export type ClientPoints = {
  settings: PointsSettings | null;
  rules: EarnRule[];
  wallet: Wallet | null;
  transactions: PointsTx[];
  tasks: PointsTask[];
  submissions: TaskSubmission[];
  services: PointsService[];
  packages: PointsPackage[];
  orders: PackageOrder[];
  offers: PointsOffer[];
  redemptions: Redemption[];
  codeUses: CodeUse[];
};

export async function loadClientPoints(userId: string): Promise<ClientPoints> {
  const c = db();
  const [settings, rules, wallet, transactions, tasks, submissions, services, packages, orders, offers, redemptions, codeUses] = await Promise.all([
    c.from("at_point_settings").select("*").eq("id", 1).maybeSingle(),
    c.from("at_point_earn_rules").select("*"),
    c.from("at_point_wallets").select("*").eq("user_id", userId).maybeSingle(),
    c.from("at_point_transactions").select("*").eq("user_id", userId).order("created_at", latest).limit(300),
    c.from("at_point_tasks").select("*").eq("is_active", true).order("sort_order"),
    c.from("at_point_task_submissions").select("*").eq("user_id", userId),
    c.from("at_point_services").select("*").eq("is_active", true).order("sort_order"),
    c.from("at_point_packages").select("*").eq("is_active", true).order("sort_order"),
    c.from("at_point_package_orders").select("*").eq("user_id", userId).order("created_at", latest).limit(100),
    c.from("at_point_offers").select("*").eq("is_active", true),
    c.from("at_point_redemptions").select("*").eq("user_id", userId).order("created_at", latest).limit(100),
    c.from("at_point_code_uses").select("*").eq("user_id", userId).order("created_at", latest).limit(100),
  ]);
  return {
    settings: one<PointsSettings>(settings),
    rules: rows<EarnRule>(rules),
    wallet: one<Wallet>(wallet),
    transactions: rows<PointsTx>(transactions),
    tasks: rows<PointsTask>(tasks),
    submissions: rows<TaskSubmission>(submissions),
    services: rows<PointsService>(services),
    packages: rows<PointsPackage>(packages),
    orders: rows<PackageOrder>(orders),
    offers: rows<PointsOffer>(offers),
    redemptions: rows<Redemption>(redemptions),
    codeUses: rows<CodeUse>(codeUses),
  };
}

export type AdminPoints = Omit<ClientPoints, "wallet"> & { wallets: Wallet[]; codes: PointsCode[]; overview: Overview };

export async function loadAdminPoints(): Promise<AdminPoints> {
  const c = db();
  const [settings, rules, wallets, transactions, tasks, submissions, services, packages, orders, offers, redemptions, codeUses, codes, overview] = await Promise.all([
    c.from("at_point_settings").select("*").eq("id", 1).maybeSingle(),
    c.from("at_point_earn_rules").select("*"),
    c.from("at_point_wallets").select("*").limit(1000),
    c.from("at_point_transactions").select("*").order("created_at", latest).limit(1000),
    c.from("at_point_tasks").select("*").order("sort_order"),
    c.from("at_point_task_submissions").select("*").order("created_at", latest).limit(500),
    c.from("at_point_services").select("*").order("sort_order"),
    c.from("at_point_packages").select("*").order("sort_order"),
    c.from("at_point_package_orders").select("*").order("created_at", latest).limit(500),
    c.from("at_point_offers").select("*").order("created_at", latest),
    c.from("at_point_redemptions").select("*").order("created_at", latest).limit(500),
    c.from("at_point_code_uses").select("*").order("created_at", latest).limit(1000),
    c.from("at_point_codes").select("*").order("created_at", latest).limit(1000),
    c.rpc("at_point_admin_overview"),
  ]);
  const stats = one<Overview>(overview);
  if (!stats) throw new Error("overview unavailable");
  return {
    settings: one<PointsSettings>(settings),
    rules: rows<EarnRule>(rules),
    wallets: rows<Wallet>(wallets),
    transactions: rows<PointsTx>(transactions),
    tasks: rows<PointsTask>(tasks),
    submissions: rows<TaskSubmission>(submissions),
    services: rows<PointsService>(services),
    packages: rows<PointsPackage>(packages),
    orders: rows<PackageOrder>(orders),
    offers: rows<PointsOffer>(offers),
    redemptions: rows<Redemption>(redemptions),
    codeUses: rows<CodeUse>(codeUses),
    codes: rows<PointsCode>(codes),
    overview: stats,
  };
}

// ---------- actions (each one is checked again in the database) ----------
export async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}
export const claimDaily = () => call<number>("at_point_claim_daily");
export const claimProfile = () => call<number>("at_point_claim_profile");
export const submitTask = (taskId: string, proof: string) => call<string>("at_point_submit_task", { p_task: taskId, p_proof: proof });
export const quoteService = (serviceId: string, code: string) => call<Quote>("at_point_quote", { p_service: serviceId, p_code: code });
export const redeemService = (serviceId: string, details: string, code: string, requestKey: string) =>
  call<{ order_number: number; points: number; balance: number }>("at_point_redeem", { p_service: serviceId, p_details: details, p_code: code, p_request_key: requestKey });
export const redeemCode = (code: string) => call<{ points: number; balance: number }>("at_point_redeem_code", { p_code: code });
export const orderPackage = (packageId: string, note: string) => call<string>("at_point_order_package", { p_package: packageId, p_note: note });

export const reviewTask = (id: string, approve: boolean, note: string) => call<null>("at_point_admin_review_task", { p_id: id, p_approve: approve, p_note: note });
export const reviewPackageOrder = (id: string, approve: boolean, note: string) => call<null>("at_point_admin_review_package_order", { p_id: id, p_approve: approve, p_note: note });
export const setRedemption = (id: string, status: string, note: string, deliveryUrl: string) =>
  call<null>("at_point_admin_set_redemption", { p_id: id, p_status: status, p_note: note, p_delivery_url: deliveryUrl });
export const adjustWallet = (userId: string, points: number, reason: string) => call<number>("at_point_admin_adjust", { p_user: userId, p_points: points, p_reason: reason });
export const freezeWallet = (userId: string, frozen: boolean, reason: string) => call<null>("at_point_admin_freeze", { p_user: userId, p_frozen: frozen, p_reason: reason });

export type PointsTable = "at_point_tasks" | "at_point_services" | "at_point_packages" | "at_point_codes" | "at_point_offers";
export async function insertPointsRows(table: PointsTable, values: Record<string, unknown>[]) {
  const { error } = await db().from(table).insert(values);
  if (error) throw new Error(error.message);
}
export async function updatePointsRow(table: PointsTable | "at_point_settings" | "at_point_earn_rules", match: Record<string, string | number>, values: Record<string, unknown>) {
  const { error } = await db().from(table).update(values).match(match);
  if (error) throw new Error(error.message);
}
export async function deletePointsRow(table: PointsTable, id: string) {
  const { error } = await db().from(table).delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ---------- admin forms ----------
export type Draft = Record<string, string | boolean | string[]>;
/** The stored values for a filled form: empty text becomes null, numbers, dates and lists are parsed. */
export function fromDraft(fields: { key: string; type: string }[], draft: Draft): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const f of fields) {
    const raw = draft[f.key];
    const text = typeof raw === "string" ? raw.trim() : "";
    if (f.type === "bool") values[f.key] = raw === true;
    else if (f.type === "lines") values[f.key] = text.split("\n").map((l) => l.trim()).filter(Boolean);
    else if (f.type === "multi") values[f.key] = Array.isArray(raw) && raw.length ? raw : null;
    else if (f.type === "number") values[f.key] = text === "" || !Number.isFinite(Number(text)) ? null : Number(text);
    else if (f.type === "datetime") values[f.key] = text === "" || Number.isNaN(Date.parse(text)) ? null : new Date(text).toISOString();
    else values[f.key] = text || null;
  }
  return values;
}
