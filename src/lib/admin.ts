import { createClient } from "@/lib/supabase/server"

/** Correos con acceso a /admin, separados por coma en ADMIN_EMAILS. */
export function isAdminEmail(email: string | undefined | null) {
  if (!email) return false
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase())
}

export async function getAdminUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user || !user.email_confirmed_at || !isAdminEmail(user.email)) return null
  return user
}
