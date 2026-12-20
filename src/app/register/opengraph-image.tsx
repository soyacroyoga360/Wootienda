import { brandImage, ogContentType, ogSize } from "@/lib/og"

export const alt = "Crea tu tienda · Wootienda"
export const size = ogSize
export const contentType = ogContentType

export default function Image() {
  return brandImage("Crea tu tienda", "Regístrate y publica tu catálogo")
}
