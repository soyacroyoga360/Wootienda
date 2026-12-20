import { brandImage, ogContentType, ogSize } from "@/lib/og"

export const alt = "Iniciar sesión · Wootienda"
export const size = ogSize
export const contentType = ogContentType

export default function Image() {
  return brandImage("Iniciar sesión", "Entra a administrar tu tienda")
}
