// Íconos propios a color, organizados por tema. Los dibujos están en public/iconos/<tema>/<nombre>.svg
// y la aureola la pone ThemedIcon. En product_categories.icon se guardan como "comida/pizza".
// Cada tema tiene además un "todo.svg", para el círculo que muestra el catálogo completo.

export interface IconTheme {
  theme: string
  label: string
  groups: { label: string; icons: Record<string, string> }[]
}

export const ICON_THEMES: IconTheme[] = [
  { theme: "comida", label: "Comida", groups: [
    { label: "Comida rápida", icons: {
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
    { label: "Carnes y platos fuertes", icons: {
      carne: "Carne a la parrilla",
      pollo: "Pollo",
      arroz: "Arroz",
      costillas: "Costillas",
      chuzos: "Chuzos",
      pescado: "Pescado",
      mariscos: "Mariscos",
      sopa: "Sopa",
      pasta: "Pasta",
      ceviche: "Ceviche",
      cazuela: "Cazuela",
      sarten: "Fajitas",
      plancha: "Parrilla",
      carnelibra: "Carne por libra",
    } },
    { label: "Comida asiática", icons: {
      sushi: "Sushi",
      nigiri: "Nigiri",
      ramen: "Ramen",
      onigiri: "Onigiri",
      tempura: "Tempura",
      arrozchino: "Arroz chino",
      bandejasushi: "Bandeja de sushi",
      temaki: "Temaki",
      makis: "Makis",
      gyoza: "Gyozas",
      salmon: "Salmón",
      wok: "Wok",
      bento: "Bento",
    } },
    { label: "Comida saludable", icons: {
      ensalada: "Ensalada",
      aguacate: "Aguacate",
      frutas: "Frutas",
      verduras: "Verduras",
      vegano: "Vegano",
      bowl: "Bowl",
    } },
    { label: "Bebidas", icons: {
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
    { label: "Postres y panadería", icons: {
      helado: "Helado",
      torta: "Torta",
      dona: "Dona",
      flan: "Flan",
      cupcake: "Cupcake",
      galletas: "Galletas",
      pan: "Pan",
    } },
    { label: "Desayunos", icons: {
      huevos: "Huevos",
      panqueques: "Panqueques",
      croissant: "Croissant",
    } },
    { label: "Comida típica", icons: {
      arepa: "Arepa",
      empanada: "Empanada",
      bandejapaisa: "Bandeja paisa",
      tamal: "Tamal",
      pupusa: "Pupusas",
      quesadilla: "Quesadilla",
      huarache: "Huarache",
      sopes: "Sopes",
      flautas: "Flautas",
      placeros: "Tacos placeros",
      cemita: "Cemita",
    } },
    { label: "Entradas", icons: {
      deditos: "Deditos de queso",
      alitas: "Alitas",
      aros: "Aros de cebolla",
      guarnicion: "Adicionales",
      salsas: "Salsas",
      picada: "Picada",
      guacamole: "Guacamole",
    } },
    { label: "Especiales", icons: {
      infantil: "Menú infantil",
      promociones: "Promociones",
      domicilios: "Domicilios",
      chef: "Especial del chef",
    } },
  ] },
  { theme: "odontologia", label: "Odontología", groups: [
    { label: "Odontología", icons: {
      diente: "Odontología general",
      disenosonrisa: "Diseño de sonrisa",
      sonrisa: "Sonrisa",
      carillas: "Carillas y lentes",
      ortodoncia: "Ortodoncia",
      alineadores: "Alineadores",
      implante: "Implantes",
      corona: "Coronas",
      rehabilitacion: "Rehabilitación oral",
      protesis: "Prótesis",
      limpieza: "Limpieza dental",
      blanqueamiento: "Blanqueamiento",
      endodoncia: "Endodoncia",
      caries: "Caries y resinas",
      extraccion: "Extracción",
      ninos: "Odontopediatría",
      instrumental: "Valoración",
      radiografia: "Radiografía",
      cita: "Citas",
      ofertas: "Ofertas",
      internacional: "Paciente internacional",
    } },
  ] },
  { theme: "estetica", label: "Estética y belleza", groups: [
    { label: "Estética y belleza", icons: {
      facial: "Estética facial",
      medicinafacial: "Medicina facial",
      masajes: "Masajes",
      corporal: "Estética corporal",
      depilacion: "Depilación",
      esmalte: "Esmalte y uñas",
      labios: "Labios",
      cabello: "Cabello",
      maquillaje: "Maquillaje",
      spa: "Spa y relajación",
    } },
  ] },
  { theme: "deportes", label: "Deportes y acrobacia", groups: [
    { label: "Acrobacia aérea", icons: {
      lira: "Lira aérea",
      aro: "Aro",
      accesorios: "Mosquetón y accesorios",
      eslinga: "Eslingas",
      telas: "Telas aéreas",
      trapecio: "Trapecio",
      colchoneta: "Colchoneta",
    } },
    { label: "Deportes", icons: {
      balon: "Fútbol",
      baloncesto: "Baloncesto",
      pesas: "Pesas",
      boxeo: "Boxeo",
      raqueta: "Tenis",
      medalla: "Medalla",
      zapatilla: "Zapatillas",
    } },
  ] },
  { theme: "servicios", label: "Negocio y educación", groups: [
    { label: "Negocio y diseño", icons: {
      branding: "Branding",
      diseno: "Diseño",
      redes: "Redes sociales",
      anuncios: "Publicidad",
      asesoria: "Asesoría",
      web: "Tienda en línea",
      plan: "Plan paso a paso",
      correo: "Correo",
    } },
    { label: "Educación", icons: {
      tutorias: "Tutorías",
      grado: "Cursos",
      mochila: "Escolar",
    } },
  ] },
  { theme: "confeccion", label: "Moda y troqueles", groups: [
    { label: "Calzado, moda y troqueles", icons: {
      calzado: "Calzado",
      marroquineria: "Marroquinería",
      bolsas: "Bolsas",
      fajas: "Fajas",
      gorras: "Gorras",
      sombreros: "Sombreros",
      bolsos: "Bolsos",
      guantes: "Guantes",
      mascotas: "Mascotas",
      sellos: "Sellos",
      moldes: "Moldes",
      polipropileno: "Láminas y bancos",
      maquinaria: "Maquinaria",
    } },
  ] },
]

export interface ThemedIconRef {
  /** Tema y nombre, por ejemplo "comida/pizza". */
  id: string
  theme: string
}

const IDS = new Set(ICON_THEMES.flatMap((t) => t.groups.flatMap((g) => Object.keys(g.icons).map((key) => t.theme + "/" + key))))

/** Lee el valor guardado; null si no es un ícono de tema conocido. */
export function parseThemedIcon(value: string | null | undefined): ThemedIconRef | null {
  return value && IDS.has(value) ? { id: value, theme: value.split("/")[0] } : null
}

/** El ícono de "Todo" del mismo tema. */
export const allIconOf = (icon: ThemedIconRef) => icon.theme + "/todo"
