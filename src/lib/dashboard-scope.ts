import { cookies } from "next/headers"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/admin"

/** Cookie con el id de la tienda que el administrador está atendiendo. */
export const SUPPORT_COOKIE = "wt_soporte"

export interface SupportTarget {
  businessId: string
  ownerId: string
  name: string
  slug: string
}

/**
 * De qué tienda es el panel: la del usuario, o en modo soporte la del cliente
 * que el administrador eligió en /admin. Si algo no cuadra (no es admin, la
 * tienda no existe, la base no lo reconoce como admin) vuelve a la propia.
 */
export async function getDashboardScope() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, isAdmin: false, ownerId: null, support: null }

  const isAdmin = Boolean(user.email_confirmed_at) && isAdminEmail(user.email)
  let support: SupportTarget | null = null

  if (isAdmin) {
    const businessId = (await cookies()).get(SUPPORT_COOKIE)?.value
    if (businessId && z.uuid().safeParse(businessId).success) {
      // Con el cliente del propio admin: solo la ve si la base lo reconoce como admin.
      const { data } = await supabase
        .from("businesses")
        .select("id, user_id, business_name, slug")
        .eq("id", businessId)
        .maybeSingle()
      if (data && data.user_id !== user.id) {
        support = { businessId: data.id, ownerId: data.user_id, name: data.business_name, slug: data.slug }
      }
    }
  }

  return { supabase, user, isAdmin, ownerId: support?.ownerId ?? user.id, support }
}
