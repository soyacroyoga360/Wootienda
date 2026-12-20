import { brandImage, ogContentType, ogSize } from "@/lib/og"

export const alt = "Blog · Wootienda"
export const size = ogSize
export const contentType = ogContentType

export default function Image() {
  return brandImage("Blog", "Guías para hacer crecer tu negocio")
}
