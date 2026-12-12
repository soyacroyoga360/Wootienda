const hits = new Map<string, number[]>()

/** Límite en memoria, suficiente mientras la app corre en un solo contenedor. */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now()
  if (hits.size > 5000) hits.clear()

  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= limit) return false

  recent.push(now)
  hits.set(key, recent)
  return true
}
