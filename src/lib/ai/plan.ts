import { createClient } from "@/lib/supabase/server"

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>

export interface GatedBusiness {
  id: string
  business_name: string
  category: string
}

export type LicenseGate =
  | { ok: true; userId: string; business: GatedBusiness; supabase: SupabaseServerClient }
  | { ok: false; status: number; error: string }

/**
 * Las herramientas de IA requieren una licencia vigente — toda ruta de IA pasa
 * por aquí antes de llamar a Gemini.
 */
export async function requireActiveLicense(): Promise<LicenseGate> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, status: 401, error: "No autenticado" }
  }

  const { data: active } = await supabase.rpc("has_active_license", { uid: user.id })
  if (!active) {
    return {
      ok: false,
      status: 403,
      error: "Tu licencia no está activa. Comunícate con soporte para renovarla.",
    }
  }

  const { data: business } = await supabase
    .from("businesses")
    .select("id, business_name, category")
    .eq("user_id", user.id)
    .maybeSingle()

  if (!business) {
    return { ok: false, status: 404, error: "No se encontró tu negocio" }
  }

  return { ok: true, userId: user.id, business, supabase }
}
