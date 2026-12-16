import { Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, Gauge, MessageSquarePlus, ShieldCheck, Sparkles } from "lucide-react";
import { TAGLINE } from "@/lib/config";
import { usePrefs } from "@/lib/preferences";
import { PROCESS_STEPS, WHY_US } from "@/lib/site";
import { Icon } from "./icon";
import { btn, Container, SectionHeading } from "./ui-kit";

const arrow = "size-4 ltr:rotate-180";

function HeroVisual() {
  const { tr } = usePrefs();
  return (
    <div className="relative mx-auto w-full max-w-xl" dir="ltr" aria-hidden="true">
      <div className="animate-glow absolute -inset-8 rounded-full bg-brand-sky/25 blur-3xl" />
      <div className="animate-glow absolute -end-6 -bottom-10 size-56 rounded-full bg-brand-violet/30 blur-3xl" />

      <div className="glass gradient-border animate-float-slow relative rounded-3xl p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-destructive/70" />
          <span className="size-3 rounded-full bg-star/80" />
          <span className="size-3 rounded-full bg-success/80" />
          <span className="ms-3 flex-1 truncate rounded-full bg-background/60 px-3 py-1 text-xs text-muted-foreground">
            atplus1.com/your-idea
          </span>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-[1.2fr_1fr]">
          <div className="rounded-2xl bg-background/60 p-4 font-mono text-xs leading-6">
            <p>
              <span className="text-brand-violet">const</span> <span className="text-brand-sky">idea</span> ={" "}
              <span className="text-success">"yours"</span>;
            </p>
            <p>
              <span className="text-brand-violet">await</span> <span className="text-brand-cyan">think</span>(
              <span className="text-brand-sky">idea</span>, <span className="text-success">"deep"</span>);
            </p>
            <p>
              <span className="text-brand-violet">await</span> <span className="text-brand-cyan">create</span>(
              <span className="text-brand-sky">idea</span>, <span className="text-success">"smart"</span>);
            </p>
            <p className="text-muted-foreground">{"// → launched 🚀"}</p>
          </div>
          <div className="grid gap-3">
            <div className="rounded-2xl bg-background/60 p-3">
              <div className="h-2.5 w-2/3 rounded-full bg-brand-gradient" />
              <div className="mt-2 h-2 w-full rounded-full bg-muted-foreground/25" />
              <div className="mt-1.5 h-2 w-4/5 rounded-full bg-muted-foreground/25" />
            </div>
            <div className="flex items-end gap-1.5 rounded-2xl bg-background/60 p-3">
              {[40, 62, 48, 78, 66, 96].map((h, i) => (
                <span key={i} className="flex-1 rounded-t-md bg-brand-gradient" style={{ height: `${h * 0.56}px` }} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="glass animate-float absolute -start-3 -top-6 flex items-center gap-2 rounded-2xl px-3.5 py-2.5 sm:-start-8">
        <Gauge className="size-5 text-success" />
        <span className="text-xs font-bold text-foreground">{tr("أداء 100", "Performance 100")}</span>
      </div>
      <div className="glass animate-float absolute -end-2 -bottom-6 flex items-center gap-2 rounded-2xl px-3.5 py-2.5 [animation-delay:1.5s] sm:-end-6">
        <ShieldCheck className="size-5 text-brand-sky" />
        <span className="text-xs font-bold text-foreground">{tr("آمن وموثوق", "Secure & reliable")}</span>
      </div>
    </div>
  );
}

export function Hero() {
  const { tr } = usePrefs();
  return (
    <section className="relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
      <div className="bg-grid absolute inset-0" aria-hidden="true" />
      <Container className="relative grid items-center gap-16 lg:grid-cols-2">
        <div className="text-center lg:text-start">
          <span className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary" dir="ltr">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {TAGLINE}
          </span>
          <h1 className="animate-fade-up mt-6 text-4xl leading-[1.25] font-extrabold tracking-tight text-foreground sm:text-5xl sm:leading-[1.2] xl:text-6xl xl:leading-[1.2]">
            {tr("حوّل فكرتك إلى ", "Turn your idea into a ")}
            <span className="text-gradient">{tr("تجربة رقمية متكاملة.", "complete digital experience.")}</span>
          </h1>
          <p className="animate-fade-up mx-auto mt-6 max-w-xl text-base leading-loose text-muted-foreground [animation-delay:120ms] sm:text-lg lg:mx-0">
            {tr(
              "AT_PLUS_1 منصة تصمم وتطور المواقع والمتاجر والأنظمة الرقمية باحتراف. نفكر بعمق في احتياجك، ونبني بذكاء حلًا سريعًا وأنيقًا يكبر مع عملك.",
              "AT_PLUS_1 designs and builds websites, stores and digital systems with care. We think deeply about what you need and smartly build a fast, elegant solution that grows with your business.",
            )}
          </p>
          <div className="animate-fade-up mt-9 flex flex-col items-center justify-center gap-3 [animation-delay:220ms] sm:flex-row lg:justify-start">
            <Link to="/contact" className={btn("primary", "lg", "w-full sm:w-auto")}>
              {tr("اطلب موقعك الآن", "Get your website now")}
              <ArrowLeft className={arrow} aria-hidden="true" />
            </Link>
            <Link to="/services" className={btn("outline", "lg", "w-full sm:w-auto")}>
              {tr("اكتشف خدماتنا", "Explore our services")}
            </Link>
          </div>
          <ul className="animate-fade-up mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground [animation-delay:320ms] lg:justify-start">
            {[
              tr("عربي وإنجليزي", "Arabic & English"),
              tr("متجاوب مع كل الأجهزة", "Works on every device"),
              tr("دعم بعد التسليم", "Support after delivery"),
            ].map((item) => (
              <li key={item} className="inline-flex items-center gap-2">
                <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="px-4 sm:px-10 lg:px-0">
          <HeroVisual />
        </div>
      </Container>
    </section>
  );
}

export function WhyUs() {
  const { tr, pick } = usePrefs();
  return (
    <section className="py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow={tr("لماذا نحن", "Why us")}
          title={tr("لماذا AT_PLUS_1؟", "Why AT_PLUS_1?")}
          subtitle={tr(
            "لأننا نجمع بين التفكير العميق والتنفيذ الذكي في كل تفصيلة من مشروعك.",
            "Because we combine deep thinking with smart execution in every detail of your project.",
          )}
        />
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {WHY_US.map((item) => (
            <div key={item.icon} className="glass gradient-border rounded-3xl p-6 transition-transform duration-300 hover:-translate-y-1">
              <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-cta-gradient text-on-brand">
                <Icon name={item.icon} className="size-6" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-foreground">{pick(item.title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{pick(item.body)}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function Process() {
  const { tr, pick } = usePrefs();
  return (
    <section className="relative border-y border-border bg-card/40 py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow={tr("كيف نعمل", "How we work")}
          title={tr("مراحل العمل", "Our process")}
          subtitle={tr(
            "ثماني خطوات واضحة من إرسال طلبك حتى التسليم النهائي.",
            "Eight clear steps from sending your request to final delivery.",
          )}
        />
        <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS_STEPS.map((step, i) => (
            <li key={step.icon + i} className="glass relative rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Icon name={step.icon} className="size-5" />
                </span>
                <span className="text-3xl font-extrabold text-gradient" dir="ltr">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold text-foreground">{pick(step.title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{pick(step.body)}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

export function CallToAction() {
  const { tr } = usePrefs();
  return (
    <section className="py-20 sm:py-28">
      <Container>
        <div className="gradient-border relative overflow-hidden rounded-[2rem] bg-brand-navy px-6 py-14 text-center sm:px-12 sm:py-20">
          <div className="absolute -start-20 -top-24 size-72 rounded-full bg-brand-sky/30 blur-3xl" aria-hidden="true" />
          <div className="absolute -end-20 -bottom-24 size-72 rounded-full bg-brand-violet/40 blur-3xl" aria-hidden="true" />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-3xl leading-tight font-extrabold tracking-tight text-on-brand sm:text-4xl">
              {tr("جاهز لتبدأ مشروعك؟", "Ready to start your project?")}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-on-brand/75 sm:text-lg">
              {tr(
                "أخبرنا بفكرتك اليوم، وسنعود إليك بخطة واضحة وعرض سعر مناسب.",
                "Tell us your idea today and we will come back with a clear plan and a fair quote.",
              )}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/contact" className={btn("primary", "lg", "w-full sm:w-auto")}>
                <MessageSquarePlus className="size-5" aria-hidden="true" />
                {tr("اطلب موقعك الآن", "Get your website now")}
              </Link>
              <Link
                to="/pricing"
                className="inline-flex h-13 w-full items-center justify-center rounded-full border border-on-brand/30 px-8 text-base font-semibold text-on-brand transition-colors hover:bg-on-brand/10 sm:w-auto"
              >
                {tr("شاهد الباقات", "See pricing")}
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="glass mx-auto max-w-xl rounded-3xl p-10 text-center">
      <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Sparkles className="size-6" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-lg font-bold text-foreground">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}

export function RouteError() {
  const { tr } = usePrefs();
  return (
    <div className="px-5 pt-40 pb-24">
      <EmptyState
        title={tr("تعذر تحميل الصفحة", "This page didn't load")}
        body={tr("حدث خطأ غير متوقع. حدّث الصفحة وحاول مرة أخرى.", "Something went wrong. Refresh the page and try again.")}
      />
    </div>
  );
}

export function RouteNotFound() {
  const { tr } = usePrefs();
  return (
    <div className="px-5 pt-40 pb-24 text-center">
      <EmptyState
        title={tr("الصفحة غير موجودة", "Page not found")}
        body={tr("الصفحة التي تبحث عنها غير موجودة أو تم نقلها.", "The page you are looking for does not exist or has moved.")}
      />
      <Link to="/" className={btn("primary", "md", "mt-6")}>
        {tr("العودة للرئيسية", "Back to home")}
      </Link>
    </div>
  );
}
