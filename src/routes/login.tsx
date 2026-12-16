import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth-shell";
import { btn, Field, Notice } from "@/components/ui-kit";
import { authErrorMessage, NOT_CONFIGURED } from "@/lib/auth";
import { usePrefs, type L } from "@/lib/preferences";
import { seo } from "@/lib/seo";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: seo("تسجيل الدخول", "سجّل الدخول إلى حسابك في AT_PLUS_1.") }),
  component: Login,
});

function Login() {
  const { tr, pick } = usePrefs();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<L | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError({ ar: "اكتب البريد الإلكتروني وكلمة المرور.", en: "Enter your email and password." });
      return;
    }
    if (!supabase) {
      setError(NOT_CONFIGURED);
      return;
    }
    setBusy(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (authError) {
      setError(authErrorMessage(authError.message));
      return;
    }
    void navigate({ to: "/" });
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
        <Field id="email" type="email" dir="ltr" label={tr("البريد الإلكتروني", "Email")} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <div>
          <Field id="password" type="password" dir="ltr" label={tr("كلمة المرور", "Password")} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          <Link to="/forgot-password" className="mt-2 inline-block text-xs font-semibold text-primary hover:underline">
            {tr("نسيت كلمة المرور؟", "Forgot your password?")}
          </Link>
        </div>
        {error ? <Notice tone="error">{pick(error)}</Notice> : null}
        <button type="submit" disabled={busy} className={btn("primary", "md", "w-full")}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          {tr("تسجيل الدخول", "Sign in")}
        </button>
      </form>
    </AuthShell>
  );
}
