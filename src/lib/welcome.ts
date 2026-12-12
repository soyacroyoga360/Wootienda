import { sendWelcomeEmail } from "@/lib/email"
import { createAdminClient } from "@/lib/supabase/admin"
import type { createClient } from "@/lib/supabase/server"

/** Envía la bienvenida una sola vez, con datos de la base y al propio usuario. */
export async function sendWelcomeOnce(supabase: Awaited<ReturnType<typeof createClient>>) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user?.email || user.app_metadata?.welcome_sent) return
    // Las cuentas antiguas (p. ej. al recuperar contraseña) no la reciben.
    if (Date.now() - new Date(user.created_at).getTime() > 2 * 24 * 60 * 60 * 1000) return

    const { data: business } = await supabase.from("businesses").select("slug").eq("user_id", user.id).maybeSingle()
    if (!business) return

    // app_metadata solo lo puede escribir el service role.
    await createAdminClient().auth.admin.updateUserById(user.id, { app_metadata: { welcome_sent: true } })
    await sendWelcomeEmail(user.email, (user.user_metadata?.full_name as string) || business.slug, business.slug)
  } catch (err) {
    console.error("Error enviando la bienvenida:", err)
  }
}
