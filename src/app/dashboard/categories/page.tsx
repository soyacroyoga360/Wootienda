"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useLicense } from "@/components/dashboard/license-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { ArrowDown, ArrowUp, ImageOff, Loader2, Shapes, UploadCloud } from "lucide-react"
import { CATEGORY_ICONS } from "@/lib/category-icons"
import { ICON_GROUPS, parseThemedIcon, themedIconValue } from "@/lib/themed-icons"
import { ThemedIcon } from "@/components/themed-icon"
import { useDashboardScope } from "@/components/dashboard/dashboard-scope"

const MAX_UPLOAD_BYTES = 1024 * 1024

type Mode = "photo" | "vector" | "image"

const GENERAL_GROUP = "Generales"

const isKnownIcon = (icon?: string | null): icon is string => !!icon && (icon in CATEGORY_ICONS || !!parseThemedIcon(icon))

interface CategoryRow {
  /** Nombre con el que llegó, para renombrar los productos que lo usan. */
  original: string
  name: string
  count: number
  mode: Mode
  icon: string
  imageUrl: string
  /** Foto del primer producto, para la opción "Foto de un servicio". */
  productPhoto: string
}

function slugify(name: string) {
  return (
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 100) || "categoria"
  )
}

export default function CategoriesPage() {
  const supabase = createClient()
  // En modo soporte, el dueño es el cliente que atiende el administrador.
  const { ownerId } = useDashboardScope()
  const { requireLicense } = useLicense()
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [uploading, setUploading] = useState<number | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [businessId, setBusinessId] = useState<string | null>(null)
  const [primaryColor, setPrimaryColor] = useState("#EE1D6D")
  const [rows, setRows] = useState<CategoryRow[]>([])
  const [savedSlugs, setSavedSlugs] = useState<string[]>([])
  const [openPicker, setOpenPicker] = useState<number | null>(null)
  const [iconGroup, setIconGroup] = useState(GENERAL_GROUP)

  useEffect(() => {
    async function load() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        setUserId(ownerId ?? user.id)

        const { data: business } = await supabase
          .from("businesses")
          .select("id, primary_color")
          .eq("user_id", ownerId ?? user.id)
          .maybeSingle()
        if (!business) return
        setBusinessId(business.id)
        setPrimaryColor(business.primary_color || "#EE1D6D")

        const [{ data: products }, { data: saved }] = await Promise.all([
          supabase
            .from("products")
            .select("category, image_url")
            .eq("business_id", business.id)
            .order("display_order", { ascending: true }),
          supabase
            .from("product_categories")
            .select("name, slug, icon, custom_icon_url, display_order")
            .eq("business_id", business.id)
            .order("display_order", { ascending: true }),
        ])

        // Categorías que usan los productos, en el orden del catálogo.
        const used = new Map<string, { count: number; photo: string }>()
        products?.forEach((p) => {
          const name = p.category?.trim()
          if (!name) return
          const entry = used.get(name) ?? { count: 0, photo: "" }
          used.set(name, { count: entry.count + 1, photo: entry.photo || p.image_url || "" })
        })

        const savedNames = (saved ?? []).map((c) => c.name)
        const names = [...savedNames.filter((n) => used.has(n)), ...[...used.keys()].filter((n) => !savedNames.includes(n))]

        setRows(
          names.map((name) => {
            const s = saved?.find((c) => c.name === name)
            const mode: Mode = s?.custom_icon_url ? "image" : isKnownIcon(s?.icon) ? "vector" : "photo"
            return {
              original: name,
              name,
              count: used.get(name)?.count ?? 0,
              mode,
              icon: isKnownIcon(s?.icon) ? s.icon : "Sparkles",
              imageUrl: s?.custom_icon_url ?? "",
              productPhoto: used.get(name)?.photo ?? "",
            }
          })
        )
        setSavedSlugs((saved ?? []).map((c) => c.slug))
      } catch (err) {
        console.error("Error loading categories:", err)
        toast.error("Error al cargar las categorías")
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [supabase, ownerId])

  const update = (i: number, patch: Partial<CategoryRow>) =>
    setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)))

  // Abre el selector en el grupo del ícono que la categoría ya tiene.
  const openIcons = (i: number) => {
    setIconGroup(parseThemedIcon(rows[i].icon)?.group ?? GENERAL_GROUP)
    setOpenPicker(i)
  }

  const move = (i: number, dir: -1 | 1) =>
    setRows((r) => {
      const j = i + dir
      if (j < 0 || j >= r.length) return r
      const next = [...r]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })

  const handleUpload = async (i: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file || !requireLicense()) return
    if (!userId) return toast.error("No se encontró tu sesión, recarga la página")
    if (!file.type.startsWith("image/")) return toast.error("Selecciona un archivo de imagen válido")
    if (file.size > MAX_UPLOAD_BYTES) return toast.error("La imagen supera 1MB. Elige una más liviana.")

    setUploading(i)
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg"
      const path = `${userId}/categories/${slugify(rows[i].name)}-${Date.now()}.${ext}`
      const { error } = await supabase.storage
        .from("business-assets")
        .upload(path, file, { contentType: file.type, upsert: false })
      if (error) throw error
      const { data: { publicUrl } } = supabase.storage.from("business-assets").getPublicUrl(path)
      update(i, { imageUrl: publicUrl, mode: "image" })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir la imagen")
    } finally {
      setUploading(null)
    }
  }

  const handleSave = async () => {
    if (!requireLicense() || !businessId) return
    const cleaned = rows.map((r) => ({ ...r, name: r.name.trim() }))
    if (cleaned.some((r) => !r.name)) return toast.error("Ninguna categoría puede quedar sin nombre")
    const slugs = cleaned.map((r) => slugify(r.name))
    if (new Set(slugs).size !== slugs.length) return toast.error("Hay dos categorías con el mismo nombre")
    if (cleaned.some((r) => r.mode === "image" && !r.imageUrl)) return toast.error("Sube la imagen o elige otra opción")

    setIsSaving(true)
    try {
      // Renombrar también los productos que usan la categoría.
      for (const r of cleaned) {
        if (r.name === r.original) continue
        const { error } = await supabase
          .from("products")
          .update({ category: r.name })
          .eq("business_id", businessId)
          .eq("category", r.original)
        if (error) throw error
      }

      const { error: upsertError } = await supabase.from("product_categories").upsert(
        cleaned.map((r, i) => ({
          business_id: businessId,
          name: r.name,
          slug: slugs[i],
          icon: r.mode === "vector" ? r.icon : null,
          custom_icon_url: r.mode === "image" ? r.imageUrl : null,
          display_order: i + 1,
        })),
        { onConflict: "business_id,slug" }
      )
      if (upsertError) throw upsertError

      const stale = savedSlugs.filter((s) => !slugs.includes(s))
      if (stale.length) {
        const { error } = await supabase
          .from("product_categories")
          .delete()
          .eq("business_id", businessId)
          .in("slug", stale)
        if (error) throw error
      }

      setSavedSlugs(slugs)
      setRows(cleaned.map((r) => ({ ...r, original: r.name })))
      toast.success("Categorías guardadas. ¡Revisa tu página!")
    } catch (err) {
      console.error("Error saving categories:", err)
      toast.error(`Error al guardar: ${err instanceof Error ? err.message : "intenta de nuevo"}`)
    } finally {
      setIsSaving(false)
    }
  }

  const circle = (row: CategoryRow) => {
    const Vector = CATEGORY_ICONS[row.icon]?.icon
    const themed = parseThemedIcon(row.icon)
    const src = row.mode === "image" ? row.imageUrl : row.mode === "photo" ? row.productPhoto : ""
    return (
      <span className="size-16 shrink-0 rounded-full overflow-hidden flex items-center justify-center bg-secondary">
        {row.mode === "vector" && themed ? (
          <ThemedIcon icon={themed} brandColor={primaryColor} className="size-full" />
        ) : row.mode === "vector" && Vector ? (
          <span
            className="size-full rounded-full flex items-center justify-center bg-white border-4"
            style={{ borderColor: primaryColor, color: primaryColor }}
          >
            <Vector className="size-7" strokeWidth={2} />
          </span>
        ) : src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="size-full object-cover" />
        ) : (
          <ImageOff className="size-5 text-muted-foreground" />
        )}
      </span>
    )
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Shapes className="size-6 text-violet-600" />
            <h1 className="text-3xl font-bold tracking-tight">Categorías</h1>
          </div>
          <p className="text-muted-foreground">
            Ordena tus categorías y elige qué se ve en cada círculo de tu página.
          </p>
        </div>
        <Button onClick={handleSave} disabled={isSaving || isLoading || rows.length === 0} className="rounded-xl">
          {isSaving && <Loader2 className="size-4 animate-spin" />}
          Guardar cambios
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : rows.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border/50 p-8 text-center text-muted-foreground">
          Aún no tienes categorías. Asigna una categoría a tus productos y aparecerá aquí.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {rows.map((row, i) => {
            const themed = parseThemedIcon(row.icon)
            return (
            <section key={row.original} className="bg-card rounded-2xl border border-border/50 p-4 md:p-6">
              <div className="flex items-center gap-4">
                {circle(row)}
                <div className="flex-1 min-w-0">
                  <Input
                    aria-label="Nombre de la categoría"
                    value={row.name}
                    maxLength={100}
                    onChange={(e) => update(i, { name: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground mt-1.5">
                    {row.count} producto{row.count === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  <Button variant="outline" size="icon" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp className="size-4" />
                  </Button>
                  <Button variant="outline" size="icon" aria-label="Bajar" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown className="size-4" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4" role="radiogroup" aria-label="Qué mostrar en el círculo">
                {([
                  ["photo", "Foto de un producto"],
                  ["vector", "Ícono"],
                  ["image", "Imagen propia"],
                ] as const).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={row.mode === mode}
                    onClick={() => {
                      update(i, { mode })
                      if (mode === "vector") openIcons(i)
                      else setOpenPicker(null)
                    }}
                    className={`min-h-11 px-2 rounded-xl border-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      row.mode === mode ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {row.mode === "vector" && (
                <div className="mt-4">
                  {openPicker === i ? (
                    <>
                    <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Temas de íconos">
                      {[GENERAL_GROUP, ...ICON_GROUPS.map((g) => g.label)].map((label) => (
                        <button
                          key={label}
                          type="button"
                          aria-pressed={iconGroup === label}
                          onClick={() => setIconGroup(label)}
                          className={`min-h-9 px-3 rounded-full border text-xs font-semibold cursor-pointer ${
                            iconGroup === label ? "border-primary bg-primary/10" : "border-border hover:border-primary/30"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {ICON_GROUPS.filter((g) => g.label === iconGroup).map((g) => (
                      <div key={g.label} className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                        {Object.entries(g.icons).map(([key, label]) => {
                          const id = `${g.theme}/${key}`
                          const brandRing = themed?.brandRing ?? false
                          return (
                            <button
                              key={id}
                              type="button"
                              aria-pressed={themed?.id === id}
                              onClick={() => update(i, { icon: themedIconValue(id, brandRing) })}
                              className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1.5 text-[11px] font-medium leading-tight text-center cursor-pointer ${
                                themed?.id === id ? "border-primary bg-primary/10" : "border-border hover:border-primary/30"
                              }`}
                            >
                              <ThemedIcon icon={{ id, brandRing }} brandColor={primaryColor} className="size-14" />
                              {label}
                            </button>
                          )
                        })}
                      </div>
                    ))}
                    {iconGroup === GENERAL_GROUP && (
                    <div className="grid grid-cols-6 sm:grid-cols-10 gap-2">
                      {Object.entries(CATEGORY_ICONS).map(([key, { icon: Icon, label }]) => (
                        <button
                          key={key}
                          type="button"
                          title={label}
                          aria-label={label}
                          aria-pressed={row.icon === key}
                          onClick={() => update(i, { icon: key })}
                          className={`aspect-square rounded-xl border-2 flex items-center justify-center cursor-pointer ${
                            row.icon === key ? "border-primary bg-primary/10" : "border-border hover:border-primary/30"
                          }`}
                        >
                          <Icon className="size-5" strokeWidth={1.5} />
                        </button>
                      ))}
                    </div>
                    )}
                    </>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => openIcons(i)}>
                      Cambiar ícono
                    </Button>
                  )}
                  {themed ? (
                    <div className="flex flex-wrap items-center gap-2 mt-3 text-xs" role="radiogroup" aria-label="Color de la aureola">
                      <span className="text-muted-foreground">Aureola:</span>
                      {([[false, "Negra", "#000"], [true, "Color de tu marca", primaryColor]] as const).map(([brand, label, color]) => (
                        <button
                          key={label}
                          type="button"
                          role="radio"
                          aria-checked={themed.brandRing === brand}
                          onClick={() => update(i, { icon: themedIconValue(themed.id, brand) })}
                          className={`min-h-9 px-3 rounded-full border inline-flex items-center gap-2 font-semibold cursor-pointer ${
                            themed.brandRing === brand ? "border-primary bg-primary/10" : "border-border hover:border-primary/30"
                          }`}
                        >
                          <span className="size-3.5 rounded-full" style={{ background: color }} />
                          {label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-2">Se pinta con el color de tu marca.</p>
                  )}
                </div>
              )}

              {row.mode === "image" && (
                <label className="mt-4 inline-flex items-center gap-2 min-h-11 px-4 rounded-xl border border-dashed border-border text-sm font-semibold cursor-pointer hover:border-primary/40">
                  {uploading === i ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
                  {row.imageUrl ? "Cambiar imagen" : "Subir imagen"} (cuadrada, máx. 1MB)
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => handleUpload(i, e)} />
                </label>
              )}
            </section>
            )
          })}
        </div>
      )}
    </>
  )
}
