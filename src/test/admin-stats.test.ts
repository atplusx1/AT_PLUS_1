import { describe, expect, it } from "vitest";
import { createdInMonth, growthPercent, paidRevenue, requestSeries, searchAdminData } from "@/lib/admin-stats";
import type { AdminData } from "@/lib/admin-data";

const now = new Date(2026, 11, 21, 15, 0, 0);
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m, d, h).toISOString();

describe("admin dashboard numbers", () => {
  it("counts only paid payments as revenue, per currency", () => {
    const totals = paidRevenue([
      { amount: 400, currency: "EGP", status: "paid" },
      { amount: 250, currency: "EGP", status: "pending_payment" },
      { amount: 100, currency: "EGP", status: "refunded" },
      { amount: 50, currency: "USD", status: "paid" },
      { amount: 600, currency: null, status: "paid" },
    ]);
    expect(totals).toEqual([
      { currency: "EGP", total: 1000 },
      { currency: "USD", total: 50 },
    ]);
  });

  it("puts each request in the month it was created", () => {
    const dates = [at(2026, 11, 18), at(2026, 11, 21), at(2026, 9, 3), at(2025, 10, 30)];
    const series = requestSeries(dates, "year", now, "en");
    expect(series).toHaveLength(12);
    expect(series.at(-1)?.count).toBe(2);
    expect(series.at(-3)?.count).toBe(1);
    expect(series.reduce((sum, p) => sum + p.count, 0)).toBe(3);
    expect(requestSeries(dates, "week", now, "en").reduce((sum, p) => sum + p.count, 0)).toBe(2);
    expect(requestSeries(dates, "day", now, "en").reduce((sum, p) => sum + p.count, 0)).toBe(1);
  });

  it("compares this month with the last one", () => {
    const rows = [{ created_at: at(2026, 11, 2) }, { created_at: at(2026, 10, 2) }, { created_at: null }];
    expect(createdInMonth(rows, now)).toBe(1);
    expect(createdInMonth(rows, now, 1)).toBe(1);
    expect(growthPercent(3, 2)).toBe(50);
    expect(growthPercent(3, 0)).toBeNull();
  });

  it("searches requests, projects and clients", () => {
    const data = {
      requests: [{ title: "Shop", request_number: "REQ-1" }],
      projects: [{ title: "Shop build", project_number: "PRJ-9" }],
      clients: [{ full_name: "Mona", phone: "0100" }],
    } as unknown as AdminData;
    expect(searchAdminData(data, "shop").map((h) => h.section)).toEqual(["requests", "projects"]);
    expect(searchAdminData(data, "0100")[0]?.title).toBe("Mona");
    expect(searchAdminData(data, "s")).toEqual([]);
  });
});
