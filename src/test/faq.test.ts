import { describe, expect, it } from "vitest";
import { FAQ_ENTRIES, searchFaq } from "@/lib/faq";
import { DEFAULT_FAQ } from "@/lib/faq-defaults";

describe("help-centre questions", () => {
  it("keeps the seven sections in the described order with a continuous numbering", () => {
    expect(DEFAULT_FAQ.map((c) => c.slug)).toEqual(["services", "pricing", "delivery", "hosting", "accounts", "at-point", "support"]);
    expect(DEFAULT_FAQ.map((c) => c.faqs.length)).toEqual([5, 3, 5, 5, 4, 4, 3]);
    expect(FAQ_ENTRIES.map((e) => e.number)).toEqual(Array.from({ length: 29 }, (_, i) => i + 1));
    expect(FAQ_ENTRIES[0]?.question.ar).toBe("ما هي خدمات AT_PLUS_1؟");
  });

  it("mentions nothing the site does not have", () => {
    const all = FAQ_ENTRIES.map((e) => `${e.question.ar} ${e.answer.ar} ${e.answer.en}`).join(" ");
    expect(all).not.toMatch(/حاسبة|calculator|التواصل الاجتماعي|social media/i);
  });

  it("searches in Arabic and English and filters by section", () => {
    expect(searchFaq(FAQ_ENTRIES, "الإستضافه").some((e) => e.category === "hosting")).toBe(true);
    expect(searchFaq(FAQ_ENTRIES, "forgot password").map((e) => e.id)).toEqual(["accounts-2"]);
    expect(searchFaq(FAQ_ENTRIES, "", "pricing")).toHaveLength(3);
    expect(searchFaq(FAQ_ENTRIES, "zzzz")).toHaveLength(0);
  });
});
