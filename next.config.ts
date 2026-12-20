import type { NextConfig } from "next";

// Self-hosted Supabase is reached by raw IP:port today (no domain yet), so
// this can't be a static "*.supabase.co" pattern — read it from the same env
// var the app itself uses, so it stays correct once a real domain is added.
const supabaseRemotePattern = (() => {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
    return {
      protocol: url.protocol.replace(":", "") as "http" | "https",
      hostname: url.hostname,
      port: url.port || undefined,
    }
  } catch {
    return null
  }
})()

const nextConfig: NextConfig = {
  output: 'standalone',
  // Lee sus bases de datos desde su propia carpeta: no se puede empaquetar.
  serverExternalPackages: ['geoip-country'],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },
  // sharp's runtime deps are handled by a dedicated Docker stage instead
  // (outputFileTracingIncludes did not fix it under Turbopack — see Dockerfile).
  images: {
    // Solo en desarrollo con Supabase local: sus imagenes vienen de localhost.
    dangerouslyAllowLocalIP:
      process.env.NODE_ENV === "development" &&
      (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").startsWith("http://localhost:"),
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      ...(supabaseRemotePattern ? [supabaseRemotePattern] : []),
    ],
  },
};

export default nextConfig;
