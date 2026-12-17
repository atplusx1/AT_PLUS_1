import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { CONTACT_EMAIL, TAGLINE } from "@/lib/config";
import { servicesQuery } from "@/lib/content";
import { LEGAL_DOCS } from "@/lib/legal";
import { usePrefs } from "@/lib/preferences";
import { NAV_LINKS } from "@/lib/site";
import { Logo } from "./logo";

const linkClass = "text-sm text-muted-foreground transition-colors hover:text-primary";

export function Footer() {
  const { tr, pick } = usePrefs();
  const { data, isError } = useQuery(servicesQuery);
  const services = (data ?? []).slice(0, 6);

  return (
    <footer className="relative border-t border-border bg-card/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-3 text-sm font-semibold text-gradient" dir="ltr">
            {TAGLINE}
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {tr(
              "AT_PLUS_1 منصة لتصميم وتطوير المواقع والتجارب الرقمية المتكاملة، من الفكرة حتى الإطلاق.",
              "AT_PLUS_1 designs and builds websites and complete digital experiences, from idea to launch.",
            )}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold text-foreground">{tr("روابط سريعة", "Quick links")}</h3>
          <ul className="mt-4 grid gap-2.5">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className={linkClass}>
                  {pick(link.label)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-foreground">{tr("خدماتنا", "Services")}</h3>
          <ul className="mt-4 grid gap-2.5">
            {isError ? (
              <li role="status" className="text-sm text-muted-foreground">
                {tr("تعذر تحميل الخدمات.", "Services could not be loaded.")}
              </li>
            ) : null}
            {services.map((s) => (
              <li key={s.id}>
                <Link to="/services/$slug" params={{ slug: s.slug }} className={linkClass}>
                  {pick(s.title)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-foreground">{tr("تواصل معنا", "Get in touch")}</h3>
          <p className="mt-4 text-sm text-muted-foreground">{tr("البريد الرسمي", "Official email")}</p>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            dir="ltr"
            className="mt-1.5 inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-primary"
          >
            <Mail className="size-4 text-primary" aria-hidden="true" />
            {CONTACT_EMAIL}
          </a>
          <div className="mt-5">
            <Link to="/contact" className={linkClass}>
              {tr("أرسل لنا رسالة ←", "Send us a message →")}
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-5 py-6 sm:px-8 lg:flex-row lg:justify-between">
          <p className="text-center text-xs text-muted-foreground">
            © {new Date().getFullYear()} AT_PLUS_1. {tr("جميع الحقوق محفوظة.", "All rights reserved.")}
          </p>
          <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {LEGAL_DOCS.map((doc) => (
              <li key={doc.slug}>
                <Link to="/legal/$slug" params={{ slug: doc.slug }} className="text-xs text-muted-foreground transition-colors hover:text-primary">
                  {pick(doc.title)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
