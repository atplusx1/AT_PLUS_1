import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { ServiceCard } from "@/components/cards";
import { Icon } from "@/components/icon";
import { CallToAction, RouteError, RouteNotFound } from "@/components/sections";
import { btn, Container } from "@/components/ui-kit";
import { categoryLabel, servicesQuery } from "@/lib/content";
import { usePrefs } from "@/lib/preferences";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/services/$slug")({
  loader: async ({ context, params }) => {
    const services = await context.queryClient.ensureQueryData(servicesQuery);
    const service = services.find((s) => s.slug === params.slug);
    if (!service) throw notFound();
    return { title: service.title.ar || service.title.en, summary: service.summary.ar || service.summary.en };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? seo(loaderData.title, loaderData.summary)
      : [...seo("الخدمة غير موجودة", "هذه الخدمة غير متاحة."), { name: "robots", content: "noindex" }],
  }),
  component: ServiceDetail,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function ServiceDetail() {
  const { tr, pick } = usePrefs();
  const { slug } = Route.useParams();
  const { data: services } = useSuspenseQuery(servicesQuery);
  const service = services.find((s) => s.slug === slug);
  if (!service) return <RouteNotFound />;
  const others = services.filter((s) => s.slug !== slug).slice(0, 3);
  const title = pick(service.title);

  return (
    <>
      <section className="relative overflow-hidden pt-32 pb-16 sm:pt-40">
        <div className="bg-grid absolute inset-0" aria-hidden="true" />
        <Container className="relative">
          <Link to="/services" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary">
            <ArrowRight className="size-4 ltr:rotate-180" aria-hidden="true" />
            {tr("كل الخدمات", "All services")}
          </Link>
          <div className="mt-8 grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-start">
            <div>
              <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-cta-gradient text-on-brand">
                <Icon name={service.icon} className="size-7" />
              </span>
              {service.category ? (
                <p className="mt-5 text-sm font-semibold text-primary">{pick(categoryLabel(service.category))}</p>
              ) : null}
              <h1 className="mt-2 text-4xl leading-tight font-extrabold tracking-tight text-foreground sm:text-5xl">{title}</h1>
              <p className="mt-5 text-lg leading-loose text-muted-foreground">{pick(service.summary)}</p>
              <p className="mt-4 leading-loose text-muted-foreground">{pick(service.description)}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/contact" search={{ subject: title }} className={btn("primary", "lg")}>
                  {tr("اطلب هذه الخدمة", "Request this service")}
                </Link>
                <Link to="/pricing" className={btn("outline", "lg")}>
                  {tr("الباقات والأسعار", "Pricing")}
                </Link>
              </div>
            </div>
            {service.features.length > 0 ? (
              <aside className="glass gradient-border rounded-3xl p-7">
                <h2 className="text-lg font-bold text-foreground">{tr("ماذا تتضمن الخدمة", "What is included")}</h2>
                <ul className="mt-5 grid gap-4">
                  {service.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm leading-relaxed text-foreground">
                      <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                      {pick(f)}
                    </li>
                  ))}
                </ul>
              </aside>
            ) : null}
          </div>
        </Container>
      </section>

      {others.length > 0 ? (
        <section className="border-t border-border py-16">
          <Container>
            <h2 className="text-2xl font-extrabold text-foreground">{tr("خدمات أخرى قد تهمك", "Other services you may like")}</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((s) => (
                <ServiceCard key={s.id} service={s} />
              ))}
            </div>
          </Container>
        </section>
      ) : null}
      <CallToAction />
    </>
  );
}
