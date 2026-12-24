import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { isAdminAccount } from "@/lib/admin-data";
import { AuthShell } from "@/components/auth-shell";
import { btn, Field, Notice } from "@/components/ui-kit";
import { pendingClaimToken } from "@/lib/creators";
import { authErrorMessage, NOT_CONFIGURED, useSession } from "@/lib/auth";
import { usePrefs, type L } from "@/lib/preferences";
import { seo } from "@/lib/seo";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: seo("تسجيل الدخول", "سجّل الدخول إلى حسابك في AT_PLUS_1.") }),
  component: Login,
});

function Login() {
  const { tr, pick } = usePrefs();
  const { session, error: sessionLoadError } = useSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<L | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [resent, setResent] = useState(false);
  const [pendingAccountUserId, setPendingAccountUserId] = useState<string | null>(null);

  useEffect(() => {
    if (pendingAccountUserId && session?.user.id === pendingAccountUserId) {
      // Only chooses the landing page; the database decides what an account may read.
      // A creator who came from an invite link goes back to finish linking the dashboard.
      if (pendingClaimToken()) {
        void navigate({ to: "/creator/claim" });
        return;
      }
      isAdminAccount(pendingAccountUserId)
        .catch(() => false)
        .then((admin) => void navigate({ to: admin ? "/admin" : "/account" }));
    }
  }, [navigate, pendingAccountUserId, session]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setUnconfirmed(false);
    setResent(false);
    if (!email.trim() || !password) {
      setError({
        ar: "اكتب البريد الإلكتروني وكلمة المرور.",
        en: "Enter your email and password.",
      });
      return;
    }
    if (!supabase) {
      setError(NOT_CONFIGURED);
      return;
    }
    setBusy(true);
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (authError) {
      setError(authErrorMessage(authError.message));
      setUnconfirmed(authError.message.toLowerCase().includes("email not confirmed"));
      return;
    }
    if (!data.session) {
      setError({
        ar: "لم ينشئ Supabase جلسة تسجيل دخول. حاول مرة أخرى.",
        en: "Supabase did not create a sign-in session. Please try again.",
      });
      return;
    }

    const { data: stored, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !stored.session) {
      console.error("[login] signed-in session could not be restored", sessionError);
      setError({
        ar: "تم التحقق من الحساب لكن تعذّر استعادة الجلسة. تحقق من إعدادات تخزين الجلسة في المتصفح وحاول مرة أخرى.",
        en: "The account was verified, but the session could not be restored. Check browser session storage and try again.",
      });
      return;
    }
    setPendingAccountUserId(stored.session.user.id);
  };

  // A visitor whose confirmation email was lost or expired can ask for a new one here.
  const resend = async () => {
    if (!supabase) return;
    setBusy(true);
    const { error: authError } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (authError) {
      setError(authErrorMessage(authError.message));
      return;
    }
    setError(null);
    setUnconfirmed(false);
    setResent(true);
  };

  return (
    <AuthShell
      title={tr("تسجيل الدخول", "Sign in")}
      subtitle={tr("مرحبًا بعودتك. ادخل إلى حسابك للمتابعة.", "Welcome back. Sign in to continue.")}
      footer={
        <>
          {tr("ليس لديك حساب؟ ", "Don't have an account? ")}
          <Link to="/signup" className="font-semibold text-primary hover:underline">
            {tr("إنشاء حساب جديد", "Create one")}
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <Field
          id="email"
          type="email"
          dir="ltr"
          label={tr("البريد الإلكتروني", "Email")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
        <div>
          <Field
            id="password"
            type="password"
            dir="ltr"
            label={tr("كلمة المرور", "Password")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          <Link
            to="/forgot-password"
            className="mt-2 inline-block text-xs font-semibold text-primary hover:underline"
          >
            {tr("نسيت كلمة المرور؟", "Forgot your password?")}
          </Link>
        </div>
        {error ? (
          <Notice tone="error">{pick(error)}</Notice>
        ) : sessionLoadError ? (
          <Notice tone="error">
            {tr("تعذّر استعادة جلسة تسجيل الدخول: ", "Could not restore the sign-in session: ")}
            {sessionLoadError}
          </Notice>
        ) : null}
        {unconfirmed ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void resend()}
            className={btn("outline", "md", "w-full")}
          >
            {tr("إعادة إرسال رسالة التأكيد", "Resend confirmation email")}
          </button>
        ) : null}
        {resent ? (
          <Notice tone="success">
            {tr(
              "أرسلنا رسالة تأكيد جديدة إلى بريدك. افتحها واضغط على الرابط.",
              "We sent a new confirmation email. Open it and click the link.",
            )}
          </Notice>
        ) : null}
        <button type="submit" disabled={busy || pendingAccountUserId !== null} className={btn("primary", "md", "w-full")}>
          {busy || pendingAccountUserId !== null ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          {tr("تسجيل الدخول", "Sign in")}
        </button>
      </form>
    </AuthShell>
  );
}
