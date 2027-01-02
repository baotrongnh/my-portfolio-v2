import fs from "node:fs"
import path from "node:path"
import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"])

export interface GalleryPhotoItem {
  src: string
  filename: string
  title: string
}

function formatPhotoTitle(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, "")
  const cleaned = base.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim()
  if (!cleaned) return "Untitled Shot"
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase())
}

export async function GET() {
  try {
    const galleryDir = path.join(process.cwd(), "public", "images", "gallery")
    if (!fs.existsSync(galleryDir)) {
      return NextResponse.json({ photos: [] satisfies GalleryPhotoItem[] })
    }

    const entries = fs.readdirSync(galleryDir, { withFileTypes: true })
    const photos: GalleryPhotoItem[] = entries
      .filter((entry) => {
        if (!entry.isFile() || entry.name.startsWith(".")) return false
        const ext = path.extname(entry.name).toLowerCase()
        return IMAGE_EXTENSIONS.has(ext)
      })
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
      .map((entry) => ({
        src: `/images/gallery/${encodeURIComponent(entry.name)}`,
        filename: entry.name,
        title: formatPhotoTitle(entry.name),
      }))

    return NextResponse.json(
      { photos },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    )
  } catch {
    return NextResponse.json({ photos: [] satisfies GalleryPhotoItem[] })
  }
}
