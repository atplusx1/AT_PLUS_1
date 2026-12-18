import { queryOptions } from "@tanstack/react-query";
import type { L } from "./preferences";
import { supabase } from "./supabase";

export type Service = {
  id: string;
  slug: string;
  title: L;
  summary: L;
  description: L;
  category: string;
  icon: string;
  features: L[];
};

export type PortfolioItem = {
  id: string;
  title: L;
  description: L;
  category: string;
  image: string | null;
  url: string | null;
  tags: string[];
  client: L | null;
};

export type Review = {
  id: string;
  name: string;
  role: L | null;
  rating: number;
  comment: L;
};

export type Package = {
  id: string;
  key: string;
  name: L;
  description: L;
  price: number | null;
  currency: string | null;
  features: L[];
  popular: boolean;
  delivery: L | null;
};

export type Faq = { id: string; question: L; answer: L };

type Row = Record<string, unknown>;

const text = (v: unknown): string | undefined => {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number") return String(v);
  return undefined;
};

/** Reads a bilingual value from `<base>_ar` / `<base>_en`, or a single `<base>` column. */
export function loc(row: Row, ...bases: string[]): L | null {
  for (const base of bases) {
    const plain = row[base];
    if (plain && typeof plain === "object" && !Array.isArray(plain)) {
      const o = plain as Row;
      const ar = text(o["ar"]);
      const en = text(o["en"]);
      if (ar || en) return { ar: ar ?? en ?? "", en: en ?? ar ?? "" };
    }
    const ar = text(row[`${base}_ar`]);
    const en = text(row[`${base}_en`]);
    const single = text(plain);
    if (ar || en || single) {
      return { ar: ar ?? single ?? en ?? "", en: en ?? single ?? ar ?? "" };
    }
  }
  return null;
}

