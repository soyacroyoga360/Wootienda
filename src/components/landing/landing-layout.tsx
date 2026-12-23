"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import Image from "next/image"
import type { Currency } from "@/lib/pricing"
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
  ChevronLeft,
  ChevronRight,
  X,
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

function IconTiktok({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M16.5 2h-3.4v13.6a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.300a6.300 6.300 0 1 0 5.400 6.300V8.700a8 8 0 0 0 4.500 1.400V6.700A4.600 4.600 0 0 1 16.500 2z" />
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
    tiktok?: string
    telegram?: string
  }
  /** Plantilla elegida (ver src/lib/store-templates.ts); sin ella se usa la sugerida. */
  template?: string | null
  theme: string
  typography: string
  primary_color: string
  category: string
  currency: Currency
  products: Product[]
  categoryIcons?: Record<string, string>
  categoryVectors?: Record<string, string>
  categoryOrder?: string[]
  reviews: ReviewData[]
  googleRating: GoogleRatingData | null
  /** Personas de la sección Nosotros, en el orden del panel. */
  team?: TeamMember[]
  /** Galería de la sección Nosotros. */
  aboutPhotos?: string[]
}

export interface TeamMember {
  id: string
  name: string
  role: string | null
  bio: string | null
  photo_url: string | null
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
  const v = value.trim()
  if (!v) return ""
  if (/^https?:\/\//i.test(v)) return v
  // El panel sugiere escribir la dirección sin https, como "facebook.com/tunegocio".
  if (/^([a-z]+\.)?(facebook|instagram|youtube|tiktok)\.com\//i.test(v)) return `https://${v}`
  return `${base}${v.replace("@", "")}`
}

type View = "portal" | "catalog" | "about" | "contact"

// #informacion queda por los enlaces que ya se compartieron.
const VIEW_BY_HASH: Record<string, View> = {
  "#servicios": "catalog",
  "#productos": "catalog",
  "#nosotros": "about",
  "#contacto": "contact",
  "#informacion": "contact",
}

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
  const isStoreType = business.category === "store"
  const mainTabLabel = isFoodType ? "Menú" : isStoreType ? "Productos" : "Servicios"
  const mainTabHref = isStoreType ? "#productos" : "#servicios"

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

  const socials = [
    { label: "Facebook", href: socialHref(business.socials?.facebook, "https://facebook.com/"), Icon: IconFacebook },
    { label: "Instagram", href: socialHref(business.socials?.instagram, "https://instagram.com/"), Icon: IconInstagram },
    { label: "YouTube", href: socialHref(business.socials?.youtube ?? "", "https://youtube.com/"), Icon: IconYoutube },
    { label: "TikTok", href: socialHref(business.socials?.tiktok ?? "", "https://www.tiktok.com/@"), Icon: IconTiktok },
  ].filter((s) => s.href)

  /* ---------------------------------------------------------------- PORTAL */
  if (view === "portal") {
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
              <a href={mainTabHref} className={buttonClass} style={outlineStyle}>
                {mainTabLabel}
              </a>
              <a href="#nosotros" className={buttonClass} style={outlineStyle}>
                Nosotros
              </a>
              <a href="#contacto" className={buttonClass} style={outlineStyle}>
                Contacto
              </a>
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

  /* ---------------------------------------- SERVICIOS / NOSOTROS / CONTACTO */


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
        <div className="relative max-w-5xl mx-auto h-[52px] flex items-stretch justify-center gap-6 sm:gap-10">
          {([[mainTabHref, mainTabLabel, "catalog"], ["#nosotros", "Nosotros", "about"], ["#contacto", "Contacto", "contact"]] as const).map(([href, label, id]) => (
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
            currency={business.currency}
            isFood={isFoodType}
            itemLabel={isFoodType || isStoreType ? "producto" : "servicio"}
            tokens={T}
          />
        )}

        {view === "about" && (
          <AboutSection business={business} T={T} whatsappUrl={whatsappUrl} />
        )}

        {view === "contact" && (
          <ContactSection
            business={business}
            T={T}
            onPrimary={onPrimary}
            whatsappUrl={whatsappUrl}
            fullAddress={fullAddress}
            socials={socials}
          />
        )}

        <footer className="pt-12 pb-28 md:pb-12 text-center">{promo}</footer>
      </main>

      {whatsappUrl && view !== "contact" && (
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

/* ------------------------------------------------------------ NOSOTROS */

/** Rótulo pequeño sobre los títulos, con una raya en el color del negocio. */
function Eyebrow({ children, T, accent, center }: { children: React.ReactNode; T: ThemeTokens; accent: string; center?: boolean }) {
  const line = <span aria-hidden className="h-px w-8 shrink-0" style={{ background: accent }} />
  return (
    <p
      className={`flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] ${center ? "justify-center" : ""}`}
      style={{ color: T.muted }}
    >
      {line}
      {children}
      {center && line}
    </p>
  )
}

/** Un párrafo por cada línea en blanco del texto que se escribió en el panel. */
function Paragraphs({ text, color, className = "" }: { text: string; color: string; className?: string }) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p, i) => (
      <p key={i} className={`leading-relaxed text-pretty whitespace-pre-line ${className}`} style={{ color }}>
        {p}
      </p>
    ))
}

/** Foto vertical con un marco desplazado en el color del negocio. */
function Portrait({ member, T, accent, sizes }: { member: TeamMember; T: ThemeTokens; accent: string; sizes: string }) {
  const initials = member.name
    .replace(/^(dra?|dr)\.?\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
  return (
    <div className="relative pr-3 pb-3">
      <div aria-hidden className="absolute inset-0 left-3 top-3 rounded-[28px]" style={{ border: `1.5px solid ${accent}` }} />
      <div
        className="relative aspect-[4/5] rounded-[28px] overflow-hidden flex items-center justify-center"
        style={{ background: T.surface }}
      >
        {member.photo_url ? (
          <Image src={member.photo_url} alt={member.name} fill sizes={sizes} className="object-cover" />
        ) : (
          <span className="text-6xl uppercase" style={{ ...DISPLAY_FONT, color: T.muted }}>{initials}</span>
        )}
      </div>
    </div>
  )
}

function AboutSection({ business, T, whatsappUrl }: { business: BusinessDetails; T: ThemeTokens; whatsappUrl: string }) {
  const team = business.team ?? []
  const accent = business.primary_color
  const lead = team.length === 1 ? team[0] : null
  const photos = business.aboutPhotos ?? []
  const about = business.description || (team.length === 0 ? `Bienvenido a ${business.name}.` : "")

  return (
    <div className="py-12 md:py-20 space-y-16 md:space-y-24">
      {lead && (
        <section className="grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16 md:items-start">
          <div className="w-full max-w-[340px] mx-auto md:max-w-none md:sticky md:top-20">
            <Portrait member={lead} T={T} accent={accent} sizes="(min-width: 768px) 40vw, 340px" />
          </div>
          <div>
            <Eyebrow T={T} accent={accent}>Quién soy</Eyebrow>
            <h2 className="mt-4 text-[40px] md:text-[56px] leading-[1.02] text-balance" style={DISPLAY_FONT}>
              {lead.name}
            </h2>
            {lead.role && <p className="mt-3 text-base font-medium" style={{ color: T.muted }}>{lead.role}</p>}
            {lead.bio && (
              <div className="mt-7 space-y-4">
                <Paragraphs text={lead.bio} color={T.text} className="text-base md:text-[17px]" />
              </div>
            )}
          </div>
        </section>
      )}

      {team.length > 1 && (
        <section>
          <Eyebrow T={T} accent={accent} center>Nuestro equipo</Eyebrow>
          <h2 className="mt-4 text-center text-[36px] md:text-5xl leading-tight text-balance" style={DISPLAY_FONT}>
            Conoce a quienes te atienden
          </h2>
          <ul className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((m) => (
              <li key={m.id} className="w-full max-w-[340px] mx-auto sm:max-w-none">
                <Portrait member={m} T={T} accent={accent} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 340px" />
                <h3 className="mt-6 text-[28px] leading-tight" style={DISPLAY_FONT}>{m.name}</h3>
                {m.role && <p className="mt-1 text-[15px] font-medium" style={{ color: T.muted }}>{m.role}</p>}
                {m.bio && (
                  <div className="mt-3 space-y-3">
                    <Paragraphs text={m.bio} color={T.text} className="text-[15px]" />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {photos.length > 0 && <Gallery photos={photos} name={business.name} T={T} accent={accent} />}

      {about && (
        <section className="rounded-[28px] px-6 py-12 md:px-16 md:py-16 text-center" style={{ background: T.surface }}>
          <Eyebrow T={T} accent={accent} center>Sobre nosotros</Eyebrow>
          <div className="mt-6 max-w-2xl mx-auto space-y-4">
            <Paragraphs text={about} color={T.text} className="text-[17px] md:text-xl" />
          </div>
        </section>
      )}

      <section className="flex flex-col items-center text-center">
        <h2 className="text-[32px] md:text-4xl leading-tight" style={DISPLAY_FONT}>¿Hablamos?</h2>
        <p className="mt-2 text-base" style={{ color: T.muted }}>Escríbenos y te respondemos lo antes posible.</p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 w-full max-w-[300px] sm:max-w-none sm:w-auto">
          <a
            href="#contacto"
            className="h-[52px] px-7 rounded-xl inline-flex items-center justify-center gap-2 text-[15px] font-semibold transition-transform duration-300 ease-out hover:-translate-y-1"
            style={{ border: `1.5px solid ${T.text}` }}
          >
            Ver contacto
          </a>
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="h-[52px] px-7 rounded-xl inline-flex items-center justify-center gap-2 text-[15px] font-semibold transition-transform duration-300 ease-out hover:-translate-y-1"
              style={{ background: T.text, color: T.fade }}
            >
              <MessageCircle className="size-[18px]" />
              Escribir por WhatsApp
            </a>
          )}
        </div>
      </section>
    </div>
  )
}

/** Carrusel deslizable de fotos; al tocar una se abre en grande. */
function Gallery({ photos, name, T, accent }: { photos: string[]; name: string; T: ThemeTokens; accent: string }) {
  const track = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState<number | null>(null)

  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null)
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % photos.length))
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + photos.length) % photos.length))
    }
    document.addEventListener("keydown", onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = overflow
    }
  }, [open, photos.length])

  const scroll = (dir: -1 | 1) => {
    const el = track.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" })
  }

  // Con pocas fotos ocupan todo el ancho; con más, carrusel de tres en pantalla.
  const few = photos.length <= 3
  const itemWidth = few
    ? photos.length === 1
      ? "w-full"
      : photos.length === 2
        ? "w-[78%] sm:w-[calc((100%-1rem)/2)]"
        : "w-[78%] sm:w-[45%] md:w-[calc((100%-2rem)/3)]"
    : "w-[78%] sm:w-[45%] md:w-[calc((100%-2rem)/3)]"

  const arrow = "size-11 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:-translate-y-0.5"

  return (
    <section>
      <div className="flex items-end justify-between gap-4">
        <div>
          <Eyebrow T={T} accent={accent}>Galería</Eyebrow>
          <h2 className="mt-4 text-[36px] md:text-5xl leading-tight text-balance" style={DISPLAY_FONT}>
            Conoce nuestro espacio
          </h2>
        </div>
        {!few && (
          <div className="hidden md:flex gap-2 shrink-0">
            <button type="button" aria-label="Fotos anteriores" onClick={() => scroll(-1)} className={arrow} style={{ border: `1px solid ${T.border}` }}>
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" aria-label="Fotos siguientes" onClick={() => scroll(1)} className={arrow} style={{ border: `1px solid ${T.border}` }}>
              <ChevronRight className="size-5" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={track}
        className="mt-8 -mx-4 px-4 md:mx-0 md:px-0 flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-4 md:scroll-px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => setOpen(i)}
            aria-label={`Ver foto ${i + 1} de ${photos.length}`}
            className={`group relative shrink-0 snap-start ${itemWidth} ${photos.length === 1 ? "aspect-[16/9]" : "aspect-square"} rounded-3xl overflow-hidden cursor-zoom-in`}
            style={{ background: T.surface }}
          >
            <Image
              src={src}
              alt={`${name}, foto ${i + 1}`}
              fill
              sizes="(min-width: 768px) 33vw, (min-width: 640px) 45vw, 78vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          </button>
        ))}
      </div>

      {open !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Foto ${open + 1} de ${photos.length}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setOpen(null)}
        >
          <div className="relative w-full max-w-3xl aspect-square" onClick={(e) => e.stopPropagation()}>
            <Image src={photos[open]} alt={`${name}, foto ${open + 1}`} fill sizes="(min-width: 768px) 768px, 100vw" className="object-contain" />
          </div>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={() => setOpen(null)}
            className="absolute top-4 right-4 size-11 rounded-full flex items-center justify-center bg-white/10 text-white cursor-pointer hover:bg-white/20"
          >
            <X className="size-5" />
          </button>
          {photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Foto anterior"
                onClick={(e) => {
                  e.stopPropagation()
                  setOpen((open - 1 + photos.length) % photos.length)
                }}
                className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 size-11 rounded-full flex items-center justify-center bg-white/10 text-white cursor-pointer hover:bg-white/20"
              >
                <ChevronLeft className="size-6" />
              </button>
              <button
                type="button"
                aria-label="Foto siguiente"
                onClick={(e) => {
                  e.stopPropagation()
                  setOpen((open + 1) % photos.length)
                }}
                className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 size-11 rounded-full flex items-center justify-center bg-white/10 text-white cursor-pointer hover:bg-white/20"
              >
                <ChevronRight className="size-6" />
              </button>
              <p className="absolute bottom-5 inset-x-0 text-center text-sm text-white/70">
                {open + 1} / {photos.length}
              </p>
            </>
          )}
        </div>
      )}
    </section>
  )
}

