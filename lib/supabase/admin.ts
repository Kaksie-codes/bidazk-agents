import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only Supabase client using the secret key. It bypasses row-level
// security, so it must never be imported into browser code. The key has no
// NEXT_PUBLIC_ prefix, so Next.js never sends it to the browser anyway.
export function createAdminClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
