"use client"

import { useState } from "react"
import Link from "next/link"
import { Check, Sparkles, Star } from "lucide-react"
import {
  AI_PRICE,
  annualSavings,
  CYCLE_PERIOD,
  formatPrice,
  PLAN_NAME,
  PRICES,
  type BillingCycle,
  type Currency,
} from "@/lib/pricing"

const features = [
  "Hasta 30 categorías",
  "Hasta 30 productos por categoría",
  "Todos los temas visuales",
  "Importación de productos desde CSV",
  "Tu propia URL wootienda.com/tu-negocio",
]

const cycles: { value: BillingCycle; label: string }[] = [
  { value: "monthly", label: "Mensual" },
  { value: "annual", label: "Anual" },
]

export function PricingCard({ currency }: { currency: Currency }) {
  const [cycle, setCycle] = useState<BillingCycle>("monthly")

  return (
    <div className="max-w-md mx-auto">
      {/* Selector de ciclo */}
      <div className="flex justify-center mb-8">
        <div className="inline-flex p-1 rounded-xl bg-secondary border border-border">
          {cycles.map((c) => (
            <button
              key={c.value}
              onClick={() => setCycle(c.value)}
              aria-pressed={cycle === c.value}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                cycle === c.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.label}
              {c.value === "annual" && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary">
                  -{annualSavings(currency)}%
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="relative flex flex-col rounded-2xl border border-primary/50 bg-gradient-to-b from-primary/[0.03] to-transparent shadow-lg shadow-primary/10 p-6 md:p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-accent/10 text-accent-foreground">
            <Star className="size-5" />
          </div>
          <h3 className="text-xl font-bold">{PLAN_NAME}</h3>
        </div>

        <div className="mb-1">
          <span className="text-4xl font-extrabold tracking-tight">{formatPrice(PRICES[currency][cycle], currency)}</span>
          <span className="text-muted-foreground text-sm font-medium ml-1">{CYCLE_PERIOD[cycle]}</span>
        </div>
        <p className="text-sm text-muted-foreground mb-6">
          {cycle === "annual"
            ? `Ahorras ${formatPrice(PRICES[currency].monthly * 12 - PRICES[currency].annual, currency)} frente al pago mensual.`
            : "Todo lo que necesitas para crear y crecer tu tienda digital."}
        </p>

        <Link
          href={`/register?ciclo=${cycle}`}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-white gradient-brand shadow-md hover:shadow-[var(--shadow-pink-lg)] transition-all duration-300 active:scale-[0.97] mb-2"
        >
          Elegir plan {cycle === "annual" ? "anual" : "mensual"}
        </Link>
        <p className="text-xs text-center text-muted-foreground mb-6">
          Creas tu cuenta y activamos tu licencia por WhatsApp.
        </p>

        <div className="border-t border-border/50 mb-6" />

        <ul className="space-y-3">
          {features.map((feature) => (
            <li key={feature} className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <Check className="size-3" />
              </div>
              <span className="text-sm">{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Plan de IA: se cobra aparte */}
      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-border/50 bg-card p-5">
        <Sparkles className="size-5 text-primary shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-semibold">
            Plan de IA (adicional): {formatPrice(AI_PRICE[currency], currency)}/mes
          </p>
          <p className="text-muted-foreground">
            Descripciones e imágenes de productos y lectura de catálogos en PDF. No está incluido en el plan Pro; se
            solicita aparte.
          </p>
        </div>
      </div>
    </div>
  )
}
