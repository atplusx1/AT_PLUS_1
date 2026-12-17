import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import type { L } from "./preferences";

type SessionState = {
  session: Session | null;
  loading: boolean;
  error: string | null;
};

const SessionContext = createContext<SessionState>({
  session: null,
  loading: true,
  error: null,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let receivedAuthMutation = false;
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "INITIAL_SESSION") return;
      receivedAuthMutation = true;
      setSession(next);
      setLoading(false);
      setError(null);
    });

    void supabase.auth
      .getSession()
      .then(({ data: current, error: sessionError }) => {
        if (receivedAuthMutation) return;
        if (sessionError) {
          console.error("[auth] failed to restore session", sessionError);
          setError(sessionError.message);
        }
        setSession(current.session);
        setLoading(false);
      })
      .catch((sessionError: unknown) => {
        if (receivedAuthMutation) return;
        console.error("[auth] failed to restore session", sessionError);
        setError(
          sessionError instanceof Error ? sessionError.message : "Could not restore the session.",
        );
        setLoading(false);
      });

    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <SessionContext.Provider value={{ session, loading, error }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}

export const NOT_CONFIGURED: L = {
  ar: "الاتصال بقاعدة البيانات لم يكتمل بعد. يرجى المحاولة لاحقًا.",
  en: "The database connection is not set up yet. Please try again later.",
};

export function authErrorMessage(message: string): L {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials"))
    return {
      ar: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
      en: "Incorrect email or password.",
    };
  if (m.includes("email not confirmed"))
    return {
      ar: "لم يتم تأكيد بريدك الإلكتروني بعد. افتح رسالة التأكيد أولًا.",
      en: "Your email is not confirmed yet. Open the confirmation email first.",
    };
  if (m.includes("already registered") || m.includes("already exists"))
    return { ar: "هذا البريد الإلكتروني مسجل بالفعل.", en: "This email is already registered." };
  if (m.includes("rate limit") || m.includes("too many"))
    return {
      ar: "محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.",
      en: "Too many attempts. Please wait a moment and try again.",
    };
  if (
    m.includes("error sending confirmation email") ||
    m.includes("email provider") ||
    m.includes("smtp")
  )
    return {
      ar: "تعذّر إرسال رسالة التفعيل. يجب مراجعة إعدادات البريد SMTP في مشروع Supabase.",
      en: "The confirmation email could not be sent. Check the SMTP email settings in the Supabase project.",
    };
  if (m.includes("failed to fetch") || m.includes("network"))
    return {
      ar: "تعذّر الاتصال بخدمة Supabase. تحقق من اتصال الإنترنت وإعدادات المشروع ثم حاول مرة أخرى.",
      en: "Could not reach Supabase. Check the internet connection and project settings, then try again.",
    };
  if (m.includes("password"))
    return {
      ar: "كلمة المرور لا تستوفي الشروط. استخدم 8 أحرف على الأقل.",
      en: "The password does not meet the requirements. Use at least 8 characters.",
    };
  return { ar: "حدث خطأ غير متوقع. حاول مرة أخرى.", en: "Something went wrong. Please try again." };
}

export type AuthLinkOutcome = { tone: "error" | "success"; message: L } | null;

/** Reads what an emailed link brought back in the address: a failure, or a confirmed sign-up. */
export function authLinkOutcome(params: string): AuthLinkOutcome {
  const q = new URLSearchParams(params);
  const code = q.get("error_code") ?? "";
  if (code || q.get("error")) {
    if (code === "otp_expired" || code === "access_denied" || q.get("error") === "access_denied")
      return {
        tone: "error",
        message: {
          ar: "رابط التأكيد غير صالح أو انتهت صلاحيته، أو تم استخدامه من قبل. إن كان حسابك مفعّلًا فسجّل الدخول، وإلا أنشئ الحساب مرة أخرى ليصلك رابط جديد.",
          en: "This confirmation link is invalid, expired or already used. If your account is active, sign in; otherwise sign up again to get a new link.",
        },
      };
    return {
      tone: "error",
      message: {
        ar: "تعذّر إكمال العملية من هذا الرابط. حاول مرة أخرى.",
        en: "This link could not be completed. Please try again.",
      },
    };
  }
  if (q.get("access_token") && q.get("type") === "signup")
    return {
      tone: "success",
      message: {
        ar: "تم تأكيد بريدك الإلكتروني وتفعيل حسابك.",
        en: "Your email is confirmed and your account is active.",
      },
    };
  return null;
}
