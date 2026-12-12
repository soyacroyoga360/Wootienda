import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  const supabase = await createClient()
  await supabase.auth.signOut()

  const { origin } = new URL(request.url)
  // En producción SITE_URL fija el dominio: no se confía en las cabeceras.
  const redirectOrigin = process.env.SITE_URL?.replace(/\/$/, "") || origin

  return NextResponse.redirect(`${redirectOrigin}/login`, {
    status: 302,
  })
}
