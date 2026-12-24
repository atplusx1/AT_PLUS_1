import { createFileRoute, redirect } from "@tanstack/react-router";

// Invite links use /register?ref=CODE; the sign-up form itself lives at /signup.
export const Route = createFileRoute("/register")({
  validateSearch: (search: Record<string, unknown>): { ref?: string; src?: string } => {
    const out: { ref?: string; src?: string } = {};
    if (typeof search["ref"] === "string" || typeof search["ref"] === "number") out.ref = String(search["ref"]).slice(0, 20);
    if (typeof search["src"] === "string") out.src = search["src"].slice(0, 40);
    return out;
  },
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/signup", search });
  },
});
