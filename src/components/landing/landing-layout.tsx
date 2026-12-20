"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import Image from "next/image"
import { ProductCatalog, type Product } from "./product-catalog"
import type { ReviewData, GoogleRatingData } from "./reviews-section"
import {
  MapPin,
  Globe,
  Clock,
  Phone,
  Mail,
  ExternalLink,
  MessageCircle,
  Star,
  Search,
} from "lucide-react"

// lucide-react no longer ships brand/social logos — inlined as plain SVGs.
function IconFacebook({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z" />
    </svg>
  )
}

function IconInstagram({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  )
}

function IconYoutube({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.108C19.522 3.5 12 3.5 12 3.5s-7.522 0-9.388.555A3.002 3.002 0 0 0 .502 6.163C0 8.07 0 12 0 12s0 3.93.502 5.837a3.003 3.003 0 0 0 2.11 2.108C4.478 20.5 12 20.5 12 20.5s7.522 0 9.388-.555a3.002 3.002 0 0 0 2.11-2.108C24 15.93 24 12 24 12s0-3.93-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  )
}

export interface BusinessDetails {
  id: string
  name: string
  description: string
  /** Frase corta para la portada; sin ella se usa la descripción. */
  tagline?: string
  banner_url: string
  logo_url: string | null
  phone: string
  email: string
  whatsapp: string
  website: string
  address: string
  city: string
  country: string
  schedule: string
  socials: {
    instagram: string
    facebook: string
    twitter: string
    youtube?: string
    telegram?: string
  }
  /** Plantilla elegida (ver src/lib/store-templates.ts); sin ella se usa la sugerida. */
  template?: string | null
  theme: string
  typography: string
  primary_color: string
  category: string
  products: Product[]
  categoryIcons?: Record<string, string>
  categoryVectors?: Record<string, string>
  categoryOrder?: string[]
  reviews: ReviewData[]
  googleRating: GoogleRatingData | null
}

interface LandingLayoutProps {
  business: BusinessDetails
}

/**
 * Tokens por tema. Todo el layout nuevo se pinta con estos valores en vez de
 * cadenas de clases por tema — así agregar un tema es agregar un objeto.
 *
 * fade -> color sólido equivalente al fondo, para barras y ventanas
 * veil -> velo sobre la foto de portada en móvil, para que el texto se lea
 */
type ThemeTokens = {
  bg: string
  fade: string
  text: string
  muted: string
  border: string
  veil: string
  surface: string
}

function getThemeTokens(theme: string, primary: string): ThemeTokens {
  switch (theme) {
    case "oscuro":
      return {
        bg: "#0d0d0e",
        fade: "#0d0d0e",
        text: "#ffffff",
        muted: "rgba(255,255,255,.68)",
        border: "rgba(255,255,255,.10)",
        veil: "rgba(0,0,0,.68)",
        surface: "rgba(255,255,255,.04)",
      }
    case "glassmorphism":
      return {
        bg: "linear-gradient(160deg,#0f172a 0%,#1e1b4b 55%,#311042 100%)",
        fade: "#1b1340",
        text: "#ffffff",
        muted: "rgba(255,255,255,.72)",
        border: "rgba(255,255,255,.15)",
        veil: "rgba(0,0,0,.68)",
        surface: "rgba(255,255,255,.08)",
      }
    case "neon-glow":
      return {
        bg: "#030303",
        fade: "#030303",
        text: "#ffffff",
        muted: "rgba(255,255,255,.62)",
        border: `${primary}33`,
        veil: "rgba(0,0,0,.68)",
        surface: "#09090b",
      }
    case "gradient-mesh":
      return {
        bg: "linear-gradient(160deg,#eef2ff 0%,#f5ecff 55%,#fdeaf4 100%)",
        fade: "#f6effc",
        text: "#1b1626",
        muted: "#655d75",
        border: "#e6dcf2",
        veil: "rgba(246,239,252,.82)",
        surface: "rgba(255,255,255,.65)",
      }
    default: // claro
      return {
        bg: "#ffffff",
        fade: "#ffffff",
        text: "#1b1917",
        muted: "#6f6862",
        border: "#e7e2db",
        veil: "rgba(255,255,255,.8)",
        surface: "#f6f4f1",
      }
  }
}

