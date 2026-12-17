import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { PortfolioCard } from "@/components/cards";
import { CallToAction, EmptyState, RouteError, RouteNotFound } from "@/components/sections";
import { Container, inputClass, PageHeader } from "@/components/ui-kit";
import { categoryLabel, portfolioQuery } from "@/lib/content";
import { usePrefs } from "@/lib/preferences";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/portfolio")({
  validateSearch: (search: Record<string, unknown>): { q?: string; category?: string } => {
    const q = search["q"];
    const category = search["category"];
    return {
      ...(typeof q === "string" && q ? { q } : {}),
      ...(typeof category === "string" && category ? { category } : {}),
    };
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(portfolioQuery),
  head: () => ({
    meta: seo("أعمالنا السابقة", "تصفح نماذج من المواقع والمتاجر والأنظمة التي صممتها وطورتها AT_PLUS_1."),
  }),
  component: Portfolio,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const chip = "rounded-full border px-4 py-2 text-sm font-medium transition-colors";
const chipOn = "border-transparent bg-cta-gradient text-on-brand";
const chipOff = "border-border bg-surface text-muted-foreground hover:border-primary hover:text-primary";

function Portfolio() {
  const { tr, pick } = usePrefs();
  const { data: items } = useSuspenseQuery(portfolioQuery);
  const { q = "", category } = Route.useSearch();
  const navigate = Route.useNavigate();

  const categories = [...new Set(items.map((i) => i.category).filter(Boolean))];
  const active = category && categories.includes(category) ? category : undefined;
  const term = q.trim().toLowerCase();
  const shown = items.filter((item) => {
    if (active && item.category !== active) return false;
    if (!term) return true;
    const haystack = [item.title.ar, item.title.en, item.description.ar, item.description.en, ...item.tags]
      .join(" ")
      .toLowerCase();
    return haystack.includes(term);
  });

  const setCategory = (next: string | undefined) =>
    void navigate({
      to: ".",
      search: (prev) => {
        const { category: _drop, ...rest } = prev;
        return next ? { ...rest, category: next } : rest;
      },
      replace: true,
      resetScroll: false,
    });

  const setQuery = (next: string) =>
    void navigate({
      to: ".",
      search: (prev) => {
        const { q: _drop, ...rest } = prev;
        return next ? { ...rest, q: next } : rest;
      },
      replace: true,
      resetScroll: false,
    });

  return (
    <>
      <PageHeader
        eyebrow={tr("أعمالنا", "Our work")}
        title={tr("أعمالنا السابقة", "Previous work")}
        subtitle={tr("ابحث وتصفح مشروعاتنا حسب النوع.", "Search and browse our projects by type.")}
      />
      <section className="py-16 sm:py-20">
        <Container>
          <div className="mx-auto max-w-xl">
            <label htmlFor="portfolio-search" className="sr-only">
              {tr("ابحث في الأعمال", "Search projects")}
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="portfolio-search"
                type="search"
                value={q}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr("ابحث باسم المشروع أو التقنية…", "Search by project name or technology…")}
                className={cn(inputClass, "rounded-full ps-11")}
              />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5" role="group" aria-label={tr("تصفية الأعمال", "Filter projects")}>
            <button type="button" onClick={() => setCategory(undefined)} className={cn(chip, active ? chipOff : chipOn)} aria-pressed={!active}>
              {tr("الكل", "All")}
            </button>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={cn(chip, active === c ? chipOn : chipOff)}
                aria-pressed={active === c}
              >
                {pick(categoryLabel(c))}
              </button>
            ))}
          </div>

          <p className="mt-8 text-center text-sm text-muted-foreground" aria-live="polite">
            {tr(`عدد النتائج: ${shown.length}`, `${shown.length} result${shown.length === 1 ? "" : "s"}`)}
          </p>

          <div className="mt-8">
            {shown.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {shown.map((item, i) => (
                  <PortfolioCard key={item.id} item={item} index={i} />
                ))}
              </div>
            ) : (
              <EmptyState
                title={tr("لا توجد نتائج مطابقة", "No matching projects")}
                body={tr("جرّب كلمة بحث أخرى أو غيّر التصنيف.", "Try another search term or change the category.")}
              />
            )}
          </div>
        </Container>
      </section>
      <CallToAction />
    </>
  );
}
