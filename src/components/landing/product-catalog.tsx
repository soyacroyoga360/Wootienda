"use client"

import { useEffect, useMemo, useState } from "react"
import { ImageOff, LayoutGrid, MessageCircle, X } from "lucide-react"
import { CATEGORY_ICONS } from "@/lib/category-icons"
import { allIconOf, parseThemedIcon } from "@/lib/themed-icons"
import { ThemedIcon } from "@/components/themed-icon"
import { DragScroll } from "@/components/landing/drag-scroll"
import { formatProductPrice, type Currency } from "@/lib/pricing"

// Categorías que muestran trabajos realizados, no algo que se venda.
const SHOWCASE_CATEGORY = /clientes felices|nuestros pacientes|galer[ií]a|testimonios|resultados/i

export interface Product {
  id: string
  name: string
  description: string
  price: number
  compare_at_price?: number
  /** Solo si va en otra moneda que la de la tienda. */
  currency?: Currency | null
  image_url: string
  images?: string[]
  category: string
}

interface Tokens {
  text: string
  muted: string
  border: string
  surface: string
  fade: string
}

interface ProductCatalogProps {
  products: Product[]
  /** Ícono por nombre de categoría; las que no tengan usan la foto de un producto. */
  categoryIcons?: Record<string, string>
  /** Ícono vectorial por categoría (nombre de CATEGORY_ICONS o ícono de tema), si no tiene imagen propia. */
  categoryVectors?: Record<string, string>
  /** Orden elegido en el panel; las que no estén van después, en el orden del catálogo. */
  categoryOrder?: string[]
  primaryColor: string
  onPrimary: string
  whatsapp: string
  theme: string
  businessEmail: string | null
  businessName: string
  currency: Currency
  isFood: boolean
  /** Cómo se nombra lo publicado, en el buscador y en el mensaje de WhatsApp. */
  itemLabel: "servicio" | "producto"
  tokens: Tokens
  showSearch: boolean
}

const DISPLAY_FONT = { fontFamily: "var(--font-display), Georgia, serif" }

const isOnSale = (p: Product) => p.price > 0 && (p.compare_at_price ?? 0) > p.price

/** Sin precio se invita a preguntarlo; las galerías no muestran ninguno. */
function Price({ product, currency, tokens, className, accent, stacked }: {
  product: Product
  currency: Currency
  tokens: Tokens
  className: string
  /** Color del precio; en las fichas va el del negocio. */
  accent?: string
  /** El precio de antes arriba y el actual debajo, centrados. */
  stacked?: boolean
}) {
  if (product.price > 0) {
    const layout = stacked ? "flex flex-col-reverse items-center" : "flex flex-wrap items-baseline gap-x-2"
    return (
      <span className={`${layout} ${className}`}>
        <span className="font-bold" style={accent ? { color: accent } : undefined}>{formatProductPrice(product.price, product.currency, currency)}</span>
        {isOnSale(product) && (
          <s className="text-[.85em]" style={{ color: tokens.muted }}>
            <span className="sr-only">Antes </span>{formatProductPrice(product.compare_at_price!, product.currency, currency)}
          </s>
        )}
      </span>
    )
  }
  if (SHOWCASE_CATEGORY.test(product.category)) return null
  return <span className="block text-sm" style={{ color: tokens.muted }}>Consultar precio</span>
}

