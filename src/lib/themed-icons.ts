// Íconos propios a color, organizados por tema. Los dibujos están en public/iconos/<tema>/<nombre>.svg
// y la aureola la pone ThemedIcon. En product_categories.icon se guardan como "comida/pizza",
// o "comida/pizza#marca" cuando la aureola va con el color de la tienda en vez de negra.
const BRAND_RING = "#marca"

export interface IconGroup {
  theme: string
  label: string
  icons: Record<string, string>
}

export const ICON_GROUPS: IconGroup[] = [
  { theme: "comida", label: "Comida rápida", icons: {
    hamburguesa: "Hamburguesa",
    papas: "Papas fritas",
    pizza: "Pizza",
    perro: "Perro caliente",
    tacos: "Tacos",
    burrito: "Burrito",
    sandwich: "Sándwich",
    nachos: "Nachos",
    salchipapa: "Salchipapa",
    combo: "Combo",
  } },
  { theme: "comida", label: "Carnes y platos fuertes", icons: {
    carne: "Carne a la parrilla",
    pollo: "Pollo",
    arroz: "Arroz",
    costillas: "Costillas",
    chuzos: "Chuzos",
    pescado: "Pescado",
    mariscos: "Mariscos",
    sopa: "Sopa",
    pasta: "Pasta",
  } },
  { theme: "comida", label: "Comida asiática", icons: {
    sushi: "Sushi",
    nigiri: "Nigiri",
    ramen: "Ramen",
    onigiri: "Onigiri",
    tempura: "Tempura",
    arrozchino: "Arroz chino",
    bandejasushi: "Bandeja de sushi",
  } },
  { theme: "comida", label: "Comida saludable", icons: {
    ensalada: "Ensalada",
    aguacate: "Aguacate",
    frutas: "Frutas",
    verduras: "Verduras",
    vegano: "Vegano",
    bowl: "Bowl",
  } },
  { theme: "comida", label: "Bebidas", icons: {
    gaseosa: "Gaseosa",
    jugo: "Jugo natural",
    cafe: "Café",
    cerveza: "Cerveza",
    coctel: "Cóctel",
    vino: "Vino",
    limonada: "Limonada",
    malteada: "Malteada",
    agua: "Agua",
  } },
  { theme: "comida", label: "Postres y panadería", icons: {
    helado: "Helado",
    torta: "Torta",
    dona: "Dona",
    flan: "Flan",
    cupcake: "Cupcake",
    galletas: "Galletas",
    pan: "Pan",
  } },
  { theme: "comida", label: "Desayunos", icons: {
    huevos: "Huevos",
    panqueques: "Panqueques",
    croissant: "Croissant",
  } },
  { theme: "comida", label: "Comida típica", icons: {
    arepa: "Arepa",
    empanada: "Empanada",
    bandejapaisa: "Bandeja paisa",
    tamal: "Tamal",
  } },
  { theme: "comida", label: "Entradas", icons: {
    deditos: "Deditos de queso",
    alitas: "Alitas",
    aros: "Aros de cebolla",
  } },
  { theme: "comida", label: "Especiales", icons: {
    infantil: "Menú infantil",
    promociones: "Promociones",
    domicilios: "Domicilios",
    chef: "Especial del chef",
  } },
]

export interface ThemedIconRef {
  /** Tema y nombre, por ejemplo "comida/pizza". */
  id: string
  label: string
  group: string
  brandRing: boolean
}

const BY_ID = new Map<string, { label: string; group: string }>(
  ICON_GROUPS.flatMap((g) =>
    Object.entries(g.icons).map(([key, label]) => [`${g.theme}/${key}`, { label, group: g.label }] as const)
  )
)

/** Lee el valor guardado; null si no es un ícono de tema conocido. */
export function parseThemedIcon(value: string | null | undefined): ThemedIconRef | null {
  if (!value) return null
  const brandRing = value.endsWith(BRAND_RING)
  const id = brandRing ? value.slice(0, -BRAND_RING.length) : value
  const found = BY_ID.get(id)
  return found ? { id, brandRing, ...found } : null
}

export const themedIconValue = (id: string, brandRing: boolean) => (brandRing ? id + BRAND_RING : id)
