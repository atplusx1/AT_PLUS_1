import { BadgeCheck, LayoutGrid, Star, Users } from "lucide-react";
import type { SiteStats } from "@/lib/content";
import { usePrefs } from "@/lib/preferences";
import { btn, Container, SectionHeading } from "./ui-kit";

export function SiteStatsSection({ stats }: { stats: SiteStats }) {
  const { tr, lang } = usePrefs();
  const format = (n: number) => new Intl.NumberFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US").format(n);
  const items = [
    { key: "registrations", Icon: Users, value: stats.registrations, label: tr("عميل مسجّل", "Registered clients") },
    { key: "delivered", Icon: BadgeCheck, value: stats.delivered, label: tr("موقع تم تسليمه", "Sites delivered") },
    { key: "portfolio", Icon: LayoutGrid, value: stats.portfolio, label: tr("موقع في معرض الأعمال", "Sites in our portfolio") },
    { key: "reviews", Icon: Star, value: stats.reviews, label: tr("تقييم من عملائنا", "Client reviews") },
  ];

  return (
    <section className="border-y border-border bg-card/40 py-16 sm:py-20">
      <Container>
        <SectionHeading
          eyebrow={tr("أرقامنا", "Our numbers")}
          title={tr("AT_PLUS_1 بالأرقام", "AT_PLUS_1 in numbers")}
          subtitle={tr("أرقام حقيقية تتحدّث تلقائيًا من نظامنا.", "Real figures, updated automatically from our system.")}
        />
        <dl className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map(({ key, Icon, value, label }) => (
            <div key={key} className="glass gradient-border rounded-3xl p-5 text-center sm:p-7">
              <Icon className="mx-auto size-7 text-primary" aria-hidden="true" />
              <dd className="mt-4 text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">{format(value)}</dd>
              <dt className="mt-2 text-sm text-muted-foreground">{label}</dt>
            </div>
          ))}
        </dl>
        <div className="mt-10 text-center">
          <a href="#reviews" className={btn("outline", "md")}>
            <Star className="size-4" aria-hidden="true" />
            {tr("عرض التقييمات", "Show reviews")}
          </a>
        </div>
      </Container>
    </section>
  );
}
