import { describe, expect, it } from "vitest";
import { authLinkOutcome } from "@/lib/auth";
import { contactSchema } from "@/lib/contact";
import { loc, mapFaq, mapPackage, mapPortfolio, mapReview, mapService, mapSiteStats } from "@/lib/content";
import { buildThreads } from "@/lib/admin-data";
import { statusLabel } from "@/lib/status";
import { reviewableProjects, type ClientProject, type ClientReview } from "@/lib/portal-data";

describe("content rules", () => {
  it("reads bilingual columns and falls back to the other language", () => {
    expect(loc({ title_ar: "عنوان", title_en: "Title" }, "title")).toEqual({ ar: "عنوان", en: "Title" });
    expect(loc({ title: "Only" }, "title")).toEqual({ ar: "Only", en: "Only" });
    expect(loc({}, "title")).toBeNull();
  });

  it("keeps review ratings between 1 and 5", () => {
    expect(mapReview({ rating: 9, name: "A" }, 0).rating).toBe(5);
    expect(mapReview({ rating: 0, name: "A" }, 0).rating).toBe(1);
  });
});

describe("rows shaped like the real tables", () => {
  it("reads a service from title and summary columns", () => {
    const s = mapService({ id: "1", title_ar: "تطوير", title_en: "Web Development", summary_ar: "ملخص", summary_en: "Summary" }, 0);
    expect(s.title).toEqual({ ar: "تطوير", en: "Web Development" });
    expect(s.description).toEqual({ ar: "ملخص", en: "Summary" });
    expect(s.slug).toBe("web-development");
    expect(mapService({ title: "Unknown category" }, 1).category).toBe("");
  });

  it("reads a portfolio item from single-language columns", () => {
    const p = mapPortfolio({ id: "1", title: "Shop", summary: "Online store", category: "ecommerce", image_url: "https://x/y.png", live_url: "https://shop.example" }, 0);
    expect(p.title.en).toBe("Shop");
    expect(p.description.ar).toBe("Online store");
    expect(p.url).toBe("https://shop.example");
  });

  it("turns a package's delivery_days into a delivery time", () => {
    const pkg = mapPackage({ id: "1", name: "Starter", price: 299, features: ["One page"], delivery_days: 7 }, 0);
    expect(pkg.delivery).toEqual({ ar: "7 أيام", en: "7 days" });
    expect(pkg.price).toBe(299);
    expect(mapPackage({ id: "2", name: "Custom", price: null }, 1).delivery).toBeNull();
    expect(mapPackage({ id: "3", name: "No currency", price: 99 }, 2).currency).toBeNull();
  });

  it("reads a review without a name column and a bilingual faq", () => {
    expect(mapReview({ id: "1", comment: "Great", rating: 5, is_approved: true }, 0).name).toBe("");
    expect(mapFaq({ id: "1", question_ar: "س", question_en: "Q", answer_ar: "ج", answer_en: "A" }, 0).answer.en).toBe("A");
  });
});

describe("contact form rules", () => {
  const valid = { name: "Sara Ali", email: "sara@example.com", phone: "", subject: "New website", message: "I need a company website." };

  it("accepts a complete message", () => {
    expect(contactSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects an invalid email and a too-short message", () => {
    expect(contactSchema.safeParse({ ...valid, email: "nope" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, message: "hi" }).success).toBe(false);
  });
});

describe("emailed link results", () => {
  it("reports an expired or used confirmation link", () => {
    expect(authLinkOutcome("error=access_denied&error_code=otp_expired&error_description=x")?.tone).toBe("error");
  });

  it("reports a confirmed sign-up", () => {
    expect(authLinkOutcome("access_token=abc&type=signup&")?.tone).toBe("success");
  });

  it("stays quiet on an ordinary visit and on a password recovery link", () => {
    expect(authLinkOutcome("&")).toBeNull();
    expect(authLinkOutcome("access_token=abc&type=recovery")).toBeNull();
  });
});

describe("home page numbers", () => {
  it("shows the counts the database returns and zero for anything missing", () => {
    expect(mapSiteStats({ registrations: 2, delivered: "3", portfolio: 0 })).toEqual({
      registrations: 2,
      delivered: 3,
      portfolio: 0,
      reviews: 0,
    });
    expect(mapSiteStats(null).registrations).toBe(0);
  });
});

describe("client reviews", () => {
  it("allows one review per project", () => {
    const project = (id: string): ClientProject => ({ id, project_number: id, title: id, status: "delivered", progress: 100, due_date: null });
    const review: ClientReview = { id: "r", project_id: "a", rating: 5, comment: null, is_approved: false, created_at: null };
    expect(reviewableProjects([project("a"), project("b")], [review]).map((p) => p.id)).toEqual(["b"]);
  });
});

describe("admin conversations", () => {
  const client = { id: "c1", full_name: "Sara", phone: null, avatar_url: null, account_status: "active", created_at: null };
  const request = { id: "r1", client_id: "c1", title: "Shop" } as never;
  const msg = (id: string, sender: string, at: string, read: boolean) => ({
    id, request_id: "r1", project_id: null, sender_id: sender, body: id, is_read: read, created_at: at,
  });

  it("groups a request's messages into one conversation and counts only the client's unread ones", () => {
    const threads = buildThreads({
      clients: [client],
      requests: [request],
      projects: [],
      messages: [msg("b", "admin", "2026-01-02", false), msg("a", "c1", "2026-01-01", false), msg("c", "c1", "2026-01-03", true)],
    });
    expect(threads).toHaveLength(1);
    expect(threads[0]?.clientName).toBe("Sara");
    expect(threads[0]?.unread).toBe(1);
    expect(threads[0]?.messages.map((m) => m.id)).toEqual(["a", "b", "c"]);
  });

  it("shows a readable label for stored statuses and keeps unknown ones as they are", () => {
    expect(statusLabel("pending_payment").ar).toBe("بانتظار الدفع");
    expect(statusLabel("something_else").en).toBe("something_else");
  });
});
