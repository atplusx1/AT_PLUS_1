import { act, render, screen, waitFor } from "@testing-library/react";
import type { Session } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: { auth: authMocks },
}));

import { authErrorMessage, AuthProvider, useSession } from "@/lib/auth";

function SessionStatus() {
  const { session, loading } = useSession();
  return <div>{loading ? "loading" : session?.user.id ?? "signed-out"}</div>;
}

describe("AuthProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("waits for session restoration and keeps a newer sign-in event", async () => {
    let resolveSession!: (value: { data: { session: Session | null }; error: null }) => void;
    authMocks.getSession.mockReturnValue(
      new Promise((resolve) => {
        resolveSession = resolve;
      }),
    );

    let authListener:
      | ((event: string, session: Session | null) => void)
      | undefined;
    authMocks.onAuthStateChange.mockImplementation((listener) => {
      authListener = listener;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });

    render(
      <AuthProvider>
        <SessionStatus />
      </AuthProvider>,
    );
    await waitFor(() => expect(authListener).toBeDefined());

    const signedInSession = { user: { id: "client-1" } } as Session;
    act(() => authListener?.("INITIAL_SESSION", null));
    expect(screen.getByText("loading")).toBeInTheDocument();

    act(() => authListener?.("SIGNED_IN", signedInSession));
    expect(screen.getByText("client-1")).toBeInTheDocument();

    await act(async () => {
      resolveSession({ data: { session: null }, error: null });
    });
    expect(screen.getByText("client-1")).toBeInTheDocument();
  });

  it("explains when Supabase cannot send the confirmation email", () => {
    expect(authErrorMessage("Error sending confirmation email").ar).toContain("SMTP");
  });
});
