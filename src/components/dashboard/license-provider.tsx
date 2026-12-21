"use client"

import { createContext, useCallback, useContext, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { AlertTriangle, Lock, MessageCircle, Sparkles, X } from "lucide-react"
import { daysLeft, formatDate, getLicenseStatus, isLicenseActive, type LicenseStatus } from "@/lib/license"
import { supportUrl } from "@/lib/support"
import { AI_PRICE, formatPrice, type Currency } from "@/lib/pricing"

interface LicenseContextValue {
  expiresAt: string | null
  /** Devuelve true si puede modificar; si no, abre el aviso y devuelve false. */
  requireLicense: () => boolean
  hasAi: boolean
  aiPriceLabel: string
  /** Como requireLicense, pero además exige el plan de IA. */
  requireAi: () => boolean
}

const LicenseContext = createContext<LicenseContextValue | null>(null)

export function useLicense() {
  const context = useContext(LicenseContext)
  if (!context) throw new Error("useLicense debe usarse dentro de LicenseProvider")
  return context
}

interface LicenseProviderProps {
  expiresAt: string | null
  email: string
  requestedCycle: string
  aiExpiresAt: string | null
  currency: Currency
  /** Modo soporte: el administrador edita aunque la licencia del cliente esté vencida. */
  supportMode?: boolean
  children: React.ReactNode
}

export function LicenseProvider({
  expiresAt,
  email,
  requestedCycle,
  aiExpiresAt,
  currency,
  supportMode = false,
  children,
}: LicenseProviderProps) {
  const router = useRouter()
  // El layout monta este componente con key={expiresAt}: al renovar, se reinicia.
  const [status, setStatus] = useState<LicenseStatus>(() => getLicenseStatus(expiresAt))
  const [isOpen, setIsOpen] = useState(() => !supportMode && (status === "pending" || status === "expired"))

  const requireLicense = useCallback(() => {
    if (supportMode || isLicenseActive(expiresAt)) return true
    setStatus(getLicenseStatus(expiresAt))
    setIsOpen(true)
    return false
  }, [expiresAt, supportMode])

  const [isAiOpen, setIsAiOpen] = useState(false)
  const hasAi = isLicenseActive(expiresAt) && isLicenseActive(aiExpiresAt)
  const aiPriceLabel = `${formatPrice(AI_PRICE[currency], currency)}/mes`
  const requireAi = useCallback(() => {
    if (!requireLicense()) return false
    if (isLicenseActive(aiExpiresAt)) return true
    setIsAiOpen(true)
    return false
  }, [aiExpiresAt, requireLicense])
  const aiWhatsapp = supportUrl(`Hola, quiero el plan de IA para mi Wootienda. Mi cuenta: ${email}`)

  const isPending = status === "pending"
  const blocked = !supportMode && (isPending || status === "expired")
  const title = isPending ? "Activa tu licencia" : "Tu licencia venció"
  const detail = isPending
    ? "Tu cuenta está creada, pero aún no tiene una licencia activa. Comunícate con soporte para activarla y empezar a publicar."
    : "Comunícate con soporte para renovar tu licencia. Mientras tanto no puedes crear ni editar, y tu tienda pública está oculta. Tu información sigue guardada."
  const whatsapp = supportUrl(
    `Hola, quiero ${isPending ? "activar" : "renovar"} mi licencia ${requestedCycle} de Wootienda. Mi cuenta: ${email}`
  )

  return (
    <LicenseContext.Provider value={{ expiresAt, requireLicense, hasAi, aiPriceLabel, requireAi }}>
      {blocked && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-2xl border border-destructive/20 bg-destructive/5 mb-6">
          <Lock className="size-5 text-destructive shrink-0" />
          <p className="flex-1 text-sm">
            <span className="font-semibold">{title}.</span> Tu panel está en modo de solo lectura.
          </p>
          <Button size="sm" asChild>
            <a href={whatsapp} target="_blank" rel="noreferrer">
              <MessageCircle className="size-4" />
              Contactar soporte
            </a>
          </Button>
        </div>
      )}

      {!supportMode && status === "expiring" && expiresAt && (
        <div className="flex items-center gap-3 p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 mb-6">
          <AlertTriangle className="size-5 text-amber-600 shrink-0" />
          <p className="flex-1 text-sm">
            Tu licencia vence el <span className="font-semibold">{formatDate(expiresAt)}</span> (
            {daysLeft(expiresAt) === 1 ? "queda 1 día" : `quedan ${daysLeft(expiresAt)} días`}).
          </p>
          <a href={whatsapp} target="_blank" rel="noreferrer" className="text-sm font-semibold text-primary hover:underline">
            Renovar
          </a>
        </div>
      )}

      {children}

      {isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="license-title"
            className="bg-card w-full max-w-md rounded-2xl border border-border shadow-2xl p-6 flex flex-col items-center text-center animate-in fade-in-50 zoom-in-95 duration-200 relative"
          >
            <button
              onClick={() => setIsOpen(false)}
              aria-label="Cerrar"
              className="absolute top-4 right-4 p-1.5 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
            >
              <X className="size-4" />
            </button>
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
              <Lock className="size-7" />
            </div>
            <h3 id="license-title" className="text-xl font-bold mb-2">{title}</h3>
            <p className="text-sm text-muted-foreground mb-6 leading-relaxed">{detail}</p>
            <div className="w-full space-y-3">
              <Button asChild className="w-full">
                <a href={whatsapp} target="_blank" rel="noreferrer">
                  <MessageCircle className="size-4" />
                  Contactar soporte por WhatsApp
                </a>
              </Button>
              <Button variant="outline" className="w-full" onClick={() => router.refresh()}>
                Ya me activaron, actualizar
              </Button>
            </div>
          </div>
        </div>
      )}

      {isAiOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-title"
            className="bg-card w-full max-w-md rounded-2xl border border-border shadow-2xl p-6 flex flex-col items-center text-center animate-in fade-in-50 zoom-in-95 duration-200 relative"
          >
            <button
              onClick={() => setIsAiOpen(false)}
              aria-label="Cerrar"
              className="absolute top-4 right-4 p-1.5 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
            >
              <X className="size-4" />
            </button>
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
              <Sparkles className="size-7" />
            </div>
            <h3 id="ai-title" className="text-xl font-bold mb-2">La IA es un plan adicional</h3>
            <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
              Las descripciones e imágenes con IA y la lectura de catálogos en PDF no están incluidas en tu plan Pro.
              Solicita el plan de IA con soporte para activarlas.
            </p>
            <p className="text-3xl font-extrabold tracking-tight mb-6">{aiPriceLabel}</p>
            <div className="w-full space-y-3">
              <Button asChild className="w-full">
                <a href={aiWhatsapp} target="_blank" rel="noreferrer">
                  <MessageCircle className="size-4" />
                  Solicitar plan de IA
                </a>
              </Button>
              <Button variant="outline" className="w-full" onClick={() => setIsAiOpen(false)}>
                Ahora no
              </Button>
            </div>
          </div>
        </div>
      )}
    </LicenseContext.Provider>
  )
}
