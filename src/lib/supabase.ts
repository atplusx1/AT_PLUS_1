import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";
import { clockSafeFetch } from "./session-clock";

const isBrowser = typeof window !== "undefined";

// What an emailed link (confirmation, recovery) brought back, read before the client consumes it.
export const INITIAL_AUTH_PARAMS: string = isBrowser
  ? `${window.location.hash.replace(/^#/, "")}&${window.location.search.replace(/^\?/, "")}`
  : "";

// null until the publishable key is configured; every caller handles that case.
export const supabase: SupabaseClient | null = SUPABASE_PUBLISHABLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: isBrowser,
        autoRefreshToken: isBrowser,
        detectSessionInUrl: isBrowser,
      },
      global: { fetch: clockSafeFetch },
    })
  : null;

export const isSupabaseConfigured = supabase !== null;
