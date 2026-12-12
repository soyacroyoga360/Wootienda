import { RegisterForm } from "@/components/auth/register-form"
import { getVisitorCurrency } from "@/lib/geo"
import { parseCycle } from "@/lib/pricing"

export const metadata = {
  title: "Crear cuenta",
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ ciclo?: string; pais?: string }>
}) {
  const { ciclo, pais } = await searchParams
  const currency = await getVisitorCurrency(pais)

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-16">
      <RegisterForm currency={currency} initialCycle={parseCycle(ciclo)} />
    </main>
  )
}
