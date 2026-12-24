// Prices and limited-time offers for the website packages. The database decides which offers are live
// (its own clock, start/end dates, order limit); this file only reads that answer and works out what to show.
import { queryOptions } from "@tanstack/react-query";
import { afterDiscount, type Package } from "./content";
import type { L } from "./preferences";
import { supabase } from "./supabase";

function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}
type Row = Record<string, unknown>;
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const both = (row: Row, base: string): L | null => {
  const ar = str(row[`${base}_ar`]);
  const en = str(row[`${base}_en`]);
  return ar || en ? { ar: ar ?? en ?? "", en: en ?? ar ?? "" } : null;
};

export const ACCENTS = ["violet", "cyan", "amber", "rose", "emerald"] as const;
export type Accent = (typeof ACCENTS)[number];
export const COUNTDOWN_MODES = ["off", "banner", "cards", "both"] as const;
export type CountdownMode = (typeof COUNTDOWN_MODES)[number];

export type Offer = {
  id: string;
  title: L | null;
  description: L | null;
  badge: L | null;
  endsAt: string | null;
  showBanner: boolean;
  countdown: CountdownMode;
  accent: Accent;
  style: "gradient" | "outline";
  remaining: number | null;
  items: { packageId: string; promoPrice: number }[];
};
export type Pricing = { offers: Offer[]; /** Server time minus this device's time, so a wrong device clock never changes the countdown. */ skew: number };

export function mapPricing(raw: unknown, deviceNow: number): Pricing {
  const data = (raw && typeof raw === "object" ? raw : {}) as Row;
  const serverNow = typeof data["now"] === "string" ? Date.parse(data["now"]) : NaN;
  const list = Array.isArray(data["offers"]) ? (data["offers"] as Row[]) : [];
  const offers = list.map((o): Offer => {
    const accent = o["accent"];
    const mode = o["countdown"];
    const remaining = o["remaining"];
    return {
      id: String(o["id"]),
      title: both(o, "title"),
      description: both(o, "description"),
      badge: both(o, "badge"),
      endsAt: str(o["ends_at"]),
      showBanner: o["show_banner"] !== false,
      countdown: COUNTDOWN_MODES.includes(mode as CountdownMode) ? (mode as CountdownMode) : "off",
      accent: ACCENTS.includes(accent as Accent) ? (accent as Accent) : "violet",
      style: o["style"] === "outline" ? "outline" : "gradient",
      remaining: typeof remaining === "number" ? remaining : null,
      items: (Array.isArray(o["items"]) ? (o["items"] as Row[]) : [])
        .map((i) => ({ packageId: String(i["package_id"]), promoPrice: Number(i["promo_price"]) }))
        .filter((i) => Number.isFinite(i.promoPrice) && i.promoPrice > 0),
    };
  });
  return { offers, skew: Number.isFinite(serverNow) ? serverNow - deviceNow : 0 };
}

export const pricingQuery = queryOptions({
  queryKey: ["pricing_public"],
  queryFn: async (): Promise<Pricing> => {
    const { data, error } = await db().rpc("pricing_public");
    if (error) {
      console.error(`[pricing] offers: ${error.message}`);
      throw new Error(`Failed to load offers: ${error.message}`);
    }
    return mapPricing(data, Date.now());
  },
  staleTime: 30 * 1000,
});

export type LivePrice = {
  /** The approved regular price, or null when the package is priced by quote. */
  regular: number | null;
  /** What the customer pays in money right now. */
  final: number | null;
  /** Whole percent saved, rounded down so a saving is never overstated. */
  percent: number;
  saved: number;
  /** The offer giving this price; null when the price comes from the package alone. */
  offer: Offer | null;
};

/** The money price of a package right now: the lowest live offer price, never above the package's own price. */
export function livePrice(pkg: Pick<Package, "id" | "price" | "discountPercent">, offers: Offer[], now: number): LivePrice {
  if (pkg.price === null) return { regular: null, final: null, percent: 0, saved: 0, offer: null };
  let final = afterDiscount(pkg.price, pkg.discountPercent, "money");
  let offer: Offer | null = null;
  for (const o of offers) {
    if (o.endsAt && Date.parse(o.endsAt) <= now) continue;
    if (o.remaining !== null && o.remaining <= 0) continue;
    const item = o.items.find((i) => i.packageId === pkg.id);
    if (item && item.promoPrice < pkg.price && item.promoPrice < final) {
      final = item.promoPrice;
      offer = o;
    }
  }
  const saved = Math.round((pkg.price - final) * 100) / 100;
  return { regular: pkg.price, final, percent: saved > 0 ? Math.floor((saved / pkg.price) * 100) : 0, saved, offer };
}

