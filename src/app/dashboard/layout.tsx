import { DashboardSidebar } from "@/components/dashboard/sidebar"
import { LicenseProvider } from "@/components/dashboard/license-provider"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/admin"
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
  const currency = await getVisitorCurrency()
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      email = user.email || ""
      requestedCycle = CYCLE_LABEL[parseCycle(user.user_metadata?.billing_cycle)]
      isAdmin = isAdminEmail(user.email)

      const { data: license } = await supabase
        .from("licenses")
        .select("expires_at, ai_expires_at")
        .eq("user_id", user.id)
        .maybeSingle()
      expiresAt = license?.expires_at ?? null
      aiExpiresAt = license?.ai_expires_at ?? null

      const { data: business } = await supabase
        .from("businesses")
        .select("slug")
        .eq("user_id", user.id)
        .maybeSingle()
      if (business?.slug) {
        businessSlug = business.slug
      }
    }
  } catch (err) {
    console.error("Error fetching business slug in layout:", err)
  }

  return (
    <div className="flex min-h-screen">
      <DashboardSidebar initialSlug={businessSlug} isAdmin={isAdmin} />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <LicenseProvider key={expiresAt ?? "sin-licencia"} expiresAt={expiresAt} email={email} requestedCycle={requestedCycle} aiExpiresAt={aiExpiresAt} currency={currency}>
            {children}
          </LicenseProvider>
        </div>
      </main>
    </div>
  )
}

