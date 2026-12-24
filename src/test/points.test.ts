import { describe, expect, it } from "vitest";
import { afterDiscount, payOptions } from "@/lib/content";
import { inviteLink, refFromSearch } from "@/lib/referrals";
import { codeProblem, dailyPoints, discountPoints, fromDraft, generateCodes, offerIsLive, offerPrice, pendingPoints, pointsError } from "@/lib/points";

const NOW = Date.parse("2026-12-22T12:00:00Z");
const offer = (over: Partial<Parameters<typeof offerIsLive>[0]> = {}) => ({
  discount_type: "percent",
  discount_value: 10,
  service_ids: null,
  starts_at: null,
  ends_at: null,
  max_uses: null,
  uses_count: 0,
  is_active: true,
  ...over,
});

describe("offers on points services", () => {
  it("is live only while switched on, inside its dates and under its usage limit", () => {
    expect(offerIsLive(offer(), NOW)).toBe(true);
    expect(offerIsLive(offer({ is_active: false }), NOW)).toBe(false);
    expect(offerIsLive(offer({ starts_at: "2026-12-23T00:00:00Z" }), NOW)).toBe(false);
    expect(offerIsLive(offer({ ends_at: "2026-12-22T11:59:00Z" }), NOW)).toBe(false);
    expect(offerIsLive(offer({ max_uses: 5, uses_count: 5 }), NOW)).toBe(false);
    expect(offerIsLive(offer({ max_uses: 5, uses_count: 4 }), NOW)).toBe(true);
  });

  it("takes a percentage rounded down or a fixed amount, never more than the price", () => {
    expect(discountPoints(1000, "percent", 10)).toBe(100);
    expect(discountPoints(999, "percent", 20)).toBe(199);
    expect(discountPoints(500, "percent", 150)).toBe(500);
    expect(discountPoints(500, "fixed", 120)).toBe(120);
    expect(discountPoints(500, "fixed", 900)).toBe(500);
  });

  it("shows the largest live offer that covers the service", () => {
    const service = { id: "s1", points_price: 1000 };
    const offers = [
      offer({ discount_value: 10 }),
      offer({ discount_value: 20, service_ids: ["s1"] }),
      offer({ discount_value: 50, service_ids: ["other"] }),
      offer({ discount_value: 90, is_active: false }),
    ];
    expect(offerPrice(service, offers, NOW).final).toBe(800);
    expect(offerPrice(service, [], NOW)).toEqual({ final: 1000, offer: null });
  });
});

describe("points waiting for approval", () => {
  it("counts tasks under review and package orders not yet approved", () => {
    const tasks = [{ id: "t1", points: 50 }, { id: "t2", points: 30 }];
    const submissions = [{ task_id: "t1", status: "pending" }, { task_id: "t2", status: "approved" }];
    const orders = [{ status: "pending", points: 5000 }, { status: "rejected", points: 100 }];
    expect(pendingPoints(submissions, tasks, orders)).toBe(5050);
  });
});

describe("codes", () => {
  it("generates the requested number of different codes with the prefix", () => {
    // A repeating 0..31 counter only ever yields 16 different codes, so the generator would never finish.
    let seed = 7;
    const codes = generateCodes(25, "ramadan 26", (max) => (seed = (seed * 1103515245 + 12345) % 2147483648) % max);
    expect(new Set(codes).size).toBe(25);
    expect(codes.every((c) => /^RAMADAN26-[A-Z2-9]{10}$/.test(c))).toBe(true);
  });

  it("needs the settings that match the code type", () => {
    expect(codeProblem({ kind: "topup", points: 100 })).toBeNull();
    expect(codeProblem({ kind: "topup", points: null })).not.toBeNull();
    expect(codeProblem({ kind: "discount", discount_type: "percent", discount_value: 20 })).toBeNull();
    expect(codeProblem({ kind: "discount", discount_type: "percent", discount_value: 120 })).not.toBeNull();
    expect(codeProblem({ kind: "discount", discount_type: null, discount_value: 20 })).not.toBeNull();
    expect(codeProblem({ kind: "package", package_id: null })).not.toBeNull();
    expect(codeProblem({ kind: "package", package_id: "p1" })).toBeNull();
  });
});

describe("points messages and forms", () => {
  it("explains what the database refused", () => {
    expect(pointsError(new Error("AP_INSUFFICIENT")).en).toBe("Not enough points.");
    expect(pointsError(new Error("AP_CODE_USED")).en).toBe("You have already used this code.");
    expect(pointsError(new Error("network down")).en).toBe("Could not complete this. Please try again.");
  });

  it("builds a personal invite link from the referral code", () => {
    expect(inviteLink("https://site.example", "AT8K92X")).toBe("https://site.example/register?ref=AT8K92X");
    expect(refFromSearch("?ref=at8k92x&src=whatsapp")).toEqual({ code: "AT8K92X", source: "whatsapp" });
    expect(refFromSearch("?ref=<bad>")).toBeNull();
  });

  it("prices a package after its discount and offers points only when allowed", () => {
    expect(afterDiscount(1000, 10, "money")).toBe(900);
    expect(afterDiscount(999, 10, "points")).toBe(900);
    expect(payOptions({ paymentMode: "both", pointsPrice: null })).toEqual(["cash"]);
    expect(payOptions({ paymentMode: "both", pointsPrice: 500 })).toEqual(["cash", "points"]);
    expect(payOptions({ paymentMode: "cash", pointsPrice: 500 })).toEqual(["cash"]);
  });

  it("turns a filled form into stored values", () => {
    const values = fromDraft(
      [
        { key: "title", type: "text" },
        { key: "points", type: "number" },
        { key: "empty", type: "number" },
        { key: "features", type: "lines" },
        { key: "services", type: "multi" },
        { key: "none", type: "multi" },
        { key: "on", type: "bool" },
        { key: "ends", type: "datetime" },
      ],
      { title: "  A ", points: "250", empty: "", features: "one\n\n two ", services: ["s1"], none: [], on: true, ends: "" },
    );
    expect(values).toEqual({ title: "A", points: 250, empty: null, features: ["one", "two"], services: ["s1"], none: null, on: true, ends: null });
  });
});

describe("daily points chart", () => {
  it("sums granted and used points per Cairo day and keeps empty days", () => {
    const series = dailyPoints(
      [
        { points: 100, created_at: "2026-12-22T09:00:00Z" },
        { points: -40, created_at: "2026-12-22T10:00:00Z" },
        { points: 50, created_at: "2026-12-21T22:30:00Z" }, // 00:30 on the 22nd in Cairo
        { points: 70, created_at: "2026-12-20T08:00:00Z" },
        { points: 999, created_at: "2026-12-01T08:00:00Z" }, // outside the window
      ],
      3,
      NOW,
    );
    expect(series).toEqual([
      { day: "2026-12-20", granted: 70, used: 0 },
      { day: "2026-12-21", granted: 0, used: 0 },
      { day: "2026-12-22", granted: 150, used: 40 },
    ]);
  });
});