/** Days, hours, minutes and seconds left; all zero once the time has passed. */
export function countdownParts(msLeft: number): { days: number; hours: number; minutes: number; seconds: number } {
  const s = Math.max(0, Math.floor(msLeft / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

// ---------- Cairo time: offer dates are typed and shown in Africa/Cairo whatever the admin's device is set to ----------
function cairoOffset(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Cairo", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - Math.floor(at.getTime() / 1000) * 1000;
}
/** "2027-01-31T23:59" typed as Cairo time → the stored instant, or null when the text is not a date. */
export function cairoToIso(local: string): string | null {
  const guess = Date.parse(`${local.length === 16 ? `${local}:00` : local}Z`);
  if (!Number.isFinite(guess)) return null;
  return new Date(guess - cairoOffset(new Date(guess - cairoOffset(new Date(guess))))).toISOString();
}
/** A stored instant → "YYYY-MM-DDTHH:mm" in Cairo time, for a date-time field. */
export function isoToCairo(iso: string): string {
  const at = new Date(iso);
  return new Date(at.getTime() + cairoOffset(at)).toISOString().slice(0, 16);
}

// ---------- add-on services ----------
export type Addon = { id: string; title: L; price: number; priceFrom: boolean; currency: string };
export const addonsQuery = queryOptions({
  queryKey: ["package_addons"],
  queryFn: async (): Promise<Addon[]> => {
    const { data, error } = await db().from("package_addons").select("*").eq("is_published", true).order("sort_order");
    if (error) {
      console.error(`[pricing] add-ons: ${error.message}`);
      throw new Error(`Failed to load add-ons: ${error.message}`);
    }
    return ((data ?? []) as Row[]).map((r) => ({
      id: String(r["id"]),
      title: both(r, "title") ?? { ar: "", en: "" },
      price: Number(r["price"]),
      priceFrom: r["price_from"] === true,
      currency: str(r["currency"]) ?? "EGP",
    }));
  },
  staleTime: 5 * 60 * 1000,
});

// ---------- admin ----------
export type PromotionRow = {
  id: string;
  name: string;
  title_ar: string | null;
  title_en: string | null;
  description_ar: string | null;
  description_en: string | null;
  badge_ar: string | null;
  badge_en: string | null;
  starts_at: string;
  ends_at: string | null;
  is_active: boolean;
  show_banner: boolean;
  countdown: CountdownMode;
  accent: Accent;
  style: "gradient" | "outline";
  max_orders: number | null;
  orders_count: number;
  items: { package_id: string; promo_price: number }[];
};
export type PromoStatus = "off" | "scheduled" | "ended" | "sold_out" | "live";
/** Where an offer stands right now, by the same rule the database uses. */
export function promoStatus(p: Pick<PromotionRow, "is_active" | "starts_at" | "ends_at" | "max_orders" | "orders_count">, now: number): PromoStatus {
  if (!p.is_active) return "off";
  if (p.ends_at && Date.parse(p.ends_at) <= now) return "ended";
  if (p.max_orders !== null && p.orders_count >= p.max_orders) return "sold_out";
  if (Date.parse(p.starts_at) > now) return "scheduled";
  return "live";
}
export const PROMO_STATUS: Record<PromoStatus, L> = {
  off: { ar: "متوقف", en: "Off" },
  scheduled: { ar: "مجدول", en: "Scheduled" },
  ended: { ar: "انتهى", en: "Ended" },
  sold_out: { ar: "اكتمل العدد", en: "Sold out" },
  live: { ar: "سارٍ الآن", en: "Live now" },
};

const must = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};
export async function loadPromotions(): Promise<PromotionRow[]> {
  const { data, error } = await db().from("package_promotions").select("*, items:package_promotion_items(package_id, promo_price)").order("created_at", { ascending: false });
  must(error);
  return (data ?? []) as PromotionRow[];
}
/** Saves an offer and the promotional price of every package in it. */
export async function savePromotion(id: string | null, values: Record<string, unknown>, items: { package_id: string; promo_price: number }[]) {
  const client = db();
  let promoId = id;
  if (promoId) {
    must((await client.from("package_promotions").update(values).eq("id", promoId)).error);
  } else {
    const { data, error } = await client.from("package_promotions").insert(values).select("id").single();
    must(error);
    promoId = String((data as { id: string }).id);
  }
  const keep = items.map((i) => i.package_id);
  let gone = client.from("package_promotion_items").delete().eq("promotion_id", promoId);
  if (keep.length) gone = gone.not("package_id", "in", `(${keep.join(",")})`);
  must((await gone).error);
  if (items.length) {
    must((await client.from("package_promotion_items").upsert(items.map((i) => ({ ...i, promotion_id: promoId })), { onConflict: "promotion_id,package_id" })).error);
  }
}
export async function setPromotionActive(id: string, on: boolean) {
  must((await db().from("package_promotions").update({ is_active: on }).eq("id", id)).error);
}
export async function deletePromotion(id: string) {
  must((await db().from("package_promotions").delete().eq("id", id)).error);
}

export type AddonRow = { id: string; title_ar: string; title_en: string | null; price: number; price_from: boolean; currency: string; sort_order: number; is_published: boolean };
export async function loadAddonRows(): Promise<AddonRow[]> {
  const { data, error } = await db().from("package_addons").select("*").order("sort_order");
  must(error);
  return (data ?? []) as AddonRow[];
}
export async function saveAddon(id: string | null, values: Omit<AddonRow, "id">) {
  must((id ? await db().from("package_addons").update(values).eq("id", id) : await db().from("package_addons").insert(values)).error);
}
export async function deleteAddon(id: string) {
  must((await db().from("package_addons").delete().eq("id", id)).error);
}

export type PriceLogRow = { id: string; package_name: string; field: string; old_value: number | null; new_value: number | null; note: string | null; changed_by: string | null; created_at: string };
export async function loadPriceLog(): Promise<PriceLogRow[]> {
  const { data, error } = await db().from("package_price_log").select("*").order("created_at", { ascending: false }).limit(200);
  must(error);
  return (data ?? []) as PriceLogRow[];
}
/** Stores the order the admin arranged the packages in. */
export async function savePackageOrder(ids: string[]) {
  const results = await Promise.all(ids.map((id, i) => db().from("packages").update({ sort_order: i + 1 }).eq("id", id)));
  for (const r of results) must(r.error);
}

/** Moves one entry of a list to another position. */
export function moved<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}
