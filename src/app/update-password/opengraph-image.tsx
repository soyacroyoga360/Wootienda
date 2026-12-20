import { brandImage, ogContentType, ogSize } from "@/lib/og"

export const alt = "Nueva contraseña · Wootienda"
export const size = ogSize
export const contentType = ogContentType

export default function Image() {
  return brandImage("Nueva contraseña", "Protege tu cuenta")
}
