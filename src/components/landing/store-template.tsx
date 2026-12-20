import type { ComponentType } from "react"
import { LandingLayout, type BusinessDetails } from "@/components/landing/landing-layout"
import { resolveTemplate } from "@/lib/store-templates"

// Componente de cada plantilla, por id (ver src/lib/store-templates.ts).
const TEMPLATE_COMPONENTS: Record<string, ComponentType<{ business: BusinessDetails }>> = {
  profesional: LandingLayout,
}

/** Dibuja la tienda con la plantilla que eligió; si no existe, usa la sugerida para su rubro. */
export function StoreTemplate({ business }: { business: BusinessDetails }) {
  const Template = TEMPLATE_COMPONENTS[resolveTemplate(business.template, business.category)] ?? LandingLayout
  return <Template business={business} />
}
