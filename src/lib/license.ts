export type LicenseStatus = "pending" | "active" | "expiring" | "expired"

export const EXPIRING_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000

export function getLicenseStatus(expiresAt: string | null | undefined): LicenseStatus {
  if (!expiresAt) return "pending"
  const remaining = new Date(expiresAt).getTime() - Date.now()
  if (remaining <= 0) return "expired"
  return remaining <= EXPIRING_DAYS * DAY_MS ? "expiring" : "active"
}

export function isLicenseActive(expiresAt: string | null | undefined) {
  const status = getLicenseStatus(expiresAt)
  return status === "active" || status === "expiring"
}

export function daysLeft(expiresAt: string) {
  return Math.ceil((new Date(expiresAt).getTime() - Date.now()) / DAY_MS)
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Bogota",
  })
}

export const STATUS_LABEL: Record<LicenseStatus, string> = {
  pending: "Pendiente",
  active: "Activa",
  expiring: "Por vencer",
  expired: "Vencida",
}

export const STATUS_STYLE: Record<LicenseStatus, string> = {
  pending: "bg-secondary text-muted-foreground border-border",
  active: "bg-success/10 text-success border-success/20",
  expiring: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  expired: "bg-destructive/10 text-destructive border-destructive/20",
}
