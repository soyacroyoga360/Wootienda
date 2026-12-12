import { createClient } from "@supabase/supabase-js"
import { serverFetch } from "@/lib/supabase/server-fetch"

// Admin client with SERVICE_ROLE_KEY — bypasses RLS
// ONLY use server-side for admin operations
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      global: { fetch: serverFetch },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}
