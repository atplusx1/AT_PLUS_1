import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth-shell";
import { btn, Field, Notice } from "@/components/ui-kit";
import { authErrorMessage, NOT_CONFIGURED } from "@/lib/auth";
import { usePrefs, type L } from "@/lib/preferences";
import { seo } from "@/lib/seo";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: seo("استعادة كلمة المرور", "استعد الوصول إلى حسابك في AT_PLUS_1 عبر بريدك الإلكتروني.") }),
  component: ForgotPassword,
});

function ForgotPassword() {
  const { tr, pick } = usePrefs();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<L | null>(null);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))
      return setError({ ar: "اكتب بريدًا إلكترونيًا صحيحًا.", en: "Enter a valid email address." });
    if (!supabase) return setError(NOT_CONFIGURED);
    setBusy(true);
    const { error: authError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (authError) return setError(authErrorMessage(authError.message));
    setSent(true);
  };

  const back = (
    <Link to="/login" className="font-semibold text-primary hover:underline">
      {tr("العودة إلى تسجيل الدخول", "Back to sign in")}
    </Link>
  );

  if (sent) {
    return (
      <AuthShell title={tr("تحقق من بريدك الإلكتروني", "Check your email")} subtitle={tr("الرابط يصل للحسابات المسجلة فقط.", "The link only goes to registered accounts.")} footer={back}>
        <div className="text-center" role="status">
          <MailCheck className="mx-auto size-14 text-success" aria-hidden="true" />
          <p className="mt-4 text-sm leading-loose text-muted-foreground">
            {tr(
              "إذا كان هذا البريد مسجلًا لدينا فستصلك رسالة بها رابط لتعيين كلمة مرور جديدة.",
              "If this email is registered with us, you will receive a link to set a new password.",
            )}
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={tr("استعادة كلمة المرور", "Reset your password")}
      subtitle={tr("اكتب بريدك الإلكتروني وسنرسل لك رابطًا لتعيين كلمة مرور جديدة.", "Enter your email and we will send a link to set a new password.")}
      footer={back}
    >
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <Field id="email" type="email" dir="ltr" label={tr("البريد الإلكتروني", "Email")} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        {error ? <Notice tone="error">{pick(error)}</Notice> : null}
        <button type="submit" disabled={busy} className={btn("primary", "md", "w-full")}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          {tr("إرسال رابط الاستعادة", "Send reset link")}
        </button>
      </form>
    </AuthShell>
  );
}
