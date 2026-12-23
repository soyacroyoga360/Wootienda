export type Currency = "COP" | "USD"
export type BillingCycle = "monthly" | "annual"

// Los precios en dólares son propios, no una conversión de los pesos.
export const PRICES: Record<Currency, Record<BillingCycle, number>> = {
  COP: { monthly: 50_000, annual: 450_000 },
  USD: { monthly: 29, annual: 199 },
}

export const PLAN_NAME = "Pro"

// Plan de IA, adicional y mensual. A diferencia del plan Pro, los pesos son la
// conversión de los US$20 (1 USD ≈ 3.506 COP, 12-12-2026, redondeado).
export const AI_PRICE: Record<Currency, number> = { COP: 70_000, USD: 20 }

export const CYCLE_LABEL: Record<BillingCycle, string> = {
  monthly: "mensual",
  annual: "anual",
}

export const CYCLE_PERIOD: Record<BillingCycle, string> = {
  monthly: "/mes",
  annual: "/año",
}

export function parseCycle(value: unknown): BillingCycle {
  return value === "annual" ? "annual" : "monthly"
}

export function formatPrice(amount: number, currency: Currency) {
  const value = amount.toLocaleString(currency === "COP" ? "es-CO" : "en-US")
  return currency === "COP" ? `$${value} COP` : `US$${value}`
}

export const CURRENCY_LABEL: Record<Currency, string> = {
  COP: "Pesos colombianos (COP)",
  USD: "Dólares (USD)",
}

export function parseCurrency(value: unknown): Currency {
  return value === "USD" ? "USD" : "COP"
}

/** Precio de un producto en la moneda de su tienda: $24.000 en pesos, $8.50 en dólares. */
export function formatStorePrice(amount: number, currency: Currency) {
  return currency === "USD"
    ? `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `$${amount.toLocaleString("es-CO", { maximumFractionDigits: 0 })}`
}

/**
 * Precio de un producto. Si va en otra moneda que la de su tienda se nombra
 * ("USD $4,500"), para que nadie lo lea en la moneda de los demás.
 */
export function formatProductPrice(amount: number, productCurrency: Currency | null | undefined, storeCurrency: Currency) {
  if (!productCurrency || productCurrency === storeCurrency) return formatStorePrice(amount, storeCurrency)
  return `${productCurrency} ${formatStorePrice(amount, productCurrency).replace(/\.00$/, "")}`
}

/** Los pesos van enteros; los dólares, con centavos. */
export function roundPrice(amount: number, currency: Currency) {
  return currency === "USD" ? Math.round(amount * 100) / 100 : Math.round(amount)
}

/** Lee un precio escrito a mano ("$15.000", "1,234.50"); null si no hay uno válido. */
export function parsePriceText(text: string, currency: Currency): number | null {
  let digits = text.replace(/[^0-9.,]/g, "")
  if (currency === "COP") {
    // Puntos y comas separan miles: "15.000" son quince mil, no quince.
    digits = digits.replace(/[.,]/g, "")
  } else {
    // Una coma final con uno o dos dígitos son centavos ("8,50"); las demás separan miles.
    if (!digits.includes(".")) digits = digits.replace(/,(\d{1,2})$/, ".$1")
    digits = digits.replace(/,/g, "")
  }
  const amount = digits ? Number(digits) : NaN
  return Number.isFinite(amount) && amount > 0 ? amount : null
}

/** Porcentaje que se ahorra pagando el año frente a 12 meses sueltos. */
export function annualSavings(currency: Currency) {
  const { monthly, annual } = PRICES[currency]
  return Math.round((1 - annual / (monthly * 12)) * 100)
}
