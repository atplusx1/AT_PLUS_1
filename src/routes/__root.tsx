import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { Footer } from "../components/footer";
import { Navbar } from "../components/navbar";
import { AuthLinkNotice } from "../components/auth-link-notice";
import { RouteNotFound } from "../components/sections";
import { PREFS_BOOT_SCRIPT, PreferencesProvider } from "../lib/preferences";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider, useSession } from "../lib/auth";
import { attachCreatorVisitor, trackCreatorVisit } from "../lib/creators";
import { AssistantProvider, AssistantWidget } from "../components/assistant";

function NotFoundComponent() {
  return <RouteNotFound />;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Each content route sets its own head(). Never add og:image here.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "AT_PLUS_1 — Think Deep. Create Smart." },
      {
        name: "description",
        content: "AT_PLUS_1 منصة لتصميم وتطوير المواقع والمتاجر والتجارب الرقمية المتكاملة.",
      },
      { name: "author", content: "AT_PLUS_1" },
      { property: "og:site_name", content: "AT_PLUS_1" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700;800&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

/** Records a visit that came through a creator's ?ref= link, then ties it to the account once someone signs in. */
function CreatorTracker() {
  const { session } = useSession();
  const userId = session?.user.id;
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => {
    void trackCreatorVisit();
  }, [pathname]);
  useEffect(() => {
    if (userId) void attachCreatorVisitor(userId);
  }, [userId]);
  return null;
}

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: PREFS_BOOT_SCRIPT }} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isPortal =
    pathname === "/account" ||
    pathname.startsWith("/account/") ||
    pathname === "/creator" ||
    pathname === "/creator/" ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <PreferencesProvider>
        <AuthProvider>
          <CreatorTracker />
          <AssistantProvider>
          <div className="flex min-h-screen flex-col">
            {!isPortal ? <Navbar /> : null}
            <main className="flex-1">
              {!isPortal ? <AuthLinkNotice /> : null}
              <Outlet />
            </main>
            {!isPortal ? <Footer /> : null}
          </div>
          <AssistantWidget />
          </AssistantProvider>
        </AuthProvider>
      </PreferencesProvider>
    </QueryClientProvider>
  );
}
