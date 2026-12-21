"use server"

import { addMonths } from "date-fns"
import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"
import { getAdminUser } from "@/lib/admin"
import { createAdminClient } from "@/lib/supabase/admin"
import type { BillingCycle } from "@/lib/pricing"
import { SUPPORT_COOKIE } from "@/lib/dashboard-scope"

export interface LicenseSnapshot {
  expiresAt: string | null
  cycle: BillingCycle | null
}

export type ActionResult =
  | { ok: true; previous: LicenseSnapshot; expiresAt: string | null }
  | { ok: false; error: string }

const userIdSchema = z.uuid()
const cycleSchema = z.enum(["monthly", "annual"])
const dateSchema = z.iso.date()

/** Toda acción vuelve a comprobar que quien llama es administrador. */
async function updateLicense(
  userId: string,
  next: (current: LicenseSnapshot) => LicenseSnapshot
): Promise<ActionResult> {
  const admin = await getAdminUser()
  if (!admin) return { ok: false, error: "No tienes permiso para hacer esto" }
  if (!userIdSchema.safeParse(userId).success) return { ok: false, error: "Usuario no válido" }

  const db = createAdminClient()
  const { data, error: readError } = await db
    .from("licenses")
    .select("expires_at, billing_cycle")
    .eq("user_id", userId)
    .maybeSingle()
  if (readError) return { ok: false, error: readError.message }

  const previous: LicenseSnapshot = {
    expiresAt: data?.expires_at ?? null,
    cycle: data?.billing_cycle ?? null,
  }
  const value = next(previous)

  const { error } = await db.from("licenses").upsert({
    user_id: userId,
    expires_at: value.expiresAt,
    billing_cycle: value.cycle,
    updated_by: admin.email,
    updated_at: new Date().toISOString(),
  })
  if (error) return { ok: false, error: error.message }

  revalidatePath("/admin")
  return { ok: true, previous, expiresAt: value.expiresAt }
}

/** Suma un mes o un año desde el vencimiento actual, o desde hoy si ya venció. */
export async function extendLicense(userId: string, cycle: BillingCycle) {
  if (!cycleSchema.safeParse(cycle).success) return { ok: false as const, error: "Plan no válido" }

  return updateLicense(userId, (current) => {
    const now = new Date()
    const currentEnd = current.expiresAt ? new Date(current.expiresAt) : now
    const start = currentEnd > now ? currentEnd : now
    return { expiresAt: addMonths(start, cycle === "annual" ? 12 : 1).toISOString(), cycle }
  })
}

/** Fija el vencimiento al final del día elegido (hora de Colombia). */
export async function setLicenseDate(userId: string, date: string) {
  if (!dateSchema.safeParse(date).success) return { ok: false as const, error: "Fecha no válida" }

  return updateLicense(userId, (current) => ({
    expiresAt: new Date(`${date}T23:59:59-05:00`).toISOString(),
    cycle: current.cycle,
  }))
}

export async function suspendLicense(userId: string) {
  return updateLicense(userId, (current) => ({
    expiresAt: new Date().toISOString(),
    cycle: current.cycle,
  }))
}

export async function restoreLicense(userId: string, snapshot: LicenseSnapshot) {
  const valid = z
    .object({ expiresAt: z.iso.datetime({ offset: true }).nullable(), cycle: cycleSchema.nullable() })
    .safeParse(snapshot)
  if (!valid.success) return { ok: false as const, error: "No se pudo deshacer" }

  return updateLicense(userId, () => valid.data)
}

/** Abre el panel de un cliente en modo soporte, sin usar su contraseña. */
export async function startSupport(businessId: string) {
  const admin = await getAdminUser()
  if (!admin) return { ok: false as const, error: "No tienes permiso para hacer esto" }
  if (!userIdSchema.safeParse(businessId).success) return { ok: false as const, error: "Tienda no válida" }

  const { data } = await createAdminClient().from("businesses").select("id").eq("id", businessId).maybeSingle()
  if (!data) return { ok: false as const, error: "Esa tienda no existe" }

  ;(await cookies()).set(SUPPORT_COOKIE, businessId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  })
  redirect("/dashboard")
}

/** Vuelve al propio panel. */
export async function stopSupport() {
  ;(await cookies()).delete(SUPPORT_COOKIE)
  redirect("/admin")
}
