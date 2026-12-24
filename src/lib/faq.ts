// The help-centre list as the page uses it: one flat, numbered list plus search.
import { DEFAULT_FAQ } from "./faq-defaults";
import type { L } from "./preferences";

export type FaqEntry = {
  /** Stable id used in share links, e.g. `pricing-2`. */
  id: string;
  /** Position in the whole list, starting at 1. */
  number: number;
  category: string;
  categoryName: L;
  question: L;
  answer: L;
  featured: boolean;
};

export const FAQ_ENTRIES: FaqEntry[] = DEFAULT_FAQ.flatMap((category) =>
  category.faqs.map((faq, i) => ({
    id: `${category.slug}-${i + 1}`,
    number: 0,
    category: category.slug,
    categoryName: category.name,
    question: faq.question,
    answer: faq.answer,
    featured: faq.featured === true,
  })),
).map((entry, i) => ({ ...entry, number: i + 1 }));

/** Lower-cases and folds Arabic letter variants so "إستضافه" finds "استضافة". */
export function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

/** Entries in list order that are in `category` (when given) and contain every word of `query`, in either language. */
export function searchFaq(entries: FaqEntry[], query: string, category?: string): FaqEntry[] {
  const words = normalizeSearch(query).split(" ").filter(Boolean);
  return entries.filter((entry) => {
    if (category && entry.category !== category) return false;
    if (words.length === 0) return true;
    const haystack = normalizeSearch(
      [entry.question.ar, entry.question.en, entry.answer.ar, entry.answer.en, entry.categoryName.ar, entry.categoryName.en].join(" "),
    );
    return words.every((word) => haystack.includes(word));
  });
}
