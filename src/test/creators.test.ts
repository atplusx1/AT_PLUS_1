import { describe, expect, it } from "vitest";
import { analytics, claimLink, creatorError, creatorRef, creatorsCsv, mergeCreators, referralLink, visitSource, type Creator, type CreatorNumbers } from "@/lib/creators";

const numbers = (id: string, over: Partial<CreatorNumbers>): CreatorNumbers => ({
  id, visits: 0, visitors: 0, registered: 0, customers: 0, requests: 0, code_requests: 0, paid_customers: 0, sales: 0, commission: 0, cost: 0, refunded: 0, ...over,
});
const creator = (id: string, name: string): Creator => ({
  id, name, social_url: null, platform: "tiktok", contact: null, discount_percent: 10, commission_percent: 20, attribution_days: 30,
  status: "active", ref_code: name.toUpperCase(), discount_code: `${name.toUpperCase()}10`, link_revoked: false, user_id: null, claimed_at: null, created_at: "2026-12-23T00:00:00Z",
});

describe("creator link codes", () => {
  it("accepts a code that starts with a letter and ignores the numeric customer invite", () => {
    expect(creatorRef(" ahmed ")).toBe("AHMED");
    expect(creatorRef("AB12")).toBe("AB12");
    expect(creatorRef("12345")).toBeNull();
    expect(creatorRef("ab")).toBeNull();
    expect(creatorRef("a-b-c")).toBeNull();
    expect(creatorRef(null)).toBeNull();
  });
  it("builds the referral link and the one-time dashboard link", () => {
    expect(referralLink("https://x.com", "AHMED")).toBe("https://x.com/?ref=AHMED");
    expect(claimLink("https://x.com", "tok")).toBe("https://x.com/creator/claim?token=tok");
  });
  it("records another site as the source, else utm_source", () => {
    expect(visitSource("https://tiktok.com/@a", "?utm_source=ad", "at.plus")).toBe("https://tiktok.com/@a");
    expect(visitSource("https://at.plus/pricing", "?utm_source=ad", "at.plus")).toBe("ad");
    expect(visitSource("", "", "at.plus")).toBeNull();
  });
});

describe("creator error messages", () => {
  it("translates the database codes, including a taken code", () => {
    expect(creatorError(new Error("CR_FORBIDDEN")).en).toBe("Only an admin can do this.");
    expect(creatorError({ message: "CR_CODE_TAKEN" }).en).toContain("another creator");
    expect(creatorError(new Error('duplicate key value violates unique constraint "creators_discount_code_key"')).en).toContain("another creator");
    expect(creatorError(new Error("CR_PERCENT")).ar).toContain("100");
    expect(creatorError(new Error("boom")).en).toBe("Could not complete this. Please try again.");
  });
});

describe("creator analytics", () => {
  const rows = [
    numbers("a", { visits: 40, registered: 4, requests: 3, code_requests: 2, paid_customers: 2, sales: 5000, commission: 500, cost: 1200, refunded: 100 }),
    numbers("b", { visits: 10, registered: 1, requests: 1, code_requests: 1, paid_customers: 1, sales: 1000.5, commission: 100.05, cost: 0 }),
  ];
  it("net revenue is sales minus commissions and service cost", () => {
    const t = analytics(rows);
    expect(t.sales).toBe(6000.5);
    expect(t.commission).toBe(600.05);
    expect(t.cost).toBe(1200);
    expect(t.net).toBe(4200.45);
    expect(t.discountsUsed).toBe(3);
  });
  it("conversion is paying customers per 100 visits, and 0 without visits", () => {
    expect(analytics(rows).conversion).toBe(6);
    expect(analytics([numbers("c", { paid_customers: 0 })]).conversion).toBe(0);
  });
  it("a creator missing from the period counts as zero, and the CSV carries the link", () => {
    const merged = mergeCreators([creator("a", "ahmed"), creator("z", "zed")], rows);
    expect(merged[0]?.visits).toBe(40);
    expect(merged[1]?.visits).toBe(0);
    expect(merged[1]?.name).toBe("zed");
    const csv = creatorsCsv(merged, "https://x.com").split("\n");
    expect(csv).toHaveLength(3);
    expect(csv[1]).toContain('"https://x.com/?ref=AHMED"');
    expect(csv[1]).toContain('"3300"');
  });
});
