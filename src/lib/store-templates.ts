// Plantillas de tienda: la estructura de la página pública (portada, catálogo,
// secciones). El tema (claro, oscuro…) solo cambia colores y funciona con
// cualquier plantilla. Para agregar una plantilla nueva:
//   1. Súmala a STORE_TEMPLATES con un id nuevo.
//   2. Crea su componente y regístralo en src/components/landing/store-template.tsx.

export interface StoreTemplateInfo {
  id: string
  name: string
  description: string
  /** Rubros para los que se sugiere (valores de businesses.category). */
  suggestedFor: string[]
}

export const STORE_TEMPLATES: StoreTemplateInfo[] = [
  {
    id: "profesional",
    name: "Profesional",
    description:
      "Portada con foto, servicios por categoría en tarjetas y galería de resultados. Ideal para consultorios, estética y servicios.",
    suggestedFor: ["services", "restaurant", "store"],
  },
]

export const DEFAULT_TEMPLATE = "profesional"

/** Plantilla válida para una tienda: la guardada si existe, si no la sugerida para su rubro. */
export function resolveTemplate(template: string | null | undefined, category?: string | null): string {
  if (template && STORE_TEMPLATES.some((t) => t.id === template)) return template
  const suggested = STORE_TEMPLATES.find((t) => category && t.suggestedFor.includes(category))
  return suggested?.id ?? DEFAULT_TEMPLATE
}
