/** Ícono de tema con su aureola: banda exterior, línea blanca delgada y fondo negro. */
export function ThemedIcon({ id, ring = "#000", className }: {
  /** Tema y nombre, por ejemplo "comida/pizza". */
  id: string
  /** Color de la banda exterior; en la tienda toma el de la marca al seleccionar la categoría. */
  ring?: string
  className?: string
}) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-hidden="true">
      <circle cx="64" cy="64" r="64" fill={ring} className="transition-[fill] duration-200" />
      <circle cx="64" cy="64" r="56" fill="#fff" />
      <circle cx="64" cy="64" r="53" fill="#000" />
      <image href={`/iconos/${id}.svg`} x="18.8" y="18.8" width="90.4" height="90.4" />
    </svg>
  )
}
