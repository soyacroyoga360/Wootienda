"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Logo } from "@/components/shared/logo"
import { toast } from "sonner"
import { Lock, Loader2, ArrowLeft, KeyRound, Eye, EyeOff, Check, Circle } from "lucide-react"

const updatePasswordSchema = z
  .object({
    password: z.string().min(8, "La contraseña debe tener mínimo 8 caracteres"),
    confirmPassword: z.string().min(1, "Confirma tu contraseña"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  })

type UpdatePasswordForm = z.infer<typeof updatePasswordSchema>

export function UpdatePasswordForm({ tokenHash }: { tokenHash: string | null }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  // Con código en la URL se muestra el formulario y se canjea al guardar, así
  // los antivirus que abren enlaces no lo gastan.
  const [sessionActive, setSessionActive] = useState<boolean | null>(tokenHash ? true : null)
  const [verified, setVerified] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const supabase = createClient()

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<UpdatePasswordForm>({
    resolver: zodResolver(updatePasswordSchema),
  })

  const password = useWatch({ control, name: "password" }) ?? ""
  const confirm = useWatch({ control, name: "confirmPassword" }) ?? ""

  // Verificar que el usuario tenga una sesión válida (exchanged by the recovery link)
  useEffect(() => {
    if (tokenHash) return
    async function checkSession() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setSessionActive(false)
        toast.error("Acceso denegado", {
          description: "No tienes una sesión de recuperación válida. Solicita un nuevo enlace.",
        })
      } else {
        setSessionActive(true)
      }
    }
    checkSession()
  }, [supabase, tokenHash])

  async function onSubmit(data: UpdatePasswordForm) {
    setIsLoading(true)
    try {
      if (tokenHash && !verified) {
        const { error: linkError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" })
        if (linkError) {
          setSessionActive(false)
          return
        }
        setVerified(true)
      }

      const { error } = await supabase.auth.updateUser({
        password: data.password,
      })

      if (error) {
        toast.error("Error al actualizar contraseña", {
          description:
            error.code === "same_password"
              ? "La nueva contraseña debe ser distinta de la anterior."
              : error.code === "weak_password"
                ? "La contraseña es muy débil. Usa una más larga."
                : "No pudimos guardar el cambio. Intenta de nuevo.",
        })
        return
      }

      toast.success("Contraseña actualizada", {
        description: "Tu contraseña ha sido actualizada con éxito. Iniciando sesión...",
      })

      router.push("/dashboard")
      router.refresh()
    } catch {
      toast.error("Error inesperado. Intenta de nuevo.")
    } finally {
      setIsLoading(false)
    }
  }

  if (sessionActive === false) {
    return (
      <div className="w-full max-w-md mx-auto text-center py-12">
        <div className="w-16 h-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-6">
          <Lock className="size-7" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight mb-3">
          Enlace Inválido o Expirado
        </h2>
        <p className="text-muted-foreground mb-8 leading-relaxed">
          Tu enlace de recuperación ha expirado o no es válido. Por favor, solicita un nuevo enlace desde la pantalla de recuperación.
        </p>
        <Button variant="outline" asChild>
          <Link href="/reset-password">
            <ArrowLeft className="size-4" />
            Recuperar Contraseña
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="mb-6">
          <Logo variant="both" size="sm" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Nueva Contraseña
        </h1>
        <p className="text-muted-foreground">
          Ingresa tu nueva contraseña para restablecer tu cuenta
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="password">Nueva Contraseña</Label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              className="pl-10"
              {...register("password")}
            />
          </div>
          {errors.password && (
            <p className="text-sm text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirmar Nueva Contraseña</Label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repite tu contraseña"
              className="pl-10"
              {...register("confirmPassword")}
            />
          </div>
          {errors.confirmPassword && (
            <p className="text-sm text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          {showPassword ? "Ocultar contraseñas" : "Mostrar contraseñas"}
        </button>

        <ul className="space-y-1 text-sm" aria-live="polite">
          {[
            { ok: password.length >= 8, text: "Mínimo 8 caracteres" },
            { ok: confirm.length > 0 && password === confirm, text: "Las dos contraseñas coinciden" },
          ].map((rule) => (
            <li key={rule.text} className={`flex items-center gap-2 ${rule.ok ? "text-emerald-600" : "text-muted-foreground"}`}>
              {rule.ok ? <Check className="size-4" /> : <Circle className="size-4" />}
              {rule.text}
            </li>
          ))}
        </ul>

        <Button 
          type="submit" 
          className="w-full" 
          size="lg" 
          disabled={isLoading || sessionActive !== true}
        >
          {isLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <KeyRound className="size-4" />
          )}
          {isLoading ? "Actualizando contraseña..." : "Guardar contraseña"}
        </Button>
      </form>
    </div>
  )
}
