import type { ReactNode } from "react";
import { LogoMark } from "./logo";

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="relative overflow-hidden px-5 pt-32 pb-20 sm:pt-40">
      <div className="bg-grid absolute inset-0" aria-hidden="true" />
      <div className="absolute start-1/2 top-24 size-80 -translate-x-1/2 rounded-full bg-brand-violet/20 blur-3xl rtl:translate-x-1/2" aria-hidden="true" />
      <div className="glass gradient-border animate-fade-up relative mx-auto w-full max-w-md rounded-3xl p-7 sm:p-9">
        <LogoMark className="mx-auto size-12" />
        <h1 className="mt-5 text-center text-2xl font-extrabold text-foreground">{title}</h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
        <div className="mt-7">{children}</div>
        {footer ? <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div> : null}
      </div>
    </section>
  );
}
