import { getBlogPost } from "@/lib/blog"
import { brandImage, ogContentType, ogSize } from "@/lib/og"

export const alt = "Artículo del blog de Wootienda"
export const size = ogSize
export const contentType = ogContentType

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = getBlogPost((await params).slug)
  return brandImage(post?.title ?? "Blog", "Blog de Wootienda")
}
