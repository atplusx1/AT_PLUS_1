// Numbers shown on the admin dashboard, worked out from the rows the admin already loaded.
import type { AdminData } from "./admin-data";

export type Range = "day" | "week" | "month" | "year";
export type SeriesPoint = { label: string; count: number };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const time = (value: string | null) => (value ? new Date(value).getTime() : Number.NaN);

/** How many rows were created in the calendar month `offset` months before `now` (0 = this month). */
export function createdInMonth(rows: { created_at: string | null }[], now: Date, offset = 0): number {
  const start = new Date(now.getFullYear(), now.getMonth() - offset, 1).getTime();
  const end = new Date(now.getFullYear(), now.getMonth() - offset + 1, 1).getTime();
  return rows.filter((row) => {
    const at = time(row.created_at);
    return at >= start && at < end;
  }).length;
}

/** Requests per hour (today), per day (last 7 or 30 days) or per month (last 12 months). */
export function requestSeries(dates: (string | null)[], range: Range, now: Date, locale: string): SeriesPoint[] {
  const buckets: { start: number; end: number; label: string }[] = [];
  if (range === "year") {
    for (let i = 11; i >= 0; i -= 1) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      buckets.push({ start: start.getTime(), end: end.getTime(), label: start.toLocaleDateString(locale, { month: "short" }) });
    }
  } else if (range === "day") {
    const top = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours()).getTime();
    for (let i = 23; i >= 0; i -= 1) {
      const start = top - i * HOUR;
      buckets.push({ start, end: start + HOUR, label: new Date(start).toLocaleTimeString(locale, { hour: "numeric" }) });
    }
  } else {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    for (let i = (range === "week" ? 7 : 30) - 1; i >= 0; i -= 1) {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i).getTime();
      buckets.push({
        start,
        end: i === 0 ? today + DAY : new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1).getTime(),
        label: new Date(start).toLocaleDateString(locale, { day: "numeric", month: "numeric" }),
      });
    }
  }
  const times = dates.map(time);
  return buckets.map((b) => ({ label: b.label, count: times.filter((at) => at >= b.start && at < b.end).length }));
}

/** Requests grouped by site type, largest group first. */
export function siteTypeBreakdown(requests: { site_type: string }[]): { type: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const r of requests) counts.set(r.site_type || "other", (counts.get(r.site_type || "other") ?? 0) + 1);
  return [...counts.entries()].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count);
}

/** Money actually received: only payments marked paid count, kept apart by currency. */
export function paidRevenue(payments: { amount: number; currency: string | null; status: string | null }[]): { currency: string; total: number }[] {
  const totals = new Map<string, number>();
  for (const p of payments) {
    if (p.status !== "paid") continue;
    const currency = p.currency || "EGP";
    totals.set(currency, (totals.get(currency) ?? 0) + Number(p.amount));
  }
  return [...totals.entries()].map(([currency, total]) => ({ currency, total })).sort((a, b) => b.total - a.total);
}

/** Change from the previous month in percent; null when there is nothing to compare with. */
export function growthPercent(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

const DONE = ["delivered", "completed"];
export const isDone = (status: string | null) => DONE.includes(status ?? "");

export function dashboardStats(data: AdminData, now: Date) {
  const active = data.projects.filter((p) => !isDone(p.status));
  const done = data.projects.filter((p) => isDone(p.status));
  const rated = data.reviews.filter((r) => Number.isFinite(r.rating));
  const quoted = data.requests.filter((r) => typeof r.quoted_days === "number" && r.quoted_days > 0);
  const paid = data.payments.filter((p) => p.status === "paid");
  return {
    clients: data.clients.length,
    clientsNew: createdInMonth(data.clients, now),
    requests: data.requests.length,
    requestsNew: createdInMonth(data.requests, now),
    requestsGrowth: growthPercent(createdInMonth(data.requests, now), createdInMonth(data.requests, now, 1)),
    activeProjects: active.length,
    activeNew: createdInMonth(active, now),
    doneProjects: done.length,
    waitingProjects: data.projects.filter((p) => p.status === "waiting_start").length,
    runningProjects: active.filter((p) => p.status !== "waiting_start").length,
    avgProgress: active.length ? Math.round(active.reduce((sum, p) => sum + (p.progress ?? 0), 0) / active.length) : null,
    revenue: paidRevenue(data.payments),
    revenueNew: paidRevenue(paid.filter((p) => createdInMonth([p], now) === 1)),
    avgRating: rated.length ? rated.reduce((sum, r) => sum + r.rating, 0) / rated.length : null,
    ratingCount: rated.length,
    avgDays: quoted.length ? Math.round(quoted.reduce((sum, r) => sum + (r.quoted_days ?? 0), 0) / quoted.length) : null,
  };
}

export type AttentionItem = { section: string; count: number; ar: string; en: string };

/** What is waiting for the admin; drives the bell and its count. */
export function attentionItems(data: AdminData, unreadMessages: number): AttentionItem[] {
  return [
    { section: "requests", count: data.requests.filter((r) => (r.status ?? "new") === "new").length, ar: "طلبات جديدة بانتظار المراجعة", en: "New requests to review" },
    { section: "messages", count: unreadMessages, ar: "رسائل غير مقروءة من العملاء", en: "Unread client messages" },
    { section: "support", count: data.revisions.filter((r) => (r.status ?? "pending") === "pending").length, ar: "طلبات تعديل معلّقة", en: "Open change requests" },
    { section: "finance", count: data.payments.filter((p) => p.status === "pending_payment").length, ar: "مدفوعات بانتظار الدفع", en: "Payments awaiting payment" },
    { section: "reviews", count: data.reviews.filter((r) => r.is_approved !== true).length, ar: "تقييمات بانتظار الاعتماد", en: "Reviews awaiting approval" },
  ].filter((item) => item.count > 0);
}

export type SearchHit = { section: string; title: string; hint: string };

/** Finds requests, projects and clients whose number, title, name or phone contains the text. */
export function searchAdminData(data: AdminData, text: string): SearchHit[] {
  const q = text.trim().toLowerCase();
  if (q.length < 2) return [];
  const has = (...values: (string | null | undefined)[]) => values.some((v) => (v ?? "").toLowerCase().includes(q));
  const hits: SearchHit[] = [];
  for (const r of data.requests) if (has(r.title, r.request_number)) hits.push({ section: "requests", title: r.title, hint: r.request_number });
  for (const p of data.projects) if (has(p.title, p.project_number)) hits.push({ section: "projects", title: p.title, hint: p.project_number });
  for (const c of data.clients) if (has(c.full_name, c.phone)) hits.push({ section: "clients", title: c.full_name, hint: c.phone ?? "" });
  return hits.slice(0, 8);
}
