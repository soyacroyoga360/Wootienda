import { brandImage, ogContentType, ogSize } from "@/lib/og"
import { createClient } from "@/lib/supabase/server"

export const alt = "Tienda en Wootienda"
export const size = ogSize
export const contentType = ogContentType

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = await createClient()
  // RLS: solo devuelve tiendas visibles.
  const { data } = await supabase.from("businesses").select("business_name, city").eq("slug", slug).maybeSingle()
  return brandImage(data?.business_name ?? "Tienda en línea", data?.city ? `Tienda en línea · ${data.city}` : "Tienda en línea")
}
