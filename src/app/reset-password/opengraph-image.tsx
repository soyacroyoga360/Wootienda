import { brandImage, ogContentType, ogSize } from "@/lib/og"

export const alt = "Recuperar contraseña · Wootienda"
export const size = ogSize
export const contentType = ogContentType

export default function Image() {
  return brandImage("Recuperar contraseña", "Vuelve a entrar a tu cuenta")
}
