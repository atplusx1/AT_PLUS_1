import { describe, expect, it } from "vitest";
import { contactSchema } from "@/lib/contact";
import { loc, mapReview, orFallback } from "@/lib/content";

describe("content rules", () => {
  it("shows the default data when a table is empty", () => {
    expect(orFallback([], ["default"])).toEqual(["default"]);
    expect(orFallback(null, ["default"])).toEqual(["default"]);
  });

  it("shows the table's rows when it has any", () => {
    expect(orFallback(["row"], ["default"])).toEqual(["row"]);
  });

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
