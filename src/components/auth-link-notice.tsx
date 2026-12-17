import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { authLinkOutcome, type AuthLinkOutcome } from "@/lib/auth";
import { usePrefs } from "@/lib/preferences";
import { INITIAL_AUTH_PARAMS } from "@/lib/supabase";
import { Container, Notice } from "./ui-kit";

/** Tells a visitor who arrived from an emailed link whether it worked. */
export function AuthLinkNotice() {
  const { tr, pick } = usePrefs();
  const [outcome, setOutcome] = useState<AuthLinkOutcome>(null);

  // Read after hydration: the server never sees the address fragment.
  useEffect(() => {
    setOutcome(authLinkOutcome(INITIAL_AUTH_PARAMS));
  }, []);

  if (!outcome) return null;
  return (
    <Container className="pt-6">
      <Notice tone={outcome.tone}>
        {pick(outcome.message)}{" "}
        {outcome.tone === "error" ? (
          <Link to="/login" className="font-semibold underline">
            {tr("تسجيل الدخول", "Sign in")}
          </Link>
        ) : null}
      </Notice>
    </Container>
  );
}
