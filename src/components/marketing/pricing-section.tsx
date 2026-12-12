import { PricingCard } from "@/components/marketing/pricing-card"
import type { Currency } from "@/lib/pricing"

export function PricingSection({ currency }: { currency: Currency }) {
  return (
    <section id="pricing" className="py-20 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 w-96 h-96 rounded-full bg-accent/5 blur-3xl float" style={{ animationDelay: "2s" }} />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Un precio simple y transparente
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Un solo plan para tu tienda. La IA es opcional y se cobra aparte.
          </p>
        </div>

        <PricingCard currency={currency} />
      </div>
    </section>
  )
}
