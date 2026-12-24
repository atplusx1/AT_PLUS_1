import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { btn, Notice } from "@/components/ui-kit";
import { useSession } from "@/lib/auth";
import { claimCreatorAccess, creatorError, forgetClaimToken, pendingClaimToken, rememberClaimToken } from "@/lib/creators";
import { usePrefs, type L } from "@/lib/preferences";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/creator/claim")({
  head: () => ({
    meta: [
      { title: "ربط لوحة المسوّق — AT_PLUS_1" },
      { name: "description", content: "اربط حسابك بلوحة المسوّق في AT_PLUS_1." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CreatorClaim,
});

function CreatorClaim() {
  const { tr, pick } = usePrefs();
  const { session, loading } = useSession();
  const navigate = useNavigate();
  const [hasToken, setHasToken] = useState<boolean | null>(null);
  const [error, setError] = useState<L | null>(null);
  const started = useRef(false);
  const userId = session?.user.id;

  // The token leaves the address at once and waits in this tab until the creator has signed in.
  useEffect(() => {
    const url = new URL(window.location.href);
    const token = url.searchParams.get("token");
    if (token) {
      rememberClaimToken(token);
      url.searchParams.delete("token");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
    }
    setHasToken(pendingClaimToken() !== null);
  }, []);

  useEffect(() => {
    if (loading || !userId || !hasToken || started.current) return;
    const token = pendingClaimToken();
    if (!token) return;
    started.current = true;
    claimCreatorAccess(token)
      .then(() => {
        forgetClaimToken();
        void navigate({ to: "/creator" });
      })
      .catch((cause: unknown) => {
        console.error("[creators] claim failed:", cause instanceof Error ? cause.message : cause);
        const message = creatorError(cause);
        // The link itself is fine when the wrong account is signed in, so it is kept for another try.
        if (!/CR_ADMIN_ACCOUNT|CR_ALREADY_CREATOR/.test(cause instanceof Error ? cause.message : "")) forgetClaimToken();
        setError(message);
      });
  }, [hasToken, loading, navigate, userId]);

  const signOut = async () => {
    await supabase?.auth.signOut();
    started.current = false;
    setError(null);
  };

  return (
    <AuthShell
      title={tr("لوحة المسوّق", "Creator dashboard")}
      subtitle={tr("اربط حسابك في AT_PLUS_1 بلوحة المسوّق لمتابعة أرقامك.", "Link your AT_PLUS_1 account to the creator dashboard to follow your numbers.")}
    >
      <div className="grid gap-4">
        {error ? (
          <>
            <Notice tone="error">{pick(error)}</Notice>
            {session ? (
              <button type="button" onClick={() => void signOut()} className={btn("outline", "md", "w-full")}>
                {tr("الدخول بحساب آخر", "Use another account")}
              </button>
            ) : null}
          </>
        ) : hasToken === false ? (
          <>
            <Notice tone="info">
              {tr("افتح رابط الدعوة الذي أرسلته لك الإدارة لربط اللوحة بحسابك.", "Open the invite link the admin sent you to link the dashboard to your account.")}
            </Notice>
            <Link to="/creator" className={btn("outline", "md", "w-full")}>
              {tr("الذهاب إلى لوحة المسوّق", "Go to the creator dashboard")}
            </Link>
          </>
        ) : loading || hasToken === null || session ? (
          <p className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground" role="status">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            {tr("جارٍ ربط اللوحة بحسابك...", "Linking the dashboard to your account...")}
          </p>
        ) : (
          <>
            <Notice tone="info">
              {tr(
                "الرابط وحده لا يفتح اللوحة. سجّل الدخول أو أنشئ حسابًا، وسنربط اللوحة بحسابك تلقائيًا. إذا طُلب منك تأكيد البريد، افتح رابط الدعوة مرة أخرى بعد التأكيد.",
                "The link alone does not open the dashboard. Sign in or create an account and we will link the dashboard to it automatically. If you are asked to confirm your email, open the invite link again afterwards.",
              )}
            </Notice>
            <Link to="/login" className={btn("primary", "md", "w-full")}>
              {tr("تسجيل الدخول", "Sign in")}
            </Link>
            <Link to="/signup" className={btn("outline", "md", "w-full")}>
              {tr("إنشاء حساب جديد", "Create an account")}
            </Link>
          </>
        )}
      </div>
    </AuthShell>
  );
}
