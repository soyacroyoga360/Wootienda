import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ShieldCheck } from "lucide-react"
import { AdminPanel, type AdminUser } from "@/components/admin/admin-panel"
import { Logo } from "@/components/shared/logo"
import { getAdminUser } from "@/lib/admin"
import { parseCurrency, parseCycle } from "@/lib/pricing"
import { createAdminClient } from "@/lib/supabase/admin"

export const metadata = {
  title: "Administrador",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

const PAGE_SIZE = 1000

async function loadUsers(): Promise<AdminUser[]> {
  const db = createAdminClient()

  const authUsers = []
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: PAGE_SIZE })
    if (error) throw error
    authUsers.push(...data.users)
    if (data.users.length < PAGE_SIZE) break
  }

  const [businesses, licenses] = await Promise.all([
    db.from("businesses").select("id, user_id, business_name, slug, phone, whatsapp, currency"),
    db.from("licenses").select("user_id, expires_at, billing_cycle, ai_expires_at"),
  ])
  if (businesses.error) throw businesses.error
  if (licenses.error) throw licenses.error

  const businessByUser = new Map(businesses.data.map((b) => [b.user_id, b]))
  const licenseByUser = new Map(licenses.data.map((l) => [l.user_id, l]))

  return authUsers.map((user) => {
    const business = businessByUser.get(user.id)
    const license = licenseByUser.get(user.id)
    const metadata = user.user_metadata

    return {
      id: user.id,
      email: user.email ?? "",
      name: (metadata?.full_name as string) || business?.business_name || "Sin nombre",
      businessId: business?.id ?? null,
      businessName: business?.business_name ?? null,
      slug: business?.slug ?? null,
      currency: business ? parseCurrency(business.currency) : null,
      phone: business?.whatsapp || business?.phone || null,
      createdAt: user.created_at,
      expiresAt: license?.expires_at ?? null,
      cycle: license?.billing_cycle ?? null,
      aiExpiresAt: license?.ai_expires_at ?? null,
      requestedCycle: metadata?.billing_cycle ? parseCycle(metadata.billing_cycle) : null,
    }
  })
}

export default async function AdminPage() {
  // A quien no es administrador no se le revela que la página existe.
  if (!(await getAdminUser())) notFound()

  const users = await loadUsers()

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo variant="both" size="sm" href="/admin" />
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-4" />
            Volver a mi panel
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <ShieldCheck className="size-6 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Administrador</h1>
          </div>
          <p className="text-muted-foreground">Gestiona los usuarios y el tiempo de su plan Pro. El plan de IA se cobra aparte.</p>
        </div>

        <AdminPanel users={users} />
      </main>
    </>
  )
}
