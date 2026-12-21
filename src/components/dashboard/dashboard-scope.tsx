"use client"

import { createContext, useContext, useTransition } from "react"
import { ExternalLink, Headset, Loader2, LogOut } from "lucide-react"
import { stopSupport } from "@/app/admin/actions"

export interface SupportInfo {
  businessId: string
  name: string
  slug: string
}

interface DashboardScope {
  /** Dueño de la tienda que muestra el panel: el usuario, o el cliente en modo soporte. */
  ownerId: string | null
  support: SupportInfo | null
}

const ScopeContext = createContext<DashboardScope>({ ownerId: null, support: null })

export function DashboardScopeProvider({ value, children }: { value: DashboardScope; children: React.ReactNode }) {
  return <ScopeContext.Provider value={value}>{children}</ScopeContext.Provider>
}

export function useDashboardScope() {
  return useContext(ScopeContext)
}

/** Franja fija que recuerda al administrador de quién es la tienda que edita. */
export function SupportBanner({ support }: { support: SupportInfo }) {
  const [isPending, startTransition] = useTransition()
  return (
    <div className="sticky top-0 z-40 bg-amber-400 text-amber-950">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 min-h-12 py-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <Headset className="size-4 shrink-0" />
        <p className="flex-1 min-w-0">
          <strong>Modo soporte:</strong> estás editando la tienda de <strong>{support.name}</strong>. Los cambios quedan registrados a tu nombre.
        </p>
        <a
          href={`/${support.slug}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 min-h-9 font-semibold underline underline-offset-4"
        >
          Ver tienda
          <ExternalLink className="size-3.5" />
        </a>
        <button
          type="button"
          disabled={isPending}
          onClick={() => startTransition(() => stopSupport())}
          className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg bg-amber-950 text-amber-50 font-semibold cursor-pointer disabled:opacity-60"
        >
          {isPending ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
          Salir del modo soporte
        </button>
      </div>
    </div>
  )
}
