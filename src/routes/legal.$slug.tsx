import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/sections";
import { Container, PageHeader } from "@/components/ui-kit";
import { CONTACT_EMAIL } from "@/lib/config";
import { findLegalDoc, LEGAL_DOCS, LEGAL_UPDATED } from "@/lib/legal";
import { usePrefs } from "@/lib/preferences";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/legal/$slug")({
  loader: ({ params }) => {
    const doc = findLegalDoc(params.slug);
    if (!doc) throw notFound();
    return { title: doc.title.ar, intro: doc.intro.ar };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? seo(loaderData.title, loaderData.intro)
      : [...seo("الصفحة غير موجودة", "هذه الصفحة غير متاحة."), { name: "robots", content: "noindex" }],
  }),
  component: LegalPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function LegalPage() {
  const { tr, pick } = usePrefs();
  const { slug } = Route.useParams();
  const doc = findLegalDoc(slug);
  if (!doc) return <RouteNotFound />;

  return (
    <>
      <PageHeader eyebrow={tr("الصفحات القانونية", "Legal")} title={pick(doc.title)} subtitle={pick(doc.intro)} />
      <section className="py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[16rem_1fr]">
          <nav aria-label={tr("الصفحات القانونية", "Legal pages")} className="lg:sticky lg:top-28 lg:self-start">
            <ul className="flex gap-2 overflow-x-auto pb-2 lg:grid lg:overflow-visible lg:pb-0">
              {LEGAL_DOCS.map((d) => (
                <li key={d.slug} className="shrink-0">
                  <Link
                    to="/legal/$slug"
                    params={{ slug: d.slug }}
                    className="block rounded-xl border border-transparent px-4 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
                    activeProps={{ className: "border-primary/40! bg-primary/10 text-primary!" }}
                  >
                    {pick(d.title)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <article className="glass rounded-3xl p-6 sm:p-10">
            <p className="text-xs text-muted-foreground">{pick(LEGAL_UPDATED)}</p>
            <div className="mt-6 grid gap-8">
              {doc.sections.map((section, i) => (
                <section key={i}>
                  <h2 className="text-xl font-bold text-foreground">
                    <span className="text-gradient" dir="ltr">
                      {String(i + 1).padStart(2, "0")}
                    </span>{" "}
                    {pick(section.heading)}
                  </h2>
                  <p className="mt-3 leading-loose text-muted-foreground">{pick(section.body)}</p>
                </section>
              ))}
            </div>
            <p className="mt-10 border-t border-border pt-6 text-sm text-muted-foreground">
              {tr("لأي استفسار حول هذه الصفحة راسلنا على ", "For any question about this page, email us at ")}
              <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="font-semibold text-primary hover:underline">
                {CONTACT_EMAIL}
              </a>
            </p>
          </article>
        </Container>
      </section>
    </>
  );
}
