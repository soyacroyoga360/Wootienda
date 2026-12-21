import { DashboardSidebar } from "@/components/dashboard/sidebar"
import { LicenseProvider } from "@/components/dashboard/license-provider"
import { DashboardScopeProvider, SupportBanner } from "@/components/dashboard/dashboard-scope"
import { getDashboardScope } from "@/lib/dashboard-scope"
import { createAdminClient } from "@/lib/supabase/admin"
import { CYCLE_LABEL, parseCycle } from "@/lib/pricing"
import { getVisitorCurrency } from "@/lib/geo"

export const metadata = {
  title: {
    default: "Dashboard",
    template: "%s | Wootienda",
  },
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  let businessSlug = "cafe-sierra"
  let expiresAt: string | null = null
  let email = ""
  let requestedCycle = CYCLE_LABEL.monthly
  let isAdmin = false
  let aiExpiresAt: string | null = null
  let ownerId: string | null = null
  let support: Awaited<ReturnType<typeof getDashboardScope>>["support"] = null
  const currency = await getVisitorCurrency()
  try {
    const scope = await getDashboardScope()
    const { supabase, user } = scope
    if (user) {
      email = user.email || ""
      requestedCycle = CYCLE_LABEL[parseCycle(user.user_metadata?.billing_cycle)]
      isAdmin = scope.isAdmin
      ownerId = scope.ownerId
      support = scope.support

      // La licencia de otro usuario solo la lee el service role; aquí ya se
      // comprobó que quien mira es administrador.
      const licenseDb = support ? createAdminClient() : supabase
      const { data: license } = await licenseDb
        .from("licenses")
        .select("expires_at, ai_expires_at")
        .eq("user_id", ownerId)
        .maybeSingle()
      expiresAt = license?.expires_at ?? null
      aiExpiresAt = license?.ai_expires_at ?? null

      if (support) {
        businessSlug = support.slug
      } else {
        const { data: business } = await supabase
          .from("businesses")
          .select("slug")
          .eq("user_id", user.id)
          .maybeSingle()
        if (business?.slug) {
          businessSlug = business.slug
        }
      }
    }
  } catch (err) {
    console.error("Error fetching business slug in layout:", err)
  }

  const supportInfo = support ? { businessId: support.businessId, name: support.name, slug: support.slug } : null

  return (
    <DashboardScopeProvider value={{ ownerId, support: supportInfo }}>
      <div className="flex min-h-screen">
        <DashboardSidebar
          key={businessSlug}
          initialSlug={businessSlug}
          isAdmin={isAdmin}
          supportMode={Boolean(support)}
        />
        <main className="flex-1 overflow-y-auto">
          {supportInfo && <SupportBanner support={supportInfo} />}
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <LicenseProvider
              key={`${ownerId}-${expiresAt ?? "sin-licencia"}`}
              expiresAt={expiresAt}
              email={email}
              requestedCycle={requestedCycle}
              aiExpiresAt={aiExpiresAt}
              currency={currency}
              supportMode={Boolean(support)}
            >
              {children}
            </LicenseProvider>
          </div>
        </main>
      </div>
    </DashboardScopeProvider>
  )
}
