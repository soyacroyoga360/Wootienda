"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Ban, CalendarDays, ExternalLink, Headset, Loader2, Plus, Search } from "lucide-react"
import { extendLicense, restoreLicense, setLicenseDate, startSupport, suspendLicense, type ActionResult } from "@/app/admin/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatDate, getLicenseStatus, isLicenseActive, STATUS_LABEL, STATUS_STYLE, type LicenseStatus } from "@/lib/license"
import { CYCLE_LABEL, type BillingCycle, type Currency } from "@/lib/pricing"

export interface AdminUser {
  id: string
  email: string
  name: string
  businessId: string | null
  businessName: string | null
  slug: string | null
  currency: Currency | null
  phone: string | null
  createdAt: string
  expiresAt: string | null
  cycle: BillingCycle | null
  requestedCycle: BillingCycle | null
  aiExpiresAt: string | null
}

type Filter = "all" | LicenseStatus

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendientes" },
  { value: "expiring", label: "Por vencer" },
  { value: "expired", label: "Vencidas" },
  { value: "active", label: "Activas" },
]

const CURRENCY_FILTERS: { value: "all" | Currency; label: string }[] = [
  { value: "all", label: "Todas las monedas" },
  { value: "COP", label: "Pesos (COP)" },
  { value: "USD", label: "Dólares (USD)" },
]

// Primero lo que requiere atención.
const ORDER: Record<LicenseStatus, number> = { pending: 0, expiring: 1, expired: 2, active: 3 }

export function AdminPanel({ users }: { users: AdminUser[] }) {
  const [filter, setFilter] = useState<Filter>("all")
  const [currency, setCurrency] = useState<"all" | Currency>("all")
  const [query, setQuery] = useState("")

  const rows = users
    .map((user) => ({ user, status: getLicenseStatus(user.expiresAt) }))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.user.createdAt.localeCompare(a.user.createdAt))

  const term = query.trim().toLowerCase()
  const visible = rows.filter(
    ({ user, status }) =>
      (filter === "all" || status === filter) &&
      (currency === "all" || user.currency === currency) &&
      (!term ||
        [user.name, user.email, user.businessName, user.slug, user.phone].some((v) => v?.toLowerCase().includes(term)))
  )

  return (
    <div className="space-y-6">
      {/* Resumen y filtros */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            aria-pressed={filter === f.value}
            className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
              filter === f.value
                ? "border-primary bg-primary/5 shadow-sm"
                : "border-border/50 bg-card hover:border-primary/30"
            }`}
          >
            <span className="block text-sm text-muted-foreground mb-1">{f.label}</span>
            <span className="block text-3xl font-bold tracking-tight">
              {f.value === "all" ? rows.length : rows.filter((r) => r.status === f.value).length}
            </span>
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          aria-label="Buscar usuario"
          placeholder="Buscar por nombre, correo, tienda o teléfono"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por moneda">
        {CURRENCY_FILTERS.map((c) => (
          <button
            key={c.value}
            onClick={() => setCurrency(c.value)}
            aria-pressed={currency === c.value}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-all cursor-pointer ${
              currency === c.value
                ? "border-primary bg-primary/5 text-primary"
                : "border-border/50 bg-card text-muted-foreground hover:border-primary/30"
            }`}
          >
            {c.label}
            {c.value !== "all" && ` · ${users.filter((u) => u.currency === c.value).length}`}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="text-center text-muted-foreground py-16">No hay usuarios que coincidan.</p>
      ) : (
        <ol className="space-y-3">
          {visible.map(({ user, status }, i) => (
            <UserRow key={user.id} number={i + 1} user={user} status={status} />
          ))}
        </ol>
      )}
    </div>
  )
}

