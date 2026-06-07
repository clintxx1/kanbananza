import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client using the SERVICE ROLE key.
 *
 * This bypasses Row Level Security, so it must NEVER be imported into a client
 * component. Every database read/write in this app goes through the Route
 * Handlers in app/api/*, which import this. The browser only ever talks to our
 * own API — it never sees Supabase keys.
 *
 * Lazily initialized so a missing env var fails at request time with a clear
 * message rather than crashing the build.
 */
let client: SupabaseClient | null = null;

export function supabaseAdmin(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Copy .env.local.example to .env.local and fill in the values (run `npx supabase status` for local values)."
    );
  }

  client = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
