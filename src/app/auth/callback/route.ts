import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { sendWelcomeOnce } from "@/lib/welcome"

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  // Solo rutas internas: evita que ?next= redirija a otro dominio.
  const requested = searchParams.get("next") ?? "/dashboard"
  const next = /^\/(?![\/\\])/.test(requested) ? requested : "/dashboard"

  // En producción SITE_URL fija el dominio: no se confía en las cabeceras.
  const redirectOrigin = process.env.SITE_URL?.replace(/\/$/, "") || origin

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      await sendWelcomeOnce(supabase)
      return NextResponse.redirect(`${redirectOrigin}${next}`)
    }
  }

  // Auth code error — redirect to login with error
  return NextResponse.redirect(`${redirectOrigin}/login?error=auth_callback_failed`)
}