function UserRow({ number, user, status }: { number: number; user: AdminUser; status: LicenseStatus }) {
  const [isPending, startTransition] = useTransition()
  const [isPickingDate, setIsPickingDate] = useState(false)
  const [date, setDate] = useState("")

  const run = (action: () => Promise<ActionResult>, message: string) => {
    startTransition(async () => {
      try {
        const result = await action()
        if (!result.ok) {
          toast.error(result.error)
          return
        }
        setIsPickingDate(false)
        toast.success(`${user.name}: ${message}`, {
          description: result.expiresAt ? `Vencimiento: ${formatDate(result.expiresAt)}` : "Sin licencia",
          duration: 10_000,
          action: {
            label: "Deshacer",
            onClick: async () => {
              const undone = await restoreLicense(user.id, result.previous)
              if (undone.ok) toast.success("Cambio deshecho")
              else toast.error(undone.error)
            },
          },
        })
      } catch {
        toast.error("No se pudo guardar. Revisa tu conexión e intenta de nuevo.")
      }
    })
  }

  return (
    <li className="flex items-start gap-2 sm:gap-3">
      {/* Posición en la lista: el último número dice cuántas fichas hay. */}
      <span className="w-8 shrink-0 pt-5 text-right text-sm font-semibold leading-6 tabular-nums text-muted-foreground">
        {String(number).padStart(3, "0")}
      </span>
      <div className="flex-1 min-w-0 bg-card rounded-2xl border border-border/50 p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-semibold truncate">{user.name}</span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${STATUS_STYLE[status]}`}>
                {STATUS_LABEL[status]}
              </span>
              {user.currency && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold border border-border text-muted-foreground">
                  {user.currency}
                </span>
              )}
              {status === "pending" && user.requestedCycle && (
                <span className="text-xs font-semibold text-primary">Pidió plan {CYCLE_LABEL[user.requestedCycle]}</span>
              )}
            </div>
            <p className="text-sm text-muted-foreground truncate">
              {user.email}
              {user.phone && ` · ${user.phone}`}
            </p>
            <p className="text-sm text-muted-foreground">
              {user.expiresAt
                ? `${status === "expired" ? "Venció" : "Vence"} el ${formatDate(user.expiresAt)}`
                : "Sin licencia"}
              {user.cycle && ` · ${CYCLE_LABEL[user.cycle]}`}
              {` · IA: ${isLicenseActive(user.aiExpiresAt) ? "activa" : "sin plan"}`}
              {` · Registrado el ${formatDate(user.createdAt)}`}
            </p>
            {user.slug && (
              <Link
                href={`/${user.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-sm text-primary hover:underline mt-1"
              >
                /{user.slug}
                <ExternalLink className="size-3" />
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isPending && <Loader2 className="size-4 animate-spin text-primary" aria-label="Guardando" />}
            {user.businessId && (
              <Button
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await startSupport(user.businessId!)
                    if (result && !result.ok) toast.error(result.error)
                  })
                }
              >
                <Headset className="size-4" />
                Administrar tienda
              </Button>
            )}
            <Button size="sm" disabled={isPending} onClick={() => run(() => extendLicense(user.id, "monthly"), "+1 mes")}>
              <Plus className="size-4" />1 mes
            </Button>
            <Button size="sm" disabled={isPending} onClick={() => run(() => extendLicense(user.id, "annual"), "+1 año")}>
              <Plus className="size-4" />1 año
            </Button>
            <Button size="sm" variant="outline" disabled={isPending} onClick={() => setIsPickingDate(!isPickingDate)}>
              <CalendarDays className="size-4" />
              Fecha
            </Button>
            {(status === "active" || status === "expiring") && (
              <Button
                size="sm"
                variant="ghost"
                disabled={isPending}
                className="text-destructive"
                onClick={() => {
                  if (confirm(`¿Suspender la licencia de ${user.name}? Su tienda dejará de verse de inmediato.`)) {
                    run(() => suspendLicense(user.id), "licencia suspendida")
                  }
                }}
              >
                <Ban className="size-4" />
                Suspender
              </Button>
            )}
          </div>
        </div>

        {isPickingDate && (
          <form
            className="flex flex-wrap items-end gap-2 mt-4 pt-4 border-t border-border/40"
            onSubmit={(e) => {
              e.preventDefault()
              if (date) run(() => setLicenseDate(user.id, date), "fecha actualizada")
            }}
          >
            <label className="text-sm">
              <span className="block text-muted-foreground mb-1">Vence el</span>
              <Input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-auto" />
            </label>
            <Button size="sm" type="submit" disabled={isPending || !date}>
              Guardar fecha
            </Button>
          </form>
        )}
      </div>
    </li>
  )
}
