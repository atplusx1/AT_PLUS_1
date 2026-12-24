// Invite links (AT_POINT referrals). A visit is only counted; points are added by the database alone,
// after a brand-new account is created through a valid code and passes the admin's conditions.
import { call } from "./points";
import type { L } from "./preferences";
import { supabase } from "./supabase";

function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

const REF_KEY = "atp1-ref";
const VISITOR_KEY = "atp1-visitor";
export const SHARE_SOURCES = ["whatsapp", "telegram", "facebook"] as const;
export type ShareSource = (typeof SHARE_SOURCES)[number];

/** The code inside an invite link, or null when the link carries none or a malformed one. */
export function refFromSearch(search: string): { code: string; source: string | null } | null {
  const params = new URLSearchParams(search);
  const code = (params.get("ref") ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9]{4,16}$/.test(code)) return null;
  const source = (params.get("src") ?? "").trim().toLowerCase();
  return { code, source: /^[a-z0-9_-]{1,40}$/.test(source) ? source : null };
}

export const inviteLink = (origin: string, code: string, source?: ShareSource) =>
  `${origin}/register?ref=${code}${source ? `&src=${source}` : ""}`;

/** Where each share button sends the invite link. */
export function shareUrl(source: ShareSource, link: string, message: string): string {
  const u = encodeURIComponent(link);
  const t = encodeURIComponent(message);
  if (source === "whatsapp") return `https://wa.me/?text=${encodeURIComponent(`${message} ${link}`)}`;
  if (source === "telegram") return `https://t.me/share/url?url=${u}&text=${t}`;
  return `https://www.facebook.com/sharer/sharer.php?u=${u}`;
}

type Remembered = { code: string; visitor: string };

function read(): Remembered | null {
  try {
    const code = localStorage.getItem(REF_KEY);
    const visitor = localStorage.getItem(VISITOR_KEY);
    return code && visitor ? { code, visitor } : null;
  } catch {
    return null;
  }
}

/** Remembers the invite from the link and counts the visit once per browser. No points are given for a visit. */
export async function captureInvite(search: string): Promise<boolean> {
  const ref = refFromSearch(search);
  if (!ref) return read() !== null;
  let visitor: string;
  try {
    visitor = localStorage.getItem(VISITOR_KEY) ?? crypto.randomUUID();
    localStorage.setItem(VISITOR_KEY, visitor);
    localStorage.setItem(REF_KEY, ref.code);
  } catch {
    return false; // storage unavailable: the invite cannot be remembered
  }
  try {
    const valid = await call<boolean>("referral_track_visit", { p_code: ref.code, p_source: ref.source, p_visitor: visitor });
    if (!valid) localStorage.removeItem(REF_KEY);
    return valid === true;
  } catch (cause) {
    console.warn("[referrals] visit not recorded:", cause);
    return true;
  }
}

/** What sign-up sends along with a new account so the database can link it to the inviter. */
export function inviteSignupData(): { referral_code?: string; referral_visitor?: string } {
  const r = read();
  return r ? { referral_code: r.code, referral_visitor: r.visitor } : {};
}

export function forgetInvite() {
  try {
    localStorage.removeItem(REF_KEY);
  } catch {
    // nothing to forget
  }
}

export const REFERRAL_STATUSES: Record<string, L> = {
  awaiting: { ar: "بانتظار تأكيد الحساب", en: "Waiting for account confirmation" },
  pending: { ar: "قيد المراجعة", en: "Under review" },
  approved: { ar: "ناجحة", en: "Successful" },
  rejected: { ar: "مرفوضة", en: "Rejected" },
};
export const referralStatus = (status: string): L => REFERRAL_STATUSES[status] ?? { ar: status, en: status };
/** A stored reason shown in words: LIMIT is written by the database when the inviter reached the cap. */
export const referralReason = (reason: string | null): L | null =>
  !reason
    ? null
    : reason === "LIMIT"
      ? { ar: "تجاوز الحد الأقصى لعدد الإحالات", en: "Over the maximum number of referrals" }
      : /AP_FROZEN/.test(reason)
        ? { ar: "محفظة صاحب الدعوة مجمّدة", en: "The inviter's wallet is frozen" }
        : /AP_MAX_BALANCE/.test(reason)
          ? { ar: "تجاوز الحد الأقصى للرصيد", en: "Over the maximum balance" }
          : /AP_DISABLED/.test(reason)
            ? { ar: "نظام النقاط متوقف", en: "The points system is off" }
            : { ar: reason, en: reason };

export type InviteItem = { id: string; name: string; status: string; points: number; reason: string | null; registered_at: string };
export type InviteOverview = {
  enabled: boolean;
  code: string;
  code_active: boolean;
  expires_at: string | null;
  inviter_points: number;
  welcome_points: number;
  first_purchase_points: number;
  require_confirmed: boolean;
  manual_review: boolean;
  max_per_user: number | null;
  terms_ar: string | null;
  terms_en: string | null;
  visits: number;
  approved: number;
  pending: number;
  points_total: number;
  items: InviteItem[];
};
export const loadInviteOverview = () => call<InviteOverview>("referral_overview");
export const renewInviteCode = () => call<string>("referral_renew_code");

