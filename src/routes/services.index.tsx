import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ServiceCard } from "@/components/cards";
import { CallToAction, EmptyState, RouteError, RouteNotFound } from "@/components/sections";
import { Container, PageHeader } from "@/components/ui-kit";
import { categoryLabel, servicesQuery } from "@/lib/content";
import { usePrefs } from "@/lib/preferences";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/services/")({
  validateSearch: (search: Record<string, unknown>): { category?: string } => {
    const category = search["category"];
    return typeof category === "string" && category ? { category } : {};
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () => ({
    meta: seo("خدماتنا", "خدمات AT_PLUS_1: تطوير المواقع، المتاجر الإلكترونية، تطبيقات الويب، التصميم، الهوية البصرية والدعم الفني."),
  }),
  component: Services,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const chip = "rounded-full border px-4 py-2 text-sm font-medium transition-colors";
const chipOn = "border-transparent bg-cta-gradient text-on-brand";
const chipOff = "border-border bg-surface text-muted-foreground hover:border-primary hover:text-primary";

function Services() {
  const { tr, pick } = usePrefs();
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { category } = Route.useSearch();
  const categories = [...new Set(services.map((s) => s.category).filter(Boolean))];
  const active = category && categories.includes(category) ? category : undefined;
  const shown = active ? services.filter((s) => s.category === active) : services;

  return (
    <>
      <PageHeader
        eyebrow={tr("خدماتنا", "Services")}
        title={tr("خدمات رقمية متكاملة", "Complete digital services")}
        subtitle={tr(
          "اختر الخدمة التي تناسب احتياجك، أو تواصل معنا لنقترح عليك الحل الأنسب.",
          "Pick the service that fits your need, or contact us and we will suggest the right solution.",
        )}
      />
      <section className="py-16 sm:py-20">
        <Container>
          <div className="flex flex-wrap justify-center gap-2.5" role="group" aria-label={tr("تصفية الخدمات", "Filter services")}>
            <Link to="/services" className={cn(chip, active ? chipOff : chipOn)} aria-current={active ? undefined : "true"}>
              {tr("الكل", "All")}
            </Link>
            {categories.map((c) => (
              <Link
                key={c}
                to="/services"
                search={{ category: c }}
                className={cn(chip, active === c ? chipOn : chipOff)}
                aria-current={active === c ? "true" : undefined}
              >
                {pick(categoryLabel(c))}
              </Link>
            ))}
          </div>
          <div className="mt-12">
            {shown.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {shown.map((s) => (
                  <ServiceCard key={s.id} service={s} />
                ))}
              </div>
            ) : (
              <EmptyState title={tr("لا توجد خدمات", "No services")} body={tr("جرّب تصنيفًا آخر.", "Try another category.")} />
            )}
          </div>
        </Container>
      </section>
      <CallToAction />
    </>
  );
}
