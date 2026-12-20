import { UpdatePasswordForm } from "@/components/auth/update-password-form"

export const metadata = {
  title: "Nueva contraseña",
  description: "Crea una nueva contraseña segura para tu cuenta",
  // El enlace lleva un código de un solo uso: que no viaje como referencia.
  referrer: "no-referrer" as const,
}

export default async function UpdatePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string | string[] }>
}) {
  const { token_hash } = await searchParams
  return (
    <main className="flex-1 flex items-center justify-center px-4 py-16">
      <UpdatePasswordForm tokenHash={typeof token_hash === "string" ? token_hash : null} />
    </main>
  )
}
