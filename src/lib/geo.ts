import { headers } from "next/headers"
import geoip from "geoip-country"
import type { Currency } from "@/lib/pricing"

async function detectCountry(): Promise<string | null> {
  const h = await headers()

  // Si algún día hay un proxy/CDN delante, su dato es el más fiable.
  const fromProxy = h.get("cf-ipcountry") || h.get("x-vercel-ip-country")
  if (fromProxy && fromProxy !== "XX") return fromProxy.toUpperCase()

  // Next rellena x-forwarded-for con la IP del socket cuando no hay proxy.
  const ip = (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "")
    .trim()
    .replace(/^::ffff:/, "")

  return (ip && geoip.lookup(ip)?.country) || null
}

/**
 * Pesos para Colombia, dólares para el resto. Si el país no se puede
 * determinar (localhost, red privada) se muestran pesos.
 *
 * `testCountry` (?pais=US) solo funciona fuera de producción.
 */
export async function getVisitorCurrency(testCountry?: string): Promise<Currency> {
  const override = process.env.NODE_ENV !== "production" ? testCountry?.toUpperCase() : undefined
  const country = override || (await detectCountry())
  return !country || country === "CO" ? "COP" : "USD"
}
