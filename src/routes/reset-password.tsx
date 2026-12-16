import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth-shell";
import { btn, Field, Notice } from "@/components/ui-kit";
import { authErrorMessage, useSession } from "@/lib/auth";
import { usePrefs, type L } from "@/lib/preferences";
import { seo } from "@/lib/seo";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [...seo("تعيين كلمة مرور جديدة", "عيّن كلمة مرور جديدة لحسابك في AT_PLUS_1."), { name: "robots", content: "noindex" }],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const { tr, pick } = usePrefs();
  // The recovery link signs the visitor in; without that session the link is invalid or expired.
  const { session, loading } = useSession();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<L | null>(null);
  const [done, setDone] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8)
      return setError({ ar: "كلمة المرور يجب ألا تقل عن 8 أحرف.", en: "The password must be at least 8 characters." });
    if (password !== confirm) return setError({ ar: "كلمتا المرور غير متطابقتين.", en: "The passwords do not match." });
    if (!supabase) return;
    setBusy(true);
    const { error: authError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (authError) return setError(authErrorMessage(authError.message));
    setDone(true);
  };

  if (done) {
    return (
      <AuthShell title={tr("تم تغيير كلمة المرور", "Password updated")} subtitle={tr("يمكنك الآن استخدام كلمة المرور الجديدة.", "You can now use your new password.")}>
        <div className="text-center" role="status">
          <CheckCircle2 className="mx-auto size-14 text-success" aria-hidden="true" />
          <Link to="/" className={btn("primary", "md", "mt-6 w-full")}>
            {tr("الذهاب إلى الرئيسية", "Go to home")}
          </Link>
        </div>
      </AuthShell>
    );
  }

  if (loading) {
    return (
      <AuthShell title={tr("تعيين كلمة مرور جديدة", "Set a new password")} subtitle={tr("جارٍ التحقق من الرابط…", "Checking your link…")}>
        <Loader2 className="mx-auto size-8 animate-spin text-primary" aria-hidden="true" />
      </AuthShell>
    );
  }

  if (!session) {
    return (
      <AuthShell
        title={tr("الرابط غير صالح", "This link is not valid")}
        subtitle={tr("رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا.", "The reset link is invalid or has expired. Request a new one.")}
      >
        <Link to="/forgot-password" className={btn("primary", "md", "w-full")}>
          {tr("طلب رابط جديد", "Request a new link")}
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={tr("تعيين كلمة مرور جديدة", "Set a new password")} subtitle={tr("اختر كلمة مرور قوية لا تقل عن 8 أحرف.", "Choose a strong password of at least 8 characters.")}>
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <Field id="password" type="password" dir="ltr" label={tr("كلمة المرور الجديدة", "New password")} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        <Field id="confirm" type="password" dir="ltr" label={tr("تأكيد كلمة المرور", "Confirm password")} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        {error ? <Notice tone="error">{pick(error)}</Notice> : null}
        <button type="submit" disabled={busy} className={btn("primary", "md", "w-full")}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          {tr("حفظ كلمة المرور", "Save password")}
        </button>
      </form>
    </AuthShell>
  );
}
