import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { RouteError, RouteNotFound } from "@/components/sections";
import { btn, Container, PageHeader } from "@/components/ui-kit";
import { faqsQuery } from "@/lib/content";
import { usePrefs } from "@/lib/preferences";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/faq")({
  loader: ({ context }) => context.queryClient.ensureQueryData(faqsQuery),
  head: () => ({
    meta: seo("الأسئلة الشائعة", "إجابات عن أكثر الأسئلة شيوعًا حول خدمات AT_PLUS_1 والأسعار والمدة والتعديلات والتسليم."),
  }),
  component: FaqPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function FaqPage() {
  const { tr, pick } = usePrefs();
  const { data: faqs } = useSuspenseQuery(faqsQuery);
  return (
    <>
      <PageHeader
        eyebrow={tr("الأسئلة الشائعة", "FAQ")}
        title={tr("كل ما تريد معرفته", "Everything you want to know")}
        subtitle={tr("إجابات واضحة عن أكثر الأسئلة التي تصلنا.", "Clear answers to the questions we hear most.")}
      />
      <section className="py-16 sm:py-20">
        <Container className="max-w-3xl">
          <div className="grid gap-4">
            {faqs.map((faq) => (
              <details key={faq.id} className="glass group rounded-2xl px-6 open:border-primary/50">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-bold text-foreground [&::-webkit-details-marker]:hidden">
                  <span>{pick(faq.question)}</span>
                  <ChevronDown className="size-5 shrink-0 text-primary transition-transform duration-300 group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="pb-6 text-sm leading-loose text-muted-foreground">{pick(faq.answer)}</p>
              </details>
            ))}
          </div>
          <div className="glass mt-12 rounded-3xl p-8 text-center">
            <h2 className="text-xl font-bold text-foreground">{tr("لم تجد إجابة سؤالك؟", "Didn't find your answer?")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{tr("راسلنا وسنرد عليك في أقرب وقت.", "Message us and we will reply as soon as we can.")}</p>
            <Link to="/contact" className={btn("primary", "md", "mt-6")}>
              {tr("تواصل معنا", "Contact us")}
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}
