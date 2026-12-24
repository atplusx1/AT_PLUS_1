import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Info } from "lucide-react";
import { PackageCard } from "@/components/cards";
import { AddonsList, CompareTable, OfferBanner, usePricing } from "@/components/pricing-offers";
import { RouteError, RouteNotFound } from "@/components/sections";
import { btn, Container, PageHeader } from "@/components/ui-kit";
import { packagesQuery } from "@/lib/content";
import { usePrefs } from "@/lib/preferences";
import { addonsQuery, pricingQuery } from "@/lib/pricing";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/pricing")({
  loader: async ({ context }) => {
    // Offers and add-ons are extras: the packages still show when either cannot be read.
    const extra = (work: Promise<unknown>) => work.catch((cause: unknown) => console.error("[pricing] extra data unavailable", cause));
    await Promise.all([
      context.queryClient.ensureQueryData(packagesQuery),
      extra(context.queryClient.ensureQueryData(pricingQuery)),
      extra(context.queryClient.ensureQueryData(addonsQuery)),
    ]);
  },
  head: () => ({
    meta: seo("الباقات والأسعار", "باقات تصميم المواقع من AT_PLUS_1: Starter و Business و Professional و E-Commerce و Elite، مع العروض الحالية والخدمات الإضافية ومقارنة بين الباقات."),
  }),
  component: Pricing,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Pricing() {
  const { tr } = usePrefs();
  const { data: packages } = useSuspenseQuery(packagesQuery);
  const { pricing, priceOf, ended, onOfferEnd } = usePricing();
  const now = Date.now() + pricing.skew;
  const banners = pricing.offers.filter((o) => o.showBanner && !(o.endsAt && Date.parse(o.endsAt) <= now));
  return (
    <>
      <PageHeader
        eyebrow={tr("الباقات والأسعار", "Pricing")}
        title={tr("باقة تناسب كل مرحلة من عملك", "A plan for every stage of your business")}
        subtitle={tr(
          "اختر الباقة الأقرب لاحتياجك، أو اطلب عرض سعر لمشروع مخصص.",
          "Choose the plan closest to your need, or request a quote for a custom project.",
        )}
      />
      <section className="py-16 sm:py-24">
        <Container>
          {banners.length ? (
            <div className="mb-12 grid gap-4">
              {banners.map((offer) => (
                <OfferBanner key={offer.id} offer={offer} packages={packages} skew={pricing.skew} onEnd={onOfferEnd} />
              ))}
            </div>
          ) : null}
          {ended ? (
            <p role="status" className="glass mb-8 rounded-2xl p-4 text-center text-sm font-medium text-foreground">
              {tr("انتهى العرض، والأسعار المعروضة الآن هي الأسعار الحالية.", "The offer has ended. The prices shown now are the current prices.")}
            </p>
          ) : null}
          <div className="grid gap-6 pt-3 sm:grid-cols-2 xl:grid-cols-3">
            {packages.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} live={priceOf(pkg)} skew={pricing.skew} onOfferEnd={onOfferEnd} />
            ))}
          </div>

          {packages.length > 1 ? (
            <div className="mt-16">
              <h2 className="mb-6 text-2xl font-extrabold text-foreground">{tr("مقارنة بين الباقات", "Compare the packages")}</h2>
              <CompareTable packages={packages} priceOf={priceOf} />
            </div>
          ) : null}

          <div className="mt-16">
            <AddonsList />
          </div>

          <div className="glass mt-12 flex flex-col gap-5 rounded-3xl p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Info className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  {tr("المشروعات المخصصة تُسعَّر بعد المراجعة", "Custom projects are priced after review")}
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  {tr(
                    "الأسعار المعروضة للباقات كما هي موضحة. الدومين والاستضافة وتجديدهما خارج السعر ما لم تذكر الباقة غير ذلك. أما المشروعات المخصصة فتُحدد تكلفتها ومدتها بعد مراجعة متطلباتك وإرسال عرض سعر واضح لتوافق عليه قبل بدء العمل.",
                    "Package prices are as shown. The domain, hosting and their renewal are outside the price unless a package says otherwise. For custom projects, cost and timeline are set after we review your requirements and send a clear quote for your approval before any work starts.",
                  )}
                </p>
              </div>
            </div>
            <Link to="/contact" search={{ subject: tr("مشروع مخصص", "Custom project") }} className={btn("primary", "md", "shrink-0")}>
              {tr("اطلب عرض سعر", "Request a quote")}
            </Link>
          </div>

          <p className="mt-8 text-center text-sm text-muted-foreground">
            {tr("لديك سؤال عن الباقات؟ ", "Have a question about the plans? ")}
            <Link to="/faq" className="font-semibold text-primary hover:underline">
              {tr("اقرأ الأسئلة الشائعة", "Read the FAQ")}
            </Link>
          </p>
        </Container>
      </section>
    </>
  );
}
