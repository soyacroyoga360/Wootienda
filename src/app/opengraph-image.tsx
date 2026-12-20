import { brandImage, ogContentType, ogSize } from "@/lib/og"

export const alt = "Tu tienda en línea · Wootienda"
export const size = ogSize
export const contentType = ogContentType

export default function Image() {
  return brandImage("Tu tienda en línea", "Tu presencia digital al instante")
}
