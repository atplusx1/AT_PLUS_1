import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Clock, Loader2, Mail, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { btn, Container, Field, Notice, PageHeader, TextAreaField } from "@/components/ui-kit";
import { NOT_CONFIGURED } from "@/lib/auth";
import { CONTACT_EMAIL } from "@/lib/config";
import { contactSchema, sendContactMessage, type ContactInput } from "@/lib/contact";
import { usePrefs, type L } from "@/lib/preferences";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  validateSearch: (search: Record<string, unknown>): { subject?: string } => {
    const subject = search["subject"];
    return typeof subject === "string" && subject ? { subject: subject.slice(0, 150) } : {};
  },
  head: () => ({
    meta: seo("تواصل معنا", "أرسل طلبك أو استفسارك إلى فريق AT_PLUS_1 وسنعود إليك بخطة واضحة وعرض سعر."),
  }),
  component: Contact,
});

const FIELD_ERRORS: Record<string, L> = {
  name: { ar: "اكتب اسمك (حرفان على الأقل).", en: "Enter your name (at least 2 characters)." },
  email: { ar: "اكتب بريدًا إلكترونيًا صحيحًا.", en: "Enter a valid email address." },
  phone: { ar: "رقم الهاتف يقبل الأرقام والرموز + - ( ) فقط.", en: "Phone accepts digits and + - ( ) only." },
  subject: { ar: "اكتب موضوع الرسالة (3 أحرف على الأقل).", en: "Enter a subject (at least 3 characters)." },
  message: { ar: "اكتب رسالتك (10 أحرف على الأقل).", en: "Enter your message (at least 10 characters)." },
  long: { ar: "النص أطول من المسموح.", en: "This text is too long." },
};

type Errors = Partial<Record<keyof ContactInput, string>>;

function Contact() {
  const { tr, pick } = usePrefs();
  const { subject } = Route.useSearch();
  const [form, setForm] = useState<ContactInput>({ name: "", email: "", phone: "", subject: subject ?? "", message: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<L | null>(null);

  const mutation = useMutation({
    mutationFn: sendContactMessage,
    onSuccess: (result) => {
      if (result.ok) return;
      setFailure(
        result.reason === "not_configured"
          ? NOT_CONFIGURED
          : { ar: "تعذر إرسال رسالتك. حاول مرة أخرى.", en: "We couldn't send your message. Please try again." },
      );
    },
    onError: () => setFailure({ ar: "تعذر إرسال رسالتك. تحقق من اتصالك وحاول مرة أخرى.", en: "We couldn't send your message. Check your connection and try again." }),
  });

  const sent = mutation.data?.ok === true;

  const set = (key: keyof ContactInput) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => {
      const { [key]: _drop, ...rest } = prev;
      return rest;
    });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFailure(null);
    const parsed = contactSchema.safeParse(form);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ContactInput | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    mutation.mutate(parsed.data);
  };

  const err = (key: keyof ContactInput) => {
    const code = errors[key];
    if (!code) return undefined;
    const msg = FIELD_ERRORS[code];
    return msg ? pick(msg) : undefined;
  };

  return (
    <>
      <PageHeader
        eyebrow={tr("تواصل معنا", "Contact")}
        title={tr("لنبدأ مشروعك", "Let's start your project")}
        subtitle={tr(
          "اكتب لنا فكرتك أو استفسارك وسنعود إليك في أقرب وقت.",
          "Tell us your idea or question and we will get back to you soon.",
        )}
      />
      <section className="py-16 sm:py-20">
        <Container className="grid gap-8 lg:grid-cols-[1fr_1.6fr]">
          <aside className="grid content-start gap-5">
            <div className="glass rounded-3xl p-6">
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Mail className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-bold text-foreground">{tr("البريد الرسمي", "Official email")}</h2>
              <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="mt-1 inline-block text-sm text-primary hover:underline">
                {CONTACT_EMAIL}
              </a>
            </div>
            <div className="glass rounded-3xl p-6">
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Clock className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-bold text-foreground">{tr("ماذا يحدث بعد الإرسال؟", "What happens next?")}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {tr(
                  "نراجع رسالتك، ثم نتواصل معك لتوضيح التفاصيل وإرسال عرض السعر.",
                  "We review your message, then contact you to clarify details and send a quote.",
                )}
              </p>
            </div>
          </aside>

          <div className="glass gradient-border rounded-3xl p-6 sm:p-9">
            {sent ? (
              <div className="py-10 text-center" role="status">
                <CheckCircle2 className="mx-auto size-14 text-success" aria-hidden="true" />
                <h2 className="mt-5 text-2xl font-extrabold text-foreground">{tr("تم استلام رسالتك", "Your message was received")}</h2>
                <p className="mt-3 text-muted-foreground">
                  {tr("شكرًا لتواصلك معنا. سنرد عليك قريبًا.", "Thank you for reaching out. We will reply soon.")}
                </p>
                <button
                  type="button"
                  className={btn("outline", "md", "mt-7")}
                  onClick={() => {
                    mutation.reset();
                    setForm({ name: "", email: "", phone: "", subject: "", message: "" });
                  }}
                >
                  {tr("إرسال رسالة أخرى", "Send another message")}
                </button>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate className="grid gap-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field id="name" label={tr("الاسم", "Name")} value={form.name} onChange={set("name")} error={err("name")} autoComplete="name" maxLength={100} />
                  <Field id="email" type="email" dir="ltr" label={tr("البريد الإلكتروني", "Email")} value={form.email} onChange={set("email")} error={err("email")} autoComplete="email" maxLength={255} />
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field id="phone" type="tel" dir="ltr" label={tr("رقم الهاتف (اختياري)", "Phone (optional)")} value={form.phone} onChange={set("phone")} error={err("phone")} autoComplete="tel" maxLength={30} />
                  <Field id="subject" label={tr("الموضوع", "Subject")} value={form.subject} onChange={set("subject")} error={err("subject")} maxLength={150} />
                </div>
                <TextAreaField id="message" label={tr("رسالتك", "Your message")} value={form.message} onChange={set("message")} error={err("message")} maxLength={3000} />
                {failure ? <Notice tone="error">{pick(failure)}</Notice> : null}
                <button type="submit" disabled={mutation.isPending} className={btn("primary", "lg", "justify-self-start")}>
                  {mutation.isPending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Send className="size-5 rtl:-scale-x-100" aria-hidden="true" />}
                  {mutation.isPending ? tr("جارٍ الإرسال…", "Sending…") : tr("إرسال الرسالة", "Send message")}
                </button>
              </form>
            )}
          </div>
        </Container>
      </section>
    </>
  );
}
