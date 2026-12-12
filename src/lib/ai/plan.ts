import { createClient } from "@/lib/supabase/server"
import { rateLimit } from "@/lib/rate-limit"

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
 * La IA es un plan adicional: exige licencia vigente y plan de IA. Toda ruta de
 * IA pasa por aquí antes de llamar a Gemini.
 */
export async function requireAiPlan(): Promise<LicenseGate> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, status: 401, error: "No autenticado" }
  }

  const { data: hasAi } = await supabase.rpc("has_ai_plan", { uid: user.id })
  if (!hasAi) {
    return {
      ok: false,
      status: 403,
      error: "La IA es un plan adicional. Solicítalo con soporte para usar esta función.",
    }
  }

  if (!rateLimit(`ai:${user.id}`, 20, 60_000)) {
    return { ok: false, status: 429, error: "Demasiadas solicitudes de IA, espera un minuto." }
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