function Photo({ src, alt, tokens, className = "" }: { src: string; alt: string; tokens: Tokens; className?: string }) {
  if (!src) {
    return (
      <span className="w-full h-full flex items-center justify-center" style={{ background: tokens.surface }}>
        <ImageOff className="size-6" style={{ color: tokens.muted }} />
      </span>
    )
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={`w-full h-full object-cover ${className}`} />
}

/** Hoja inferior en móvil, ventana centrada en escritorio. */
function Sheet({ label, onClose, tokens, children }: {
  label: string
  onClose: () => void
  tokens: Tokens
  children: React.ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl"
        style={{ background: tokens.fade, color: tokens.text }}
      >
        <button
          type="button"
          autoFocus
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-3 right-3 z-10 size-11 rounded-full flex items-center justify-center bg-black/60 text-white cursor-pointer"
        >
          <X className="size-5" />
        </button>
        {children}
      </div>
    </div>
  )
}

/** Verde de WhatsApp, un poco más oscuro para que el texto blanco se lea bien. */
const WHATSAPP_GREEN = "#1f9e8c"

function ProductDetail({ product, currency, tokens, primaryColor, onPrimary, ctaLabel, whatsappHref, onRequest }: {
  product: Product
  currency: Currency
  tokens: Tokens
  primaryColor: string
  onPrimary: string
  ctaLabel: string
  /** Con WhatsApp el botón abre el chat con el mensaje listo; sin él, pide los datos. */
  whatsappHref?: string
  onRequest: () => void
}) {
  const photos = Array.from(new Set([product.image_url, ...(product.images ?? [])].filter(Boolean)))
  const [photo, setPhoto] = useState(photos[0] ?? "")
  // Los textos importados traen saltos de Windows y renglones vacíos de más.
  const description = product.description.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim()
  const ctaClass = "w-full h-[52px] rounded-xl text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer"

  return (
    <>
      <div className="aspect-square sm:aspect-[4/3] w-full">
        <Photo src={photo} alt={product.name} tokens={tokens} />
      </div>
      {photos.length > 1 && (
        <div className="px-5 sm:px-7 pt-4 overflow-x-auto">
          <div className="flex w-max mx-auto gap-2">
            {photos.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => setPhoto(src)}
                aria-label={`Ver foto ${i + 1}`}
                aria-pressed={src === photo}
                className="size-16 shrink-0 rounded-xl overflow-hidden cursor-pointer"
                style={{ border: `2px solid ${src === photo ? primaryColor : "transparent"}` }}
              >
                <Photo src={src} alt="" tokens={tokens} />
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="p-5 sm:p-7 text-center">
        <p className="text-sm" style={{ color: tokens.muted }}>{product.category}</p>
        <h3 className="mt-1 mb-2 text-[28px] leading-tight text-balance" style={DISPLAY_FONT}>{product.name}</h3>
        <Price product={product} currency={currency} tokens={tokens} accent={primaryColor} className="justify-center text-xl" />
        {description && (
          <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-line text-pretty" style={{ color: tokens.muted }}>{description}</p>
        )}
      </div>
      <div className="sticky bottom-0 px-5 sm:px-7 pb-5 pt-3" style={{ background: tokens.fade }}>
        {whatsappHref ? (
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={ctaClass} style={{ background: WHATSAPP_GREEN, color: "#ffffff" }}>
            <MessageCircle className="size-[18px]" />
            {ctaLabel}
          </a>
        ) : (
          <button type="button" onClick={onRequest} className={ctaClass} style={{ background: primaryColor, color: onPrimary }}>
            <MessageCircle className="size-[18px]" />
            {ctaLabel}
          </button>
        )}
      </div>
    </>
  )
}

/** Un color tan oscuro que, en la aureola, no se distinguiría del negro de las demás. */
function looksBlack(hex: string) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!m) return false
  const [r, g, b] = m.slice(1).map((c) => (parseInt(c, 16) / 255) ** 2.2)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.06
}

export function ProductCatalog({
  products,
  categoryIcons,
  categoryVectors,
  categoryOrder,
  primaryColor,
  onPrimary,
  whatsapp,
  theme,
  businessEmail,
  businessName,
  currency,
  isFood,
  itemLabel,
  tokens,
  showSearch,
}: ProductCatalogProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [detail, setDetail] = useState<Product | null>(null)
  const [requested, setRequested] = useState<Product | null>(null)
  const [customer, setCustomer] = useState({ name: "", phone: "", email: "" })

  const isDark = theme === "oscuro" || theme === "glassmorphism" || theme === "neon-glow"

  // Respeta el orden del catálogo; las galerías de trabajos cierran la página.
  const categories = useMemo(() => {
    const map = new Map<string, Product[]>()
    products.forEach((p) => map.set(p.category, [...(map.get(p.category) ?? []), p]))
    const list = Array.from(map, ([name, items]) => ({
      name,
      items,
      image: categoryIcons?.[name] || (categoryVectors?.[name] ? "" : items.find((p) => p.image_url)?.image_url || ""),
      vector: categoryIcons?.[name] ? undefined : CATEGORY_ICONS[categoryVectors?.[name] ?? ""]?.icon,
      themed: categoryIcons?.[name] ? null : parseThemedIcon(categoryVectors?.[name])?.id,
      showcase: SHOWCASE_CATEGORY.test(name),
    }))
    const rank = (name: string) => {
      const i = categoryOrder?.indexOf(name) ?? -1
      return i === -1 ? Number.MAX_SAFE_INTEGER : i
    }
    // sort es estable: sin orden elegido se mantiene el del catálogo.
    return list.sort((a, b) => Number(a.showcase) - Number(b.showcase) || rank(a.name) - rank(b.name))
  }, [products, categoryIcons, categoryVectors, categoryOrder])

  // "Todo" va siempre de primera y es la que está elegida al entrar. Sigue el estilo de los íconos de la tienda.
  const themedCategory = categories.map((c) => parseThemedIcon(c.themed)).find((icon) => icon !== null)
  const filters = [
    {
      key: null,
      label: "Todo",
      image: "",
      vector: LayoutGrid,
      themed: themedCategory ? allIconOf(themedCategory) : undefined,
    },
    ...categories.map((c) => ({ key: c.name, label: c.name, image: c.image, vector: c.vector, themed: c.themed })),
  ]

  // Con una marca casi negra, la categoría elegida se señala con un anillo por fuera.
  const darkBrand = looksBlack(primaryColor)
  const haloColor = darkBrand && isDark ? tokens.text : primaryColor

  const query = showSearch ? searchQuery.trim().toLowerCase() : ""
  const sections = categories
    .filter((c) => !selectedCategory || c.name === selectedCategory)
    .map((c) => ({
      ...c,
      items: c.items.filter((p) => !query || `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(query)),
    }))
    .filter((c) => c.items.length > 0)
  const services = sections.filter((c) => !c.showcase).flatMap((c) => c.items)
  const galleries = sections.filter((c) => c.showcase)

  const inputStyle: React.CSSProperties = {
    width: "100%",
    height: 48,
    padding: "0 16px",
    borderRadius: 12,
    border: `1px solid ${tokens.border}`,
    background: tokens.surface,
    color: tokens.text,
    // Menos de 16px hace que iPhone acerque la página al escribir.
    fontSize: 16,
    colorScheme: isDark ? "dark" : "light",
  }

  const handleLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!requested) return
    if (businessEmail) {
      // Sin await: si se espera, el navegador bloquea la ventana de WhatsApp.
      fetch("/api/emails/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          productId: requested.id,
          customerName: customer.name,
          customerPhone: customer.phone,
          customerEmail: customer.email,
        }),
      }).catch((err) => console.error("Error sending lead email:", err))
    }
    if (whatsapp) {
      const price = requested.price > 0 ? ` (${formatProductPrice(requested.price, requested.currency, currency)})` : ""
      const text = `Hola ${businessName}, mi nombre es ${customer.name} (Tel: ${customer.phone}). Me interesa: ${requested.name}${price}.`
      window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer")
    } else {
      alert("¡Solicitud recibida! El negocio se pondrá en contacto contigo.")
    }
    setCustomer({ name: "", phone: "", email: "" })
    setRequested(null)
  }

  const field = (key: keyof typeof customer, label: string, type: string, autoComplete: string, required: boolean) => (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      <input
        type={type}
        required={required}
        autoComplete={autoComplete}
        value={customer[key]}
        onChange={(e) => setCustomer((c) => ({ ...c, [key]: e.target.value }))}
        style={inputStyle}
      />
    </label>
  )

  return (
    <div className="pt-6">
      {showSearch && (
        <input
          type="search"
          autoFocus
          aria-label="Buscar en el catálogo"
          placeholder={isFood ? "Buscar en el menú" : `Buscar un ${itemLabel}`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="mb-6"
          style={inputStyle}
        />
      )}

      {categories.length > 1 && (
        <DragScroll className="-mx-4 md:mx-0">
          {/* En celular caben tres y un pedazo de la cuarta, para que se note que hay más */}
          <div className="flex w-max mx-auto md:gap-6 px-2 md:px-4 py-2">
            {filters.map((c) => {
              const active = selectedCategory === c.key
              return (
                <button
                  key={c.key ?? "__todo"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(c.key)}
                  className="w-[calc((100vw-1rem)/3.2)] md:w-36 flex flex-col items-center gap-2.5 cursor-pointer"
                >
                  <span
                    className="w-[88%] max-w-24 aspect-square md:size-24 rounded-full overflow-hidden block"
                    style={{ boxShadow: active && (!c.themed || darkBrand) ? `0 0 0 3px ${tokens.fade}, 0 0 0 6px ${haloColor}` : "none" }}
                  >
                    {c.themed ? (
                      <ThemedIcon id={c.themed} ring={active ? primaryColor : "#000"} className="size-full" />
                    ) : c.vector ? (
                      <span
                        className="size-full rounded-full flex items-center justify-center bg-white border-[6px]"
                        style={{ borderColor: primaryColor, color: primaryColor }}
                      >
                        <c.vector className="size-10 md:size-11" strokeWidth={2} aria-hidden="true" />
                      </span>
                    ) : (
                      <Photo src={c.image} alt="" tokens={tokens} />
                    )}
                  </span>
                  <span title={c.label} className={`w-full ${c.label.length > 18 ? "text-[11px]" : "text-xs"} md:text-sm font-semibold leading-tight tracking-tight text-center truncate`}>{c.label}</span>
                </button>
              )
            })}
          </div>
        </DragScroll>
      )}

      {/* En "Todo" se ven todos los servicios juntos; al tocar una, solo los suyos. */}
      {services.length > 0 && (
        <div className="mt-8 md:mt-12 grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-5">
          {services.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setDetail(p)}
              className="flex flex-col rounded-2xl overflow-hidden text-center cursor-pointer group transition-[transform,box-shadow] duration-300 hover:-translate-y-1 shadow-[0_6px_18px_rgba(0,0,0,.08)] hover:shadow-[0_12px_28px_rgba(0,0,0,.14)]"
              style={{ background: tokens.fade, border: `1px solid ${tokens.border}` }}
            >
              <span className="relative block w-full aspect-square overflow-hidden">
                <Photo src={p.image_url} alt="" tokens={tokens} className="transition-transform duration-500 group-hover:scale-105" />
                {isOnSale(p) && (
                  <span
                    className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-xs font-bold"
                    style={{ background: primaryColor, color: onPrimary }}
                  >
                    Oferta
                  </span>
                )}
              </span>
              <span className="flex flex-1 flex-col items-center px-3 pt-3 pb-4 md:px-4">
                <span className="text-xs md:text-[13px] truncate max-w-full" style={{ color: tokens.muted }}>{p.category}</span>
                {/* Siempre dos renglones, para que los precios queden alineados */}
                <span className="mt-1 mb-2 text-[15px] md:text-base font-semibold leading-snug line-clamp-2 min-h-[2lh]">{p.name}</span>
                <Price product={p} currency={currency} tokens={tokens} accent={primaryColor} stacked className="mt-auto text-base md:text-lg" />
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Las galerías de trabajos (Clientes felices) cierran la página con su nombre. */}
      {galleries.map((section) => (
        <section key={section.name} className="mt-12 md:mt-16">
          <h2 className="text-[32px] md:text-4xl leading-tight" style={DISPLAY_FONT}>{section.name}</h2>
          <div className="mt-4 grid grid-cols-3 md:grid-cols-5 gap-1.5 md:gap-3">
            {section.items.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-label={p.name}
                onClick={() => setDetail(p)}
                className="aspect-square rounded-lg md:rounded-xl overflow-hidden cursor-pointer group"
              >
                <Photo src={p.image_url} alt="" tokens={tokens} className="transition-transform duration-500 group-hover:scale-105" />
              </button>
            ))}
          </div>
        </section>
      ))}

      {sections.length === 0 && (
        <p className="py-20 text-center text-base" style={{ color: tokens.muted }}>
          {query ? `No encontramos nada para “${searchQuery.trim()}”.` : "Este catálogo aún no tiene publicaciones."}
        </p>
      )}

      {detail && (
        <Sheet label={detail.name} onClose={() => setDetail(null)} tokens={tokens}>
          <ProductDetail
            product={detail}
            currency={currency}
            tokens={tokens}
            primaryColor={primaryColor}
            onPrimary={onPrimary}
            ctaLabel={whatsapp ? `Contactar a ${businessName}` : isFood ? "Pedir" : "Consultar"}
            whatsappHref={
              whatsapp
                ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hola! Me interesa este ${itemLabel}: ${detail.name}. Muchas gracias!`)}`
                : undefined
            }
            onRequest={() => {
              setRequested(detail)
              setDetail(null)
            }}
          />
        </Sheet>
      )}

      {requested && (
        <Sheet label="Tus datos" onClose={() => setRequested(null)} tokens={tokens}>
          <form onSubmit={handleLeadSubmit} className="p-6 sm:p-7 flex flex-col gap-4">
            <div className="pr-12">
              <h3 className="text-[28px] leading-tight" style={DISPLAY_FONT}>Tus datos</h3>
              <p className="mt-1 text-[15px]" style={{ color: tokens.muted }}>{requested.name}</p>
            </div>
            {field("name", "Nombre", "text", "name", true)}
            {field("phone", "Teléfono o WhatsApp", "tel", "tel", true)}
            {field("email", "Correo (opcional)", "email", "email", false)}
            <button
              type="submit"
              className="mt-2 h-[52px] rounded-xl text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
              style={{ background: primaryColor, color: onPrimary }}
            >
              <MessageCircle className="size-[18px]" />
              {whatsapp ? "Continuar en WhatsApp" : "Enviar solicitud"}
            </button>
          </form>
        </Sheet>
      )}
    </div>
  )
}
