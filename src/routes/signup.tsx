import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth-shell";
import { btn, Field, Notice } from "@/components/ui-kit";
import { authErrorMessage, NOT_CONFIGURED } from "@/lib/auth";
import { usePrefs, type L } from "@/lib/preferences";
import { seo } from "@/lib/seo";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: seo("إنشاء حساب جديد", "أنشئ حسابك في AT_PLUS_1 وابدأ مشروعك الرقمي.") }),
  component: Signup,
});

function Signup() {
  const { tr, pick } = usePrefs();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<L | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setAlreadyRegistered(false);
    const cleanEmail = email.trim();
    if (name.trim().length < 2) return setError({ ar: "اكتب اسمك الكامل.", en: "Enter your full name." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))
      return setError({ ar: "اكتب بريدًا إلكترونيًا صحيحًا.", en: "Enter a valid email address." });
    if (password.length < 8)
      return setError({ ar: "كلمة المرور يجب ألا تقل عن 8 أحرف.", en: "The password must be at least 8 characters." });
    if (password !== confirm) return setError({ ar: "كلمتا المرور غير متطابقتين.", en: "The passwords do not match." });
    if (!supabase) return setError(NOT_CONFIGURED);

    setBusy(true);
    const { data, error: authError } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { emailRedirectTo: window.location.origin, data: { full_name: name.trim() } },
    });
    setBusy(false);
    if (authError) return setError(authErrorMessage(authError.message));
    // An address that already has an active account comes back with no identities and gets no email.
    if (data.user && (data.user.identities ?? []).length === 0) return setAlreadyRegistered(true);
    setSentTo(cleanEmail);
  };

  if (sentTo) {
    return (
      <AuthShell
        title={tr("تحقق من بريدك الإلكتروني", "Check your email")}
        subtitle={tr("خطوة واحدة أخيرة لتفعيل حسابك.", "One last step to activate your account.")}
        footer={
          <Link to="/login" className="font-semibold text-primary hover:underline">
            {tr("الذهاب إلى تسجيل الدخول", "Go to sign in")}
          </Link>
        }
      >
        <div className="text-center" role="status">
          <MailCheck className="mx-auto size-14 text-success" aria-hidden="true" />
          <p className="mt-4 text-sm leading-loose text-muted-foreground">
            {tr("أرسلنا رابط تأكيد إلى", "We sent a confirmation link to")}{" "}
            <strong className="text-foreground" dir="ltr">
              {sentTo}
            </strong>
            {tr(". افتح الرسالة واضغط على الرابط لتفعيل حسابك ثم سجّل الدخول.", ". Open the email and click the link to activate your account, then sign in.")}
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={tr("إنشاء حساب جديد", "Create your account")}
      subtitle={tr("أنشئ حسابك لتتابع طلباتك ومشروعاتك.", "Create an account to follow your requests and projects.")}
      footer={
        <>
          {tr("لديك حساب بالفعل؟ ", "Already have an account? ")}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            {tr("تسجيل الدخول", "Sign in")}
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <Field id="name" label={tr("الاسم الكامل", "Full name")} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={100} />
        <Field id="email" type="email" dir="ltr" label={tr("البريد الإلكتروني", "Email")} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={255} />
        <Field id="password" type="password" dir="ltr" label={tr("كلمة المرور", "Password")} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        <Field id="confirm" type="password" dir="ltr" label={tr("تأكيد كلمة المرور", "Confirm password")} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        {error ? <Notice tone="error">{pick(error)}</Notice> : null}
        {alreadyRegistered ? (
          <Notice tone="error">
            {tr(
              "هذا البريد الإلكتروني له حساب مفعّل بالفعل، لذلك لن تصلك رسالة تأكيد جديدة.",
              "This email already has an active account, so no new confirmation email will be sent.",
            )}{" "}
            <Link to="/login" className="font-semibold underline">
              {tr("تسجيل الدخول", "Sign in")}
            </Link>
          </Notice>
        ) : null}
        <button type="submit" disabled={busy} className={btn("primary", "md", "w-full")}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          {tr("إنشاء الحساب", "Create account")}
        </button>
        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          {tr("بإنشائك للحساب فأنت توافق على ", "By creating an account you agree to the ")}
          <Link to="/legal/$slug" params={{ slug: "terms" }} className="text-primary hover:underline">
            {tr("الشروط والأحكام", "Terms & Conditions")}
          </Link>
          {tr(" و", " and ")}
          <Link to="/legal/$slug" params={{ slug: "privacy" }} className="text-primary hover:underline">
            {tr("سياسة الخصوصية", "Privacy Policy")}
          </Link>
          .
        </p>
      </form>
    </AuthShell>
  );
}
