const SUPPORT_WHATSAPP = "573018147846"

export function supportUrl(message: string) {
  return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(message)}`
}
