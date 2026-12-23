import type { ThemedIconRef } from "@/lib/themed-icons"

/** Ícono de tema con su aureola: banda exterior, línea blanca delgada y fondo negro. */
export function ThemedIcon({ icon, brandColor, className }: {
  icon: Pick<ThemedIconRef, "id" | "brandRing">
  brandColor: string
  className?: string
}) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-hidden="true">
      <circle cx="64" cy="64" r="64" fill={icon.brandRing ? brandColor : "#000"} />
      <circle cx="64" cy="64" r="56" fill="#fff" />
      <circle cx="64" cy="64" r="53" fill="#000" />
      <image href={`/iconos/${icon.id}.svg`} x="18.8" y="18.8" width="90.4" height="90.4" />
    </svg>
  )
}
