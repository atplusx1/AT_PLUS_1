import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Info } from "lucide-react";
import { PackageCard } from "@/components/cards";
import { RouteError, RouteNotFound } from "@/components/sections";
import { btn, Container, PageHeader } from "@/components/ui-kit";
import { packagesQuery } from "@/lib/content";
import { usePrefs } from "@/lib/preferences";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/pricing")({
  loader: ({ context }) => context.queryClient.ensureQueryData(packagesQuery),
  head: () => ({
    meta: seo("الباقات والأسعار", "باقات AT_PLUS_1: Starter و Professional و Business و Custom. المشروعات المخصصة تُسعَّر بعد المراجعة وعرض السعر."),
  }),
  component: Pricing,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Pricing() {
  const { tr } = usePrefs();
  const { data: packages } = useSuspenseQuery(packagesQuery);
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
          <div className="grid gap-6 pt-3 sm:grid-cols-2 xl:grid-cols-4">
            {packages.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))}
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
                    "الأسعار المعروضة هي أسعار بداية للباقات الجاهزة. أما المشروعات المخصصة فتُحدد تكلفتها ومدتها بعد مراجعة متطلباتك وإرسال عرض سعر واضح لتوافق عليه قبل بدء العمل.",
                    "The prices shown are starting prices for the ready-made plans. For custom projects, cost and timeline are set after we review your requirements and send a clear quote for your approval before any work starts.",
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
