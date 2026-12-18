// The auth server stamps a session's expiry with its own clock. On a device whose clock is
// off (wrong time zone, manual time), that stamp looks already expired, so the client keeps
// refreshing until the session is dropped. Restamp the expiry from the device's own clock.

type SessionLike = { access_token?: unknown; expires_in?: unknown; expires_at?: unknown };

function restamp(value: unknown, nowSeconds: number): boolean {
  if (!value || typeof value !== "object") return false;
  const s = value as SessionLike;
  if (typeof s.access_token !== "string" || typeof s.expires_in !== "number") return false;
  s.expires_at = nowSeconds + s.expires_in;
  return true;
}

/** Rewrites expires_at (top level or under `session`) relative to the device clock. */
export function withLocalExpiry<T>(body: T, nowSeconds: number): T {
  if (!restamp(body, nowSeconds) && body && typeof body === "object") {
    restamp((body as { session?: unknown }).session, nowSeconds);
  }
  return body;
}

export const clockSafeFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (!response.ok || !url.includes("/auth/v1/")) return response;
  if (!(response.headers.get("content-type") ?? "").includes("json")) return response;
  try {
    const body: unknown = await response.clone().json();
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    return new Response(JSON.stringify(withLocalExpiry(body, Math.round(Date.now() / 1000))), {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch {
    return response;
  }
};
