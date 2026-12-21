"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useLicense } from "@/components/dashboard/license-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ImagePlus, Loader2, Plus, Trash2, UploadCloud, UserRound, Users, X } from "lucide-react"
import { useDashboardScope } from "@/components/dashboard/dashboard-scope"

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024

interface MemberRow {
  id: string
  name: string
  role: string
  bio: string
  photoUrl: string
}

const textareaClass =
  "flex w-full rounded-xl border border-input bg-background px-4 py-3 text-sm transition-all duration-200 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary resize-y"

const newMember = (): MemberRow => ({ id: crypto.randomUUID(), name: "", role: "", bio: "", photoUrl: "" })

export default function TeamPage() {
  const supabase = createClient()
  // En modo soporte, el dueño es el cliente que atiende el administrador.
  const { ownerId } = useDashboardScope()
  const { requireLicense } = useLicense()
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [uploading, setUploading] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [businessId, setBusinessId] = useState<string | null>(null)
  const [rows, setRows] = useState<MemberRow[]>([])
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [photos, setPhotos] = useState<string[]>([])
  const [uploadingPhotos, setUploadingPhotos] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        setUserId(ownerId ?? user.id)

        const { data: business } = await supabase
          .from("businesses")
          .select("id, about_photos")
          .eq("user_id", ownerId ?? user.id)
          .maybeSingle()
        if (!business) return
        setBusinessId(business.id)
        setPhotos(business.about_photos ?? [])

        const { data: members, error } = await supabase
          .from("team_members")
          .select("id, name, role, bio, photo_url")
          .eq("business_id", business.id)
          .order("display_order", { ascending: true })
        if (error) throw error

        setRows(
          (members ?? []).map((m) => ({
            id: m.id,
            name: m.name,
            role: m.role ?? "",
            bio: m.bio ?? "",
            photoUrl: m.photo_url ?? "",
          }))
        )
        setSavedIds((members ?? []).map((m) => m.id))
      } catch (err) {
        console.error("Error loading team:", err)
        toast.error("Error al cargar el equipo")
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [supabase, ownerId])

  const update = (id: string, patch: Partial<MemberRow>) =>
    setRows((r) => r.map((row) => (row.id === id ? { ...row, ...patch } : row)))

  const move = (i: number, dir: -1 | 1) =>
    setRows((r) => {
      const j = i + dir
      if (j < 0 || j >= r.length) return r
      const next = [...r]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })

  const remove = (id: string) => setRows((r) => r.filter((row) => row.id !== id))

  const handleUpload = async (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file || !requireLicense()) return
    if (!userId) return toast.error("No se encontró tu sesión, recarga la página")
    if (!file.type.startsWith("image/")) return toast.error("Selecciona un archivo de imagen válido")
    if (file.size > MAX_UPLOAD_BYTES) return toast.error("La foto supera 2MB. Elige una más liviana.")

    setUploading(id)
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg"
      const path = `${userId}/team/${id}-${crypto.randomUUID().slice(0, 8)}.${ext}`
      const { error } = await supabase.storage
        .from("business-assets")
        .upload(path, file, { contentType: file.type, upsert: false })
      if (error) throw error
      const { data: { publicUrl } } = supabase.storage.from("business-assets").getPublicUrl(path)
      update(id, { photoUrl: publicUrl })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir la foto")
    } finally {
      setUploading(null)
    }
  }

  const handlePhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ""
    if (!files.length || !requireLicense()) return
    if (!userId) return toast.error("No se encontró tu sesión, recarga la página")
    const valid = files.filter((f) => f.type.startsWith("image/") && f.size <= MAX_UPLOAD_BYTES)
    if (valid.length < files.length) toast.error("Algunas fotos no son imágenes o superan 2MB y se omitieron.")

    setUploadingPhotos(true)
    try {
      for (const file of valid) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg"
        const path = `${userId}/gallery/${crypto.randomUUID()}.${ext}`
        const { error } = await supabase.storage
          .from("business-assets")
          .upload(path, file, { contentType: file.type, upsert: false })
        if (error) throw error
        const { data: { publicUrl } } = supabase.storage.from("business-assets").getPublicUrl(path)
        setPhotos((p) => [...p, publicUrl])
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir las fotos")
    } finally {
      setUploadingPhotos(false)
    }
  }

  const movePhoto = (i: number, dir: -1 | 1) =>
    setPhotos((p) => {
      const j = i + dir
      if (j < 0 || j >= p.length) return p
      const next = [...p]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })

  const handleSave = async () => {
    if (!requireLicense() || !businessId) return
    const cleaned = rows.map((r) => ({ ...r, name: r.name.trim(), role: r.role.trim(), bio: r.bio.trim() }))
    if (cleaned.some((r) => !r.name)) return toast.error("Cada persona necesita un nombre")

    setIsSaving(true)
    try {
      if (cleaned.length) {
        const { error } = await supabase.from("team_members").upsert(
          cleaned.map((r, i) => ({
            id: r.id,
            business_id: businessId,
            name: r.name,
            role: r.role || null,
            bio: r.bio || null,
            photo_url: r.photoUrl || null,
            display_order: i + 1,
          }))
        )
        if (error) throw error
      }

      const ids = cleaned.map((r) => r.id)
      const stale = savedIds.filter((id) => !ids.includes(id))
      if (stale.length) {
        const { error } = await supabase.from("team_members").delete().eq("business_id", businessId).in("id", stale)
        if (error) throw error
      }

      const { error: photosError } = await supabase.from("businesses").update({ about_photos: photos }).eq("id", businessId)
      if (photosError) throw photosError

      setSavedIds(ids)
      setRows(cleaned)
      toast.success("Equipo guardado. ¡Revisa tu página!")
    } catch (err) {
      console.error("Error saving team:", err)
      toast.error(`Error al guardar: ${err instanceof Error ? err.message : "intenta de nuevo"}`)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Users className="size-6 text-sky-600" />
            <h1 className="text-3xl font-bold tracking-tight">Equipo</h1>
          </div>
          <p className="text-muted-foreground">
            Las personas que aparecen en la sección Nosotros de tu página. Si es una sola, se muestra como “Quién soy”.
          </p>
        </div>
        <Button onClick={handleSave} disabled={isSaving || isLoading || uploadingPhotos} className="rounded-xl">
          {isSaving && <Loader2 className="size-4 animate-spin" />}
          Guardar cambios
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {rows.length === 0 && (
            <div className="bg-card rounded-2xl border border-border/50 p-8 text-center text-muted-foreground">
              Aún no has agregado a nadie. Sin equipo, Nosotros muestra la galería y la descripción de tu negocio.
            </div>
          )}

          {rows.map((row, i) => (
            <section key={row.id} className="bg-card rounded-2xl border border-border/50 p-4 md:p-6">
              <div className="flex flex-col sm:flex-row gap-5">
                <div className="flex sm:flex-col items-center gap-3 shrink-0">
                  <span className="w-28 aspect-[4/5] rounded-2xl overflow-hidden bg-secondary flex items-center justify-center">
                    {row.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={row.photoUrl} alt="" className="size-full object-cover" />
                    ) : (
                      <UserRound className="size-8 text-muted-foreground" />
                    )}
                  </span>
                  <label className="inline-flex items-center gap-2 min-h-11 px-3 rounded-xl border border-dashed border-border text-xs font-semibold cursor-pointer hover:border-primary/40">
                    {uploading === row.id ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
                    {row.photoUrl ? "Cambiar foto" : "Subir foto"}
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => handleUpload(row.id, e)} />
                  </label>
                  {row.photoUrl && (
                    <button
                      type="button"
                      onClick={() => update(row.id, { photoUrl: "" })}
                      className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 cursor-pointer"
                    >
                      Quitar foto
                    </button>
                  )}
                </div>

                <div className="flex-1 min-w-0 grid gap-4">
                  <div className="grid xl:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor={`name-${row.id}`}>Nombre</Label>
                      <Input
                        id={`name-${row.id}`}
                        value={row.name}
                        maxLength={120}
                        placeholder="Ej: Dra. Ana Pérez"
                        onChange={(e) => update(row.id, { name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`role-${row.id}`}>Cargo o especialidad</Label>
                      <Input
                        id={`role-${row.id}`}
                        value={row.role}
                        maxLength={120}
                        placeholder="Ej: Odontóloga estética"
                        onChange={(e) => update(row.id, { role: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`bio-${row.id}`}>Presentación</Label>
                    <textarea
                      id={`bio-${row.id}`}
                      rows={6}
                      value={row.bio}
                      placeholder="Cuenta quién es, su experiencia y cómo atiende. Deja una línea en blanco para separar párrafos."
                      className={textareaClass}
                      onChange={(e) => update(row.id, { bio: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex sm:flex-col gap-1 justify-end sm:justify-start">
                  <Button variant="outline" size="icon" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp className="size-4" />
                  </Button>
                  <Button variant="outline" size="icon" aria-label="Bajar" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown className="size-4" />
                  </Button>
                  <Button variant="outline" size="icon" aria-label="Quitar persona" onClick={() => remove(row.id)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </section>
          ))}

          <Button variant="outline" onClick={() => setRows((r) => [...r, newMember()])} className="rounded-xl min-h-12 border-dashed">
            <Plus className="size-4" />
            Agregar persona
          </Button>

          <section className="mt-6 bg-card rounded-2xl border border-border/50 p-4 md:p-6">
            <h2 className="text-lg font-semibold">Fotos de Nosotros</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Tu espacio, tu equipo trabajando, tus pacientes o clientes. Se muestran como galería en la sección Nosotros.
            </p>
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {photos.map((src, i) => (
                <div key={src} className="relative aspect-square rounded-xl overflow-hidden bg-secondary">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`Foto ${i + 1}`} className="size-full object-cover" />
                  <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1">
                    <span className="flex gap-1">
                      <button type="button" aria-label="Mover antes" disabled={i === 0} onClick={() => movePhoto(i, -1)} className="size-9 rounded-lg bg-white/90 text-black flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-default">
                        <ArrowLeft className="size-4" />
                      </button>
                      <button type="button" aria-label="Mover después" disabled={i === photos.length - 1} onClick={() => movePhoto(i, 1)} className="size-9 rounded-lg bg-white/90 text-black flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-default">
                        <ArrowRight className="size-4" />
                      </button>
                    </span>
                    <button type="button" aria-label="Quitar foto" onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))} className="size-9 rounded-lg bg-white/90 text-black flex items-center justify-center cursor-pointer">
                      <X className="size-4" />
                    </button>
                  </div>
                </div>
              ))}
              <label className="aspect-square rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-2 text-sm font-semibold text-muted-foreground cursor-pointer hover:border-primary/40">
                {uploadingPhotos ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
                {uploadingPhotos ? "Subiendo..." : "Agregar fotos"}
                <span className="text-xs font-normal">Cuadradas, máx. 2MB</span>
                <input type="file" accept="image/*" multiple className="sr-only" onChange={handlePhotos} disabled={uploadingPhotos} />
              </label>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
