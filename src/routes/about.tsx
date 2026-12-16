import { createFileRoute } from "@tanstack/react-router";
import { Eye, Target } from "lucide-react";
import { Icon } from "@/components/icon";
import { CallToAction, Process } from "@/components/sections";
import { Container, PageHeader, SectionHeading } from "@/components/ui-kit";
import { usePrefs } from "@/lib/preferences";
import { seo } from "@/lib/seo";
import { WHY_US } from "@/lib/site";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: seo("من نحن", "تعرّف على AT_PLUS_1: رؤيتنا ورسالتنا وطريقتنا في تحويل الأفكار إلى تجارب رقمية متكاملة."),
  }),
  component: About,
});

function About() {
  const { tr, pick } = usePrefs();
  return (
    <>
      <PageHeader
        eyebrow={tr("من نحن", "About us")}
        title={tr("نفكر بعمق. نبني بذكاء.", "Think Deep. Create Smart.")}
        subtitle={tr(
          "AT_PLUS_1 منصة رقمية تساعد الأفراد والشركات على تحويل أفكارهم إلى مواقع ومنتجات رقمية متكاملة، بجودة عالية وتجربة تعاون واضحة.",
          "AT_PLUS_1 is a digital platform that helps people and companies turn ideas into complete websites and digital products, with high quality and a clear way of working together.",
        )}
      />

      <section className="py-20">
        <Container className="grid gap-6 lg:grid-cols-2">
          <div className="glass gradient-border rounded-3xl p-8">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-cta-gradient text-on-brand">
              <Eye className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-2xl font-extrabold text-foreground">{tr("رؤيتنا", "Our vision")}</h2>
            <p className="mt-3 leading-loose text-muted-foreground">
              {tr(
                "أن يكون لكل فكرة جيدة حضور رقمي يليق بها، وأن نكون الشريك التقني الأول لمن يريد أن يبدأ أو يكبر على الإنترنت.",
                "For every good idea to have the digital presence it deserves, and to be the first technical partner for anyone starting or growing online.",
              )}
            </p>
          </div>
          <div className="glass gradient-border rounded-3xl p-8">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-cta-gradient text-on-brand">
              <Target className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-2xl font-extrabold text-foreground">{tr("رسالتنا", "Our mission")}</h2>
            <p className="mt-3 leading-loose text-muted-foreground">
              {tr(
                "نقدّم حلولًا رقمية مدروسة: نفهم الاحتياج أولًا، ثم نصمم ونطور بأحدث التقنيات، ونبقى مع عملائنا بعد الإطلاق.",
                "We deliver considered digital solutions: we understand the need first, then design and build with modern technology, and stay with our clients after launch.",
              )}
            </p>
          </div>
        </Container>
      </section>

      <section className="pb-20">
        <Container>
          <SectionHeading
            eyebrow={tr("قيمنا", "Our values")}
            title={tr("ما الذي يميز طريقتنا", "What makes our approach different")}
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_US.map((item) => (
              <div key={item.icon} className="glass rounded-3xl p-6">
                <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Icon name={item.icon} className="size-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-foreground">{pick(item.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{pick(item.body)}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <Process />
      <CallToAction />
    </>
  );
}