// ---------- admin ----------
export type ReferralSettings = {
  is_enabled: boolean;
  inviter_points: number;
  welcome_enabled: boolean;
  welcome_points: number;
  first_purchase_points: number;
  max_per_user: number | null;
  link_valid_days: number | null;
  require_confirmed: boolean;
  manual_review: boolean;
  terms_ar: string | null;
  terms_en: string | null;
};
export type Referral = {
  id: string;
  referral_number: number;
  owner_id: string;
  invited_id: string;
  code: string;
  source: string | null;
  status: string;
  points: number;
  welcome_points: number;
  purchase_points: number;
  purchase_at: string | null;
  reason: string | null;
  visited_at: string | null;
  registered_at: string;
  decided_at: string | null;
};
export type ReferralCampaign = { id: string; name: string; inviter_points: number; starts_at: string | null; ends_at: string | null; is_active: boolean };
export type ReferralCode = { user_id: string; code: string; is_active: boolean; issued_at: string };
export type ReferralReward = { id: string; tx_number: number; user_id: string; points: number; source: string; created_at: string };
export type AdminReferrals = {
  settings: ReferralSettings | null;
  referrals: Referral[];
  campaigns: ReferralCampaign[];
  codes: ReferralCode[];
  rewards: ReferralReward[];
  visits: number;
};

export async function loadAdminReferrals(): Promise<AdminReferrals> {
  const c = db();
  const latest = { ascending: false };
  const [settings, referrals, campaigns, codes, rewards, visits] = await Promise.all([
    c.from("referral_settings").select("*").eq("id", 1).maybeSingle(),
    c.from("referrals").select("*").order("registered_at", latest).limit(1000),
    c.from("referral_campaigns").select("*").order("created_at", latest),
    c.from("referral_codes").select("*").limit(1000),
    c
      .from("at_point_transactions")
      .select("id,tx_number,user_id,points,source,created_at")
      .in("source", ["referral_inviter", "referral_invited", "referral_purchase"])
      .order("created_at", latest)
      .limit(500),
    c.from("referral_visits").select("id", { count: "exact", head: true }),
  ]);
  for (const r of [settings, referrals, campaigns, codes, rewards, visits]) if (r.error) throw new Error(r.error.message);
  return {
    settings: (settings.data as ReferralSettings | null) ?? null,
    referrals: (referrals.data ?? []) as Referral[],
    campaigns: (campaigns.data ?? []) as ReferralCampaign[],
    codes: (codes.data ?? []) as ReferralCode[],
    rewards: (rewards.data ?? []) as ReferralReward[],
    visits: visits.count ?? 0,
  };
}

async function done(query: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await query;
  if (error) throw new Error(error.message);
}
export const saveReferralSettings = (values: ReferralSettings) =>
  done(db().from("referral_settings").update({ ...values, updated_at: new Date().toISOString() }).eq("id", 1));
export const decideReferral = (id: string, approve: boolean, reason: string) =>
  call<null>("referral_admin_decide", { p_id: id, p_approve: approve, p_reason: reason });
export const saveCampaign = (id: string | null, values: Omit<ReferralCampaign, "id">) =>
  done(id ? db().from("referral_campaigns").update(values).eq("id", id) : db().from("referral_campaigns").insert(values));
export const deleteCampaign = (id: string) => done(db().from("referral_campaigns").delete().eq("id", id));
export const setCodeActive = (userId: string, active: boolean) =>
  done(db().from("referral_codes").update({ is_active: active }).eq("user_id", userId));

// ---------- website packages ----------
export type PackageOrderRow = {
  id: string;
  order_number: number;
  user_id: string;
  package_name: string;
  pay_method: string;
  price: number | null;
  currency: string | null;
  points_paid: number;
  refunded: boolean;
  created_at: string;
};
/** `expectedPrice` is the money price the customer was shown; the database refuses the order when it no longer holds. */
export const orderWebsitePackage = (packageId: string, pay: "cash" | "points", details: string, requestKey: string, expectedPrice: number | null, addons: string[]) =>
  call<{ order_number: number; points: number; request_number: string; price: number | null }>("website_package_order", {
    p_package: packageId,
    p_pay: pay,
    p_details: details,
    p_request_key: requestKey,
    p_expected_price: pay === "cash" ? expectedPrice : null,
    p_addons: addons,
  });
export async function loadPackageOrders(): Promise<PackageOrderRow[]> {
  const { data, error } = await db().from("package_orders").select("*").order("created_at", { ascending: false }).limit(300);
  if (error) throw new Error(error.message);
  return (data ?? []) as PackageOrderRow[];
}
export async function loadMyBalance(userId: string): Promise<number> {
  const { data, error } = await db().from("at_point_wallets").select("balance").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return Number((data as { balance: number } | null)?.balance ?? 0);
}