const toArray = (v: unknown): unknown[] => {
  if (Array.isArray(v)) return v;
  if (typeof v === "string" && v.trim()) {
    try {
      const parsed: unknown = JSON.parse(v);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // not JSON: treat as a line- or comma-separated list
    }
    return v
      .split(/\n|,|،/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

export function locList(row: Row, base: string): L[] {
  const ar = toArray(row[`${base}_ar`]).map(text);
  const en = toArray(row[`${base}_en`]).map(text);
  if (ar.length || en.length) {
    const out: L[] = [];
    for (let i = 0; i < Math.max(ar.length, en.length); i++) {
      const a = ar[i];
      const e = en[i];
      if (a || e) out.push({ ar: a ?? e ?? "", en: e ?? a ?? "" });
    }
    return out;
  }
  const out: L[] = [];
  for (const item of toArray(row[base])) {
    if (item && typeof item === "object") {
      const l = loc({ v: item }, "v") ?? loc(item as Row, "text", "title", "name");
      if (l) out.push(l);
    } else {
      const s = text(item);
      if (s) out.push({ ar: s, en: s });
    }
  }
  return out;
}

const empty: L = { ar: "", en: "" };
const rowId = (row: Row, i: number) => text(row["id"]) ?? String(i);
const visible = (row: Row) =>
  row["is_active"] !== false && row["is_published"] !== false && row["is_visible"] !== false;
const order = (row: Row) => {
  const v = row["sort_order"] ?? row["display_order"] ?? row["order_index"] ?? row["position"];
  return typeof v === "number" ? v : Number.MAX_SAFE_INTEGER;
};
const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");

export function mapService(row: Row, i: number): Service {
  const title = loc(row, "title", "name") ?? empty;
  // The services table holds title_ar/en and summary_ar/en only, so the summary doubles as the description.
  const summary = loc(row, "summary", "short_description", "excerpt");
  const description = loc(row, "description", "details", "content") ?? summary ?? empty;
  return {
    id: rowId(row, i),
    slug: text(row["slug"]) ?? (slugify(title.en) || rowId(row, i)),
    title,
    summary: summary ?? description,
    description,
    category: text(row["category"]) ?? "",
    icon: text(row["icon"]) ?? "Sparkles",
    features: locList(row, "features"),
  };
}

export function mapPortfolio(row: Row, i: number): PortfolioItem {
  return {
    id: rowId(row, i),
    title: loc(row, "title", "name") ?? empty,
    description: loc(row, "description", "summary") ?? empty,
    category: text(row["category"]) ?? "",
    image: text(row["image_url"]) ?? text(row["cover_url"]) ?? text(row["thumbnail_url"]) ?? null,
    url: text(row["project_url"]) ?? text(row["live_url"]) ?? text(row["url"]) ?? null,
    tags: toArray(row["tags"] ?? row["technologies"])
      .map(text)
      .filter((t): t is string => Boolean(t)),
    client: loc(row, "client", "client_name"),
  };
}

export function mapReview(row: Row, i: number): Review {
  const rating = Number(row["rating"] ?? row["stars"] ?? 5);
  return {
    id: rowId(row, i),
    // The reviews table has no name column (only client_id), so the card shows a generic label.
    name: text(row["name"]) ?? text(row["client_name"]) ?? text(row["author_name"]) ?? "",
    role: loc(row, "role", "position", "company", "job_title"),
    rating: Number.isFinite(rating) ? Math.min(5, Math.max(1, Math.round(rating))) : 5,
    comment: loc(row, "comment", "content", "review", "message", "body") ?? empty,
  };
}

/** packages.delivery_days is a number of days; shown as "7 أيام" / "7 days". */
export function deliveryFromDays(value: unknown): L | null {
  const days = Number(value);
  if (value === null || value === undefined || value === "" || !Number.isFinite(days) || days <= 0) return null;
  const n = Math.round(days);
  const ar = n === 1 ? "يوم واحد" : n === 2 ? "يومان" : n <= 10 ? `${n} أيام` : `${n} يومًا`;
  return { ar, en: n === 1 ? "1 day" : `${n} days` };
}

export function mapPackage(row: Row, i: number): Package {
  const name = loc(row, "name", "title") ?? empty;
  const rawPrice = row["price"] ?? row["starting_price"] ?? row["price_from"];
  const price = rawPrice === null || rawPrice === undefined || rawPrice === "" ? null : Number(rawPrice);
  return {
    id: rowId(row, i),
    key: (text(row["slug"]) ?? text(row["key"]) ?? name.en).toLowerCase(),
    name,
    description: loc(row, "description", "summary") ?? empty,
    price: price !== null && Number.isFinite(price) && price > 0 ? price : null,
    currency: text(row["currency"]) ?? null,
    features: locList(row, "features"),
    popular: row["is_popular"] === true || row["is_featured"] === true,
    delivery: loc(row, "delivery_time", "delivery", "duration") ?? deliveryFromDays(row["delivery_days"]),
  };
}

export function mapFaq(row: Row, i: number): Faq {
  return {
    id: rowId(row, i),
    question: loc(row, "question", "title") ?? empty,
    answer: loc(row, "answer", "content", "body") ?? empty,
  };
}

async function readTable<T>(
  table: string,
  map: (row: Row, i: number) => T,
  options: { approvedOnly?: boolean } = {},
): Promise<T[]> {
  if (!supabase) {
    throw new Error("Supabase is not configured; site content cannot be loaded.");
  }
  let query = supabase.from(table).select("*");
  if (options.approvedOnly) query = query.eq("is_approved", true);
  const { data, error } = await query;
  if (error) {
    console.error(`[content] ${table}: ${error.message}`);
    throw new Error(`Failed to load ${table}: ${error.message}`);
  }
  return ((data ?? []) as Row[])
    .filter(visible)
    .sort((a, b) => order(a) - order(b))
    .map(map);
}

const staleTime = 5 * 60 * 1000;

export const servicesQuery = queryOptions({
  queryKey: ["services"],
  queryFn: () => readTable("services", mapService),
  staleTime,
});

export const portfolioQuery = queryOptions({
  queryKey: ["portfolio_items"],
  queryFn: () => readTable("portfolio_items", mapPortfolio),
  staleTime,
});

// Only approved reviews are ever shown; there are no invented reviews as a fallback.
export const reviewsQuery = queryOptions({
  queryKey: ["reviews", "approved"],
  queryFn: () => readTable<Review>("reviews", mapReview, { approvedOnly: true }),
  staleTime,
});

export type SiteStats = { registrations: number; delivered: number; portfolio: number; reviews: number };

const count = (v: unknown): number => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

export function mapSiteStats(raw: unknown): SiteStats {
  const row = (raw && typeof raw === "object" ? raw : {}) as Row;
  return {
    registrations: count(row["registrations"]),
    delivered: count(row["delivered"]),
    portfolio: count(row["portfolio"]),
    reviews: count(row["reviews"]),
  };
}

// Live counts from the database's public_site_stats() function; never invented numbers.
export const siteStatsQuery = queryOptions({
  queryKey: ["site_stats"],
  queryFn: async () => {
    if (!supabase) throw new Error("Supabase is not configured; site content cannot be loaded.");
    const { data, error } = await supabase.rpc("public_site_stats");
    if (error) {
      console.error(`[content] public_site_stats: ${error.message}`);
      throw new Error(`Failed to load site stats: ${error.message}`);
    }
    return mapSiteStats(data);
  },
  staleTime: 60 * 1000,
});

export const packagesQuery = queryOptions({
  queryKey: ["packages"],
  queryFn: () => readTable("packages", mapPackage),
  staleTime,
});

export const faqsQuery = queryOptions({
  queryKey: ["faqs"],
  queryFn: () => readTable("faqs", mapFaq),
  staleTime,
});

export const CATEGORY_LABELS: Record<string, L> = {
  web: { ar: "مواقع الويب", en: "Websites" },
  ecommerce: { ar: "التجارة الإلكترونية", en: "E-commerce" },
  apps: { ar: "تطبيقات وأنظمة", en: "Apps & Systems" },
  design: { ar: "التصميم", en: "Design" },
  marketing: { ar: "التسويق الرقمي", en: "Digital Marketing" },
  support: { ar: "الدعم والصيانة", en: "Support" },
  other: { ar: "أخرى", en: "Other" },
};

export function categoryLabel(key: string): L {
  return CATEGORY_LABELS[key] ?? { ar: key, en: key };
}

export function formatPrice(price: number, currency: string | null, lang: "ar" | "en") {
  try {
    return new Intl.NumberFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US", {
      ...(currency ? { style: "currency" as const, currency } : {}),
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return currency ? `${price} ${currency}` : String(price);
  }
}
