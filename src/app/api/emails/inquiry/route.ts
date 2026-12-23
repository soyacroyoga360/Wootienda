import { NextResponse } from "next/server"
import { z } from "zod"
import { sendInquiryEmail } from "@/lib/email"
import { parseCurrency } from "@/lib/pricing"
import { rateLimit } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"

// El visitante solo dice qué producto y quién es: destinatario, nombre y precio
// salen de la base para que la ruta no sirva para enviar correos arbitrarios.
const schema = z.object({
  productId: z.uuid(),
  customerName: z.string().trim().min(2).max(80),
  customerPhone: z.string().trim().regex(/^[0-9+()\s-]{6,20}$/),
  customerEmail: z.union([z.email().max(120), z.literal("")]).optional(),
})

const WINDOW_MS = 10 * 60 * 1000

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Datos no válidos" }, { status: 400 })
  const { productId, customerName, customerPhone, customerEmail } = parsed.data

  const supabase = await createClient()
  // RLS: solo devuelve productos activos de tiendas visibles.
  const { data: product } = await supabase
    .from("products")
    .select("name, price, currency, business_id")
    .eq("id", productId)
    .eq("is_active", true)
    .maybeSingle()
  if (!product) return NextResponse.json({ error: "Producto no disponible" }, { status: 404 })

  const { data: business } = await supabase
    .from("businesses")
    .select("business_name, email, currency")
    .eq("id", product.business_id)
    .maybeSingle()
  if (!business?.email) return NextResponse.json({ success: false })

  // Se limita por tienda y en total: la IP del visitante se puede falsificar.
  if (!rateLimit(`inquiry:${product.business_id}`, 10, WINDOW_MS) || !rateLimit("inquiry:all", 40, WINDOW_MS)) {
    return NextResponse.json({ error: "Demasiadas solicitudes, intenta más tarde" }, { status: 429 })
  }

  const result = await sendInquiryEmail(
    business.email,
    business.business_name,
    customerName,
    customerPhone,
    customerEmail || "",
    product.name,
    Number(product.price) || 0,
    parseCurrency(product.currency ?? business.currency)
  )
  return NextResponse.json({ success: result.success })
}
