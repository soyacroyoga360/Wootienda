/**
 * Desde el servidor, Supabase puede no ser accesible por su URL pública (en el
 * VPS el firewall bloquea contenedor → IP pública). Si existe
 * SUPABASE_INTERNAL_URL, la petición va por la red interna de Docker.
 *
 * Solo cambia el destino de red: la URL configurada del cliente se mantiene,
 * así que las cookies de sesión y las URL de imágenes siguen siendo las mismas
 * que usa el navegador.
 */
export const serverFetch: typeof fetch = (input, init) => {
  const internal = process.env.SUPABASE_INTERNAL_URL
  const publicUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

  if (internal && publicUrl) {
    const url = input instanceof Request ? input.url : input.toString()
    if (url.startsWith(publicUrl)) {
      const target = internal + url.slice(publicUrl.length)
      return fetch(input instanceof Request ? new Request(target, input) : target, init)
    }
  }

  return fetch(input, init)
}