/** Blanco o casi negro, lo que se lea mejor sobre el color del negocio. */
function readableOn(hex: string): string {
  let clean = hex.replace("#", "")
  if (clean.length === 3) clean = clean.split("").map((c) => c + c).join("")
  if (!/^[0-9a-f]{6}$/i.test(clean)) return "#ffffff"
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(clean.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return 1.05 / (luminance + 0.05) >= 3 ? "#ffffff" : "#1b1917"
}

function socialHref(value: string, base: string) {
  if (!value) return ""
  return value.startsWith("http") ? value : `${base}${value.replace("@", "")}`
}

type View = "portal" | "catalog" | "info"

const VIEW_BY_HASH: Record<string, View> = { "#servicios": "catalog", "#informacion": "info" }

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange)
  return () => window.removeEventListener("hashchange", onChange)
}

/** La vista vive en la URL: se puede compartir y el botón atrás funciona. */
function useView(): View {
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash, () => "")
  const view = VIEW_BY_HASH[hash] ?? "portal"
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view])
  return view
}

/** Cinco estrellas con medias: 4.5 se ve como cuatro y media. */
function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${rating.toFixed(1)} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((s) => {
        const fill = Math.min(1, Math.max(0, rating - (s - 1)))
        // Redondeo a medias: 0.25–0.74 es media estrella.
        const pct = fill >= 0.75 ? 100 : fill >= 0.25 ? 50 : 0
        return (
          <span key={s} className="relative size-3.5">
            <Star className="absolute inset-0 size-3.5 fill-transparent opacity-30" />
            {pct > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${pct}%` }}>
                <Star className="size-3.5 fill-amber-400 text-amber-400" />
              </span>
            )}
          </span>
        )
      })}
    </span>
  )
}

/** Con ficha de Google la insignia enlaza a ella; sin ficha es solo informativa. */
function RatingBadge({ href, style, children }: { href?: string; style: React.CSSProperties; children: React.ReactNode }) {
  const className = "flex items-center gap-3 px-4 py-2.5 rounded-xl"
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={`${className} transition-transform hover:-translate-y-0.5`} style={style}>
      {children}
    </a>
  ) : (
    <div className={className} style={style}>
      {children}
    </div>
  )
}

const DISPLAY_FONT = { fontFamily: "var(--font-display), Georgia, serif" }

export function LandingLayout({ business }: LandingLayoutProps) {
  const view = useView()
  const [showSearch, setShowSearch] = useState(false)

  const T = getThemeTokens(business.theme, business.primary_color)
  const onPrimary = readableOn(business.primary_color)

  // Prefer the real Google rating when the business has a Business Profile
  // linked; otherwise fall back to reviews left directly on the landing.
  // No placeholder — if neither exists yet, the badge just doesn't render.
  const nativeAvg =
    business.reviews.length > 0
      ? business.reviews.reduce((sum, r) => sum + r.rating, 0) / business.reviews.length
      : 0
  const hasRating = Boolean(business.googleRating) || business.reviews.length > 0
  const displayRating = business.googleRating?.rating ?? nativeAvg
  const displayCount = business.googleRating?.userRatingCount ?? business.reviews.length

  // El logo de Google y el enlace a la ficha solo aparecen si la calificación
  // viene de Google; las reseñas dejadas en la página se muestran sin marca.
  const fromGoogle = Boolean(business.googleRating)

  const fontFamily =
    business.typography === "inter"
      ? "var(--font-inter), system-ui, sans-serif"
      : business.typography === "outfit"
      ? "var(--font-outfit), system-ui, sans-serif"
      : "var(--font-plus-jakarta), system-ui, sans-serif"

  const isFoodType = business.category === "restaurant"
  const mainTabLabel = isFoodType ? "Menú" : "Servicios"

  const whatsappNumber = business.whatsapp.replace(/\D/g, "")
  const whatsappUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        `Hola ${business.name}, vi su página y quiero más información.`
      )}`
    : ""

  const fullAddress = [business.address, business.city, business.country].filter(Boolean).join(", ")

  const logo = business.logo_url ? (
    <Image src={business.logo_url} alt={`Logo de ${business.name}`} fill sizes="160px" className="object-cover" />
  ) : (
    <span className="font-bold text-3xl uppercase">{business.name.substring(0, 2)}</span>
  )

  const promo = (
    <a href="https://wa.link/4p63do" target="_blank" rel="noreferrer" className="text-xs" style={{ color: T.muted }}>
      ¿Quieres tu propia <strong className="underline" style={{ color: T.text }}>Wootienda</strong>? Clic Aquí
    </a>
  )

  /* ---------------------------------------------------------------- PORTAL */
  if (view === "portal") {
    const socials = [
      { label: "Facebook", href: socialHref(business.socials?.facebook, "https://facebook.com/"), Icon: IconFacebook },
      { label: "Instagram", href: socialHref(business.socials?.instagram, "https://instagram.com/"), Icon: IconInstagram },
      { label: "YouTube", href: socialHref(business.socials?.youtube ?? "", "https://youtube.com/"), Icon: IconYoutube },
    ].filter((s) => s.href)

    // Efecto del sitio anterior: al pasar el mouse el botón sube 8px (0.3s) y se
    // rellena de blanco con el borde blanco; los colores cambian al instante.
    // La sombra evita que se pierda sobre el fondo blanco en escritorio.
    const buttonClass =
      "w-full h-[52px] rounded-xl text-[15px] font-semibold flex items-center justify-center gap-2 bg-(--btn-bg) text-(--btn-fg) transition-transform duration-300 ease-out hover:-translate-y-2 hover:bg-white hover:text-[#111] hover:border-white! hover:shadow-lg focus-visible:-translate-y-2"
    const buttonVars = (bg: string, fg: string, border: string) =>
      ({ "--btn-bg": bg, "--btn-fg": fg, border: `1.5px solid ${border}` }) as React.CSSProperties
    const outlineStyle = buttonVars("transparent", T.text, T.text)

    return (
      <div className="relative min-h-dvh overflow-hidden" style={{ background: T.bg, color: T.text, fontFamily }}>
        {/* En móvil la foto es el fondo; en escritorio ocupa la mitad derecha, nítida y sin velo. */}
        <div className="absolute inset-0 lg:left-1/2">
          {business.banner_url && (
            <Image src={business.banner_url} alt="" fill preload sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          )}
          <div className="absolute inset-0 lg:hidden" style={{ background: T.veil }} />
        </div>

        <div className="relative min-h-dvh lg:w-1/2 flex flex-col items-center justify-between gap-10 px-6 py-10 text-center">
          <div className="my-auto w-full max-w-sm flex flex-col items-center">
            <div
              className="relative size-36 lg:size-40 rounded-full overflow-hidden shadow-xl flex items-center justify-center"
              style={{ background: T.fade }}
            >
              {logo}
            </div>

            <h1 className="mt-7 text-[44px] lg:text-6xl leading-none text-balance" style={DISPLAY_FONT}>
              {business.name}
            </h1>
            {(business.tagline || business.description) && (
              <p className="mt-4 text-base leading-relaxed text-pretty">{business.tagline || business.description}</p>
            )}

            <nav className="mt-8 w-full max-w-[300px] flex flex-col gap-3">
              <a href="#servicios" className={buttonClass} style={buttonVars(business.primary_color, onPrimary, business.primary_color)}>
                {mainTabLabel}
              </a>
              <a href="#informacion" className={buttonClass} style={outlineStyle}>
                Información
              </a>
              {whatsappUrl && (
                <a href={whatsappUrl} target="_blank" rel="noreferrer" className={buttonClass} style={outlineStyle}>
                  <MessageCircle className="size-[18px]" />
                  WhatsApp
                </a>
              )}
            </nav>

            {socials.length > 0 && (
              <div className="mt-7 flex items-center gap-3">
                {socials.map(({ label, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="size-11 rounded-full flex items-center justify-center transition-transform hover:-translate-y-0.5"
                    style={{ background: T.text, color: T.fade }}
                  >
                    <Icon className="size-[18px]" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-6">
            {hasRating && (
              <RatingBadge
                href={business.googleRating?.googleMapsUri}
                style={{ background: T.fade, border: `1px solid ${T.border}` }}
              >
                {fromGoogle && (
                <svg className="size-5 shrink-0" viewBox="0 0 24 24" aria-hidden>
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                )}
                <span className="text-sm font-bold">{displayRating.toFixed(1)}</span>
                <Stars rating={displayRating} />
                <span className="text-xs" style={{ color: T.muted }}>
                  {displayCount} reseña{displayCount === 1 ? "" : "s"}
                  {fromGoogle ? " en Google" : ""}
                </span>
              </RatingBadge>
            )}
            {promo}
          </div>
        </div>
      </div>
    )
  }

  /* ------------------------------------------------------ CATÁLOGO / INFO */

  const contacts = [
    { Icon: Phone, text: business.phone, href: `tel:${business.phone.replace(/[^\d+]/g, "")}` },
    { Icon: Mail, text: business.email, href: `mailto:${business.email}` },
    { Icon: Globe, text: business.website.replace(/^https?:\/\//, ""), href: business.website },
  ].filter((c) => c.text)

  return (
    <div className="min-h-dvh" style={{ background: T.bg, color: T.text, fontFamily }}>
      <header className="flex flex-col items-center text-center">
        <div className="relative w-full h-32 md:h-48" style={{ background: T.surface }}>
          {business.banner_url && (
            <Image src={business.banner_url} alt="" fill preload sizes="100vw" className="object-cover" />
          )}
        </div>
        <a
          href="#"
          aria-label="Ir al inicio"
          className="relative -mt-14 size-28 rounded-full overflow-hidden flex items-center justify-center transition-transform hover:scale-[1.03]"
          style={{ background: T.fade, boxShadow: `0 0 0 5px ${T.fade}` }}
        >
          {logo}
        </a>
        <p className="mt-4 px-6 text-[32px] md:text-[40px] leading-none text-balance" style={DISPLAY_FONT}>
          {business.name}
        </p>
        {business.tagline && (
          <p className="mt-2 px-6 text-[15px] text-pretty" style={{ color: T.muted }}>{business.tagline}</p>
        )}
      </header>

      {/* Barra fija: cambiar de sección sin volver a la portada */}
      <nav className="sticky top-0 z-30 mt-4" style={{ background: T.fade, borderBottom: `1px solid ${T.border}` }}>
        <div className="relative max-w-5xl mx-auto h-[52px] flex items-stretch justify-center gap-8">
          {([["#servicios", mainTabLabel, "catalog"], ["#informacion", "Información", "info"]] as const).map(([href, label, id]) => (
            <a
              key={id}
              href={href}
              aria-current={view === id ? "page" : undefined}
              className="flex items-center text-[15px] font-semibold"
              style={{
                color: view === id ? T.text : T.muted,
                boxShadow: view === id ? `inset 0 -3px 0 ${business.primary_color}` : "none",
              }}
            >
              {label}
            </a>
          ))}
          {view === "catalog" && (
            <button
              type="button"
              onClick={() => setShowSearch((s) => !s)}
              aria-label="Buscar"
              aria-expanded={showSearch}
              className="absolute right-2 md:right-4 top-1 size-11 flex items-center justify-center cursor-pointer"
            >
              <Search className="size-5" strokeWidth={1.8} />
            </button>
          )}
        </div>
      </nav>

      <main className="max-w-5xl mx-auto w-full px-4 md:px-8">
        {view === "catalog" && (
          <ProductCatalog
            products={business.products}
            categoryIcons={business.categoryIcons}
            categoryVectors={business.categoryVectors}
            categoryOrder={business.categoryOrder}
            primaryColor={business.primary_color}
            onPrimary={onPrimary}
            whatsapp={whatsappNumber}
            theme={business.theme}
            businessEmail={business.email}
            showSearch={showSearch}
            businessName={business.name}
            isFood={isFoodType}
            tokens={T}
          />
        )}

        {view === "info" && (
          <div className="py-10 grid gap-10 md:grid-cols-2 md:gap-14">
            <div className="space-y-9">
              <section>
                <h2 className="text-3xl leading-tight" style={DISPLAY_FONT}>Sobre nosotros</h2>
                <p className="mt-3 text-base leading-relaxed whitespace-pre-line text-pretty" style={{ color: T.muted }}>
                  {business.description || `Bienvenido a ${business.name}.`}
                </p>
              </section>

              {business.schedule && (
                <section>
                  <h2 className="text-3xl leading-tight" style={DISPLAY_FONT}>Horarios</h2>
                  <p className="mt-3 flex gap-3 text-base leading-relaxed">
                    <Clock className="size-5 mt-1 shrink-0" style={{ color: T.muted }} />
                    {business.schedule}
                  </p>
                </section>
              )}

              {(contacts.length > 0 || whatsappUrl) && (
                <section>
                  <h2 className="text-3xl leading-tight" style={DISPLAY_FONT}>Contacto</h2>
                  <div className="mt-2">
                    {contacts.map(({ Icon, text, href }) => (
                      <a key={href} href={href} className="flex items-center gap-3 min-h-11 text-base break-all hover:underline underline-offset-4">
                        <Icon className="size-5 shrink-0" style={{ color: T.muted }} />
                        {text}
                      </a>
                    ))}
                  </div>
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 h-[52px] px-6 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl text-[15px] font-semibold transition-transform hover:-translate-y-0.5"
                      style={{ background: business.primary_color, color: onPrimary }}
                    >
                      <MessageCircle className="size-[18px]" />
                      Escribir por WhatsApp
                    </a>
                  )}
                </section>
              )}
            </div>

            {business.address && (
              <section className="flex flex-col">
                <h2 className="text-3xl leading-tight" style={DISPLAY_FONT}>Ubicación</h2>
                <p className="mt-3 flex gap-3 text-base leading-relaxed">
                  <MapPin className="size-5 mt-1 shrink-0" style={{ color: T.muted }} />
                  {fullAddress}
                </p>
                <iframe
                  title={`Mapa de ${business.name}`}
                  loading="lazy"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(fullAddress)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                  className="mt-4 w-full h-72 md:h-auto md:flex-1 md:min-h-80 rounded-2xl"
                  style={{ border: `1px solid ${T.border}` }}
                />
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 min-h-11 inline-flex items-center gap-2 text-[15px] font-semibold hover:underline underline-offset-4"
                >
                  <ExternalLink className="size-4" />
                  Abrir en Google Maps
                </a>
              </section>
            )}
          </div>
        )}

        <footer className="pt-12 pb-28 md:pb-12 text-center">{promo}</footer>
      </main>

      {whatsappUrl && view === "catalog" && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noreferrer"
          aria-label="Escribir por WhatsApp"
          className="fixed right-4 bottom-5 md:right-8 md:bottom-8 z-40 size-14 rounded-full flex items-center justify-center shadow-xl transition-transform hover:-translate-y-0.5"
          style={{ background: business.primary_color, color: onPrimary }}
        >
          <MessageCircle className="size-6" />
        </a>
      )}
    </div>
  )
}
