import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { PortfolioCard, ReviewCard, ServiceCard } from "@/components/cards";
import { CallToAction, EmptyState, Hero, Process, RouteError, RouteNotFound, WhyUs } from "@/components/sections";
import { SiteStatsSection } from "@/components/site-stats";
import { btn, Container, SectionHeading } from "@/components/ui-kit";
import { portfolioQuery, reviewsQuery, servicesQuery, siteStatsQuery } from "@/lib/content";
import { usePrefs } from "@/lib/preferences";
import { seo } from "@/lib/seo";

// The home route ships no og:image, so serve-time hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(servicesQuery),
      context.queryClient.ensureQueryData(portfolioQuery),
      context.queryClient.ensureQueryData(reviewsQuery),
      context.queryClient.ensureQueryData(siteStatsQuery),
    ]),
  head: () => ({
    meta: seo(
      "حوّل فكرتك إلى تجربة رقمية متكاملة",
      "AT_PLUS_1 — Think Deep. Create Smart. نصمم ونطور المواقع والمتاجر والأنظمة الرقمية من الفكرة حتى الإطلاق.",
    ),
  }),
  component: Index,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Index() {
  const { tr } = usePrefs();
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { data: portfolio } = useSuspenseQuery(portfolioQuery);
  const { data: reviews } = useSuspenseQuery(reviewsQuery);
  const { data: stats } = useSuspenseQuery(siteStatsQuery);
  const arrow = <ArrowLeft className="size-4 ltr:rotate-180" aria-hidden="true" />;

  return (
    <>
      <Hero />
      <SiteStatsSection stats={stats} />

      <section className="py-20 sm:py-28">
        <Container>
          <SectionHeading
            eyebrow={tr("خدماتنا", "Services")}
            title={tr("كل ما تحتاجه لحضور رقمي قوي", "Everything you need for a strong digital presence")}
            subtitle={tr(
              "من الموقع التعريفي إلى المتجر والنظام المخصص، نغطي رحلتك الرقمية كاملة.",
              "From a company website to a store or custom system, we cover your whole digital journey.",
            )}
          />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {services.slice(0, 8).map((s) => (
              <ServiceCard key={s.id} service={s} />
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link to="/services" className={btn("outline", "md")}>
              {tr("كل الخدمات", "All services")}
              {arrow}
            </Link>
          </div>
        </Container>
      </section>

      <WhyUs />
      <Process />

      <section className="py-20 sm:py-28">
        <Container>
          <SectionHeading
            eyebrow={tr("أعمالنا", "Our work")}
            title={tr("أعمالنا السابقة", "Previous work")}
            subtitle={tr("نماذج من مشروعات صممناها وطورناها.", "A selection of projects we designed and built.")}
          />
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {portfolio.slice(0, 6).map((item, i) => (
              <PortfolioCard key={item.id} item={item} index={i} />
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link to="/portfolio" className={btn("outline", "md")}>
              {tr("كل الأعمال", "All projects")}
              {arrow}
            </Link>
          </div>
        </Container>
      </section>

      <section id="reviews" className="scroll-mt-24 border-y border-border bg-card/40 py-20 sm:py-28">
        <Container>
          <SectionHeading
            eyebrow={tr("آراء العملاء", "Testimonials")}
            title={tr("ماذا يقول عملاؤنا", "What our clients say")}
            subtitle={tr("تقييمات حقيقية من عملاء عملنا معهم.", "Real reviews from clients we have worked with.")}
          />
          <div className="mt-14">
            {reviews.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {reviews.slice(0, 6).map((r) => (
                  <ReviewCard key={r.id} review={r} />
                ))}
              </div>
            ) : (
              <EmptyState
                title={tr("التقييمات قادمة قريبًا", "Reviews are coming soon")}
                body={tr(
                  "نعرض هنا آراء عملائنا بعد اعتمادها. كن من أوائل من يشاركون تجربتهم معنا.",
                  "Client reviews appear here once approved. Be among the first to share your experience.",
                )}
              />
            )}
          </div>
        </Container>
      </section>

      <CallToAction />
    </>
  );
}
