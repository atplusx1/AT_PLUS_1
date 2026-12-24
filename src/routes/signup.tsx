import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Gift, Loader2, MailCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth-shell";
import { btn, Field, Notice } from "@/components/ui-kit";
import { authErrorMessage, NOT_CONFIGURED, useSession } from "@/lib/auth";
import { usePrefs, type L } from "@/lib/preferences";
import { seo } from "@/lib/seo";
import { pendingClaimToken, visitorKey } from "@/lib/creators";
import { captureInvite, forgetInvite, inviteSignupData } from "@/lib/referrals";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: seo("إنشاء حساب جديد", "أنشئ حسابك في AT_PLUS_1 وابدأ مشروعك الرقمي.") }),
  validateSearch: (search: Record<string, unknown>): { ref?: string; src?: string } => {
    const out: { ref?: string; src?: string } = {};
    if (typeof search["ref"] === "string" || typeof search["ref"] === "number") out.ref = String(search["ref"]).slice(0, 20);
    if (typeof search["src"] === "string") out.src = search["src"].slice(0, 40);
    return out;
  },
  component: Signup,
});

function Signup() {
  const { tr, pick } = usePrefs();
  const { session } = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<L | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const [resent, setResent] = useState(false);
  const [pendingAccountUserId, setPendingAccountUserId] = useState<string | null>(null);

  const [invited, setInvited] = useState(false);
  useEffect(() => {
    void captureInvite(window.location.search).then(setInvited);
  }, []);

  useEffect(() => {
    if (pendingAccountUserId && session?.user.id === pendingAccountUserId) {
      void navigate({ to: pendingClaimToken() ? "/creator/claim" : "/account" });
    }
  }, [navigate, pendingAccountUserId, session]);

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
    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { emailRedirectTo: window.location.origin, data: { full_name: name.trim(), ...inviteSignupData(), ...(visitorKey(false) ? { cr_visitor: visitorKey(false) } : {}) } },
      });
      if (authError) {
        setError(authErrorMessage(authError.message));
        return;
      }
      if (!data.user) {
        setError({ ar: "لم يتم إنشاء الحساب. حاول مرة أخرى.", en: "The account was not created. Please try again." });
        return;
      }
      // An address that already has an active account comes back with no identities and gets no email.
      if ((data.user.identities ?? []).length === 0) {
        setAlreadyRegistered(true);
        return;
      }
      forgetInvite();
      if (data.session) {
        setPendingAccountUserId(data.session.user.id);
        return;
      }
      setSentTo(cleanEmail);
    } catch (error) {
      console.error("[signup] request failed", error);
      setError(authErrorMessage(error instanceof Error ? error.message : "network error"));
    } finally {
      setBusy(false);
    }
  };

  const resendConfirmation = async () => {
    if (!supabase || !sentTo) return;
    setBusy(true);
    setError(null);
    setResent(false);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: sentTo,
        options: { emailRedirectTo: window.location.origin },
      });
      if (resendError) {
        setError(authErrorMessage(resendError.message));
        return;
      }
      setResent(true);
    } catch (error) {
      console.error("[signup] confirmation resend failed", error);
      setError(authErrorMessage(error instanceof Error ? error.message : "network error"));
    } finally {
      setBusy(false);
    }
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
            {tr("تم إنشاء الحساب، وطلبنا من Supabase إرسال رابط التفعيل إلى", "Your account was created, and Supabase was asked to send an activation link to")}{" "}
            <strong className="text-foreground" dir="ltr">
              {sentTo}
            </strong>
            {tr(". راجع البريد الوارد والرسائل غير المرغوب فيها. إذا لم تصل الرسالة، راجع إعدادات SMTP في Supabase.", ". Check your inbox and spam folder. If it does not arrive, review the Supabase SMTP settings.")}
          </p>
          {error ? <Notice tone="error">{pick(error)}</Notice> : null}
          {resent ? (
            <Notice tone="success">
              {tr("قُبل طلب إعادة الإرسال من Supabase. تحقق من البريد والرسائل غير المرغوب فيها.", "Supabase accepted the resend request. Check your inbox and spam folder.")}
            </Notice>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => void resendConfirmation()}
            className={btn("outline", "md", "mt-5 w-full")}
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {tr("إعادة إرسال رابط التفعيل", "Resend activation link")}
          </button>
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
        {invited ? (
          <p role="status" className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 p-3 text-sm leading-relaxed text-foreground">
            <Gift className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            {tr(
              "تمت دعوتك من أحد عملائنا. أكمل إنشاء حسابك من هنا ليُحتسب تسجيلك ضمن دعوته.",
              "You were invited by one of our customers. Finish creating your account here so your sign-up counts towards their invite.",
            )}
          </p>
        ) : null}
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
