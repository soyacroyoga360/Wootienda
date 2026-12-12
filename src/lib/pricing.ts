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

/** Porcentaje que se ahorra pagando el año frente a 12 meses sueltos. */
export function annualSavings(currency: Currency) {
  const { monthly, annual } = PRICES[currency]
  return Math.round((1 - annual / (monthly * 12)) * 100)
}
