import { ImageResponse } from "next/og"
import { readFile } from "node:fs/promises"
import { join } from "node:path"

export const ogSize = { width: 1200, height: 630 }
export const ogContentType = "image/png"

/**
 * Vista previa con la marca. Todo va dentro del cuadrado central (630 px) para
 * que las aplicaciones que la recortan en cuadrado no corten nada.
 */
export async function brandImage(title: string, subtitle: string) {
  const logo = await readFile(join(process.cwd(), "public/logo-icon.png"), "base64")
  const text = title.length > 70 ? `${title.slice(0, 68).trimEnd()}…` : title

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#EE1D6D",
          backgroundImage: "linear-gradient(135deg, #EE1D6D 0%, #b3125a 55%, #7a1046 100%)",
        }}
      >
        <div style={{ position: "absolute", top: -170, left: -110, width: 440, height: 440, borderRadius: 440, border: "60px solid rgba(255,255,255,0.12)" }} />
        <div style={{ position: "absolute", bottom: -210, right: -90, width: 500, height: 500, borderRadius: 500, border: "70px solid rgba(255,255,255,0.10)" }} />
        <div
          style={{
            width: 580,
            height: 580,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "32px 44px",
            borderRadius: 44,
            backgroundColor: "#ffffff",
            textAlign: "center",
          }}
        >
          <img src={`data:image/png;base64,${logo}`} width={250} height={250} alt="" />
          <div style={{ display: "flex", justifyContent: "center", marginTop: 30, fontSize: text.length > 30 ? 42 : 54, lineHeight: 1.15, color: "#1b1917" }}>
            {text}
          </div>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 16, fontSize: 27, lineHeight: 1.3, color: "#78716c" }}>
            {subtitle}
          </div>
        </div>
      </div>
    ),
    ogSize
  )
}
