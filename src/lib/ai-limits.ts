// The daily AI allowance rule, shared by the server and its tests.
export type LimitSettings = { daily_limit_client: number; daily_limit_admin: number };
export type DailyUsage = { used: number; limit: number; remaining: number };

/** The owner's per-user override wins; otherwise the limit set in the admin panel for the caller's role. */
export function resolveDailyLimit(override: number | null | undefined, isAdmin: boolean, settings: LimitSettings): number {
  if (typeof override === "number") return override;
  return isAdmin ? settings.daily_limit_admin : settings.daily_limit_client;
}

export function usageOf(used: number, limit: number): DailyUsage {
  return { used, limit, remaining: Math.max(0, limit - used) };
}

/** A message is allowed only while today's successful replies are below the limit. */
export function mayAsk(used: number, limit: number): boolean {
  return used < limit;
}