/* ------------------------------------------------------------ CONTACTO */

type Social = { label: string; href: string; Icon: (p: { className?: string }) => React.ReactNode }

function ContactSection({
  business,
  T,
  onPrimary,
  whatsappUrl,
  fullAddress,
  socials,
}: {
  business: BusinessDetails
  T: ThemeTokens
  onPrimary: string
  whatsappUrl: string
  fullAddress: string
  socials: Social[]
}) {
  const accent = business.primary_color
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`

  const items = [
    business.phone && {
      Icon: Phone,
      label: "Teléfono",
      value: business.phone,
      href: `tel:${business.phone.replace(/[^\d+]/g, "")}`,
      action: "Llamar",
    },
    business.email && { Icon: Mail, label: "Correo", value: business.email, href: `mailto:${business.email}`, action: "Escribir" },
    business.address && { Icon: MapPin, label: "Dirección", value: fullAddress, href: mapsUrl, action: "Cómo llegar", external: true },
    business.schedule && { Icon: Clock, label: "Horario", value: business.schedule },
  ].filter(Boolean) as {
    Icon: typeof Phone
    label: string
    value: string
    href?: string
    action?: string
    external?: boolean
  }[]

  const cols = items.length >= 4 ? "lg:grid-cols-4" : items.length === 3 ? "lg:grid-cols-3" : ""
  const website = business.website
    ? { label: business.website.replace(/^https?:\/\//, "").replace(/\/$/, ""), href: business.website }
    : null

  return (
    <div className="py-12 md:py-20 space-y-12 md:space-y-16">
      <header className="text-center">
        <Eyebrow T={T} accent={accent} center>Contacto</Eyebrow>
        <h2 className="mt-4 text-[40px] md:text-[56px] leading-[1.02] text-balance" style={DISPLAY_FONT}>
          Estamos para atenderte
        </h2>
        <p className="mt-3 text-base" style={{ color: T.muted }}>Llámanos, escríbenos o visítanos.</p>
      </header>

      {items.length > 0 && (
        <ul className={`grid gap-4 sm:grid-cols-2 ${cols}`}>
          {items.map(({ Icon, label, value, href, action, external }) => {
            const body = (
              <>
                <span
                  className="size-14 shrink-0 rounded-full flex items-center justify-center transition-transform duration-300 ease-out group-hover:-translate-y-1"
                  style={{ background: accent, color: onPrimary }}
                >
                  <Icon className="size-6" strokeWidth={1.8} />
                </span>
                <span className="flex flex-1 flex-col gap-1 sm:items-center">
                  <span className="sm:mt-1 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: T.muted }}>{label}</span>
                  <span className="text-[15px] leading-relaxed text-pretty [overflow-wrap:anywhere]">{value}</span>
                  {action && <span className="mt-auto pt-1 sm:pt-2 text-sm font-semibold underline underline-offset-4 decoration-1">{action}</span>}
                </span>
              </>
            )
            const className = "group h-full flex items-center gap-4 rounded-3xl px-5 py-5 text-left sm:flex-col sm:gap-2 sm:py-8 sm:text-center"
            const style = { background: T.surface, border: `1px solid ${T.border}` }
            return (
              <li key={label}>
                {href ? (
                  <a href={href} target={external ? "_blank" : undefined} rel={external ? "noreferrer" : undefined} className={className} style={style}>
                    {body}
                  </a>
                ) : (
                  <div className={className} style={style}>{body}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {whatsappUrl && (
        <section
          className="rounded-[28px] px-6 py-10 md:px-14 md:py-12 flex flex-col md:flex-row items-center justify-between gap-7 text-center md:text-left"
          style={{ background: T.text, color: T.fade }}
        >
          <div>
            <span aria-hidden className="block h-px w-10 mx-auto md:mx-0 mb-5" style={{ background: accent }} />
            <h2 className="text-[32px] md:text-4xl leading-tight text-balance" style={DISPLAY_FONT}>¿Quieres una cotización?</h2>
            <p className="mt-2 text-base opacity-80">Cuéntanos qué necesitas y te respondemos por WhatsApp.</p>
          </div>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 h-[52px] px-7 rounded-xl inline-flex items-center justify-center gap-2 text-[15px] font-semibold transition-transform duration-300 ease-out hover:-translate-y-1"
            style={{ background: T.fade, color: T.text }}
          >
            <MessageCircle className="size-[18px]" />
            Quiero una cotización
          </a>
        </section>
      )}

      {business.address && (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-[32px] md:text-4xl leading-tight" style={DISPLAY_FONT}>Cómo llegar</h2>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="min-h-11 inline-flex items-center gap-2 text-[15px] font-semibold hover:underline underline-offset-4"
            >
              <ExternalLink className="size-4" />
              Abrir en Google Maps
            </a>
          </div>
          <iframe
            title={`Mapa de ${business.name}`}
            loading="lazy"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(fullAddress)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
            className="mt-4 block w-full h-80 md:h-[420px] rounded-[28px]"
            style={{ border: `1px solid ${T.border}` }}
          />
        </section>
      )}

      {(socials.length > 0 || website) && (
        <section className="flex flex-col items-center gap-4 text-center">
          <Eyebrow T={T} accent={accent} center>Síguenos</Eyebrow>
          <div className="flex flex-wrap items-center justify-center gap-3">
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
            {website && (
              <a
                href={website.href}
                target="_blank"
                rel="noreferrer"
                className="min-h-11 px-4 rounded-full inline-flex items-center gap-2 text-sm font-semibold"
                style={{ border: `1px solid ${T.border}` }}
              >
                <Globe className="size-4" />
                {website.label}
              </a>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
