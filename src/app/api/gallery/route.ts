import fs from "node:fs"
import path from "node:path"
import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"])

export interface GalleryPhotoExif {
  camera?: string
  shutter?: string
  aperture?: string
  iso?: string
  focalLength?: string
}

export interface GalleryPhotoItem {
  src: string
  filename: string
  title: string
  exif?: GalleryPhotoExif
}

// In-memory EXIF cache keyed by filename + mtimeMs so repeat requests take < 0.2ms
const exifCache = new Map<string, GalleryPhotoExif | undefined>()

function formatCameraModel(raw?: string): string | undefined {
  if (!raw) return undefined
  const clean = raw.replace(/\s+/g, " ").trim()
  const ilce = clean.match(/^ILCE-(\d+)([A-Za-z0-9]*)$/i)
  if (ilce) {
    const num = ilce[1]
    const suffix = ilce[2]?.toUpperCase() ?? ""
    if (num === "7" && suffix === "M4") return "α7 IV"
    if (num === "7" && suffix === "M3") return "α7 III"
    if (num === "7" && suffix === "RM3") return "α7R III"
    if (num === "7" && suffix === "RM4") return "α7R IV"
    return `α${num}${suffix}`
  }
  return clean.slice(0, 16)
}

/**
 * Pure zero-dependency JPEG EXIF reader (reads only the first 64 KB header).
 * Extracts real camera model, shutter speed, aperture, ISO, and focal length server-side (0 KB client JS).
 */
function parseJpegExif(filePath: string): GalleryPhotoExif | undefined {
  let fd: number | null = null
  try {
    fd = fs.openSync(filePath, "r")
    const buf = Buffer.allocUnsafe(65536)
    const bytesRead = fs.readSync(fd, buf, 0, buf.length, 0)
    fs.closeSync(fd)
    fd = null

    if (bytesRead < 12 || buf[0] !== 0xff || buf[1] !== 0xd8) return undefined

    let offset = 2
    while (offset + 4 < bytesRead) {
      if (buf[offset] !== 0xff) break
      const marker = buf[offset + 1]
      if (marker === 0xda || marker === 0xd9) break
      const segLen = buf.readUInt16BE(offset + 2)
      if (segLen < 2) break

      if (
        marker === 0xe1 &&
        offset + 10 <= bytesRead &&
        buf.toString("ascii", offset + 4, offset + 10) === "Exif\0\0"
      ) {
        const tiff = offset + 10
        if (tiff + 8 > bytesRead) return undefined
        const le = buf.toString("ascii", tiff, tiff + 2) === "II"
        const u16 = (o: number) => (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o))
        const u32 = (o: number) => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o))
        const readRational = (o: number): number | null => {
          if (o + 8 > bytesRead) return null
          const n = u32(o)
          const d = u32(o + 4)
          return d ? n / d : null
        }
        const readAscii = (start: number, count: number): string =>
          buf
            .toString("ascii", start, Math.min(bytesRead, start + count))
            .replace(/\0+$/, "")
            .trim()

        const exif: GalleryPhotoExif = {}
        const visited = new Set<number>()

        const readIfd = (ifdRel: number) => {
          if (!ifdRel || visited.has(ifdRel) || tiff + ifdRel + 2 > bytesRead) return
          visited.add(ifdRel)
          const entryCount = u16(tiff + ifdRel)

          for (let i = 0; i < entryCount; i++) {
            const e = tiff + ifdRel + 2 + i * 12
            if (e + 12 > bytesRead) break
            const tag = u16(e)
            const type = u16(e + 2)
            const count = u32(e + 4)
            const valOff = tiff + u32(e + 8)

            if (tag === 0x0110 && type === 2) {
              const rawModel = readAscii(count <= 4 ? e + 8 : valOff, count)
              exif.camera = formatCameraModel(rawModel)
            } else if (tag === 0x8769) {
              readIfd(u32(e + 8))
            } else if (tag === 0x829a && type === 5) {
              const sec = readRational(valOff)
              if (sec && sec > 0) {
                exif.shutter =
                  sec < 1 ? `1/${Math.round(1 / sec)}` : `${+sec.toFixed(1)}s`
              }
            } else if (tag === 0x829d && type === 5) {
              const f = readRational(valOff)
              if (f && f > 0) {
                exif.aperture = `F${Number.isInteger(f) ? f.toFixed(1) : +f.toFixed(1)}`
              }
            } else if (tag === 0x8827 && type === 3) {
              const isoVal = u16(e + 8)
              if (isoVal > 0) exif.iso = `ISO ${isoVal}`
            } else if (tag === 0x920a && type === 5) {
              const fl = readRational(valOff)
              if (fl && fl > 0) exif.focalLength = `${Math.round(fl)}mm`
            }
          }
        }

        readIfd(u32(tiff + 4))
        return Object.keys(exif).length > 0 ? exif : undefined
      }

      offset += 2 + segLen
    }
    return undefined
  } catch {
    if (fd !== null) {
      try {
        fs.closeSync(fd)
      } catch {
        // Ignore close error
      }
    }
    return undefined
  }
}

function getCachedExif(fullPath: string, filename: string): GalleryPhotoExif | undefined {
  const ext = path.extname(filename).toLowerCase()
  if (ext !== ".jpg" && ext !== ".jpeg") return undefined
  try {
    const stat = fs.statSync(fullPath)
    const cacheKey = `${filename}:${stat.mtimeMs}`
    if (exifCache.has(cacheKey)) {
      return exifCache.get(cacheKey)
    }
    const parsed = parseJpegExif(fullPath)
    exifCache.set(cacheKey, parsed)
    return parsed
  } catch {
    return undefined
  }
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
      .map((entry) => {
        const fullPath = path.join(galleryDir, entry.name)
        return {
          src: `/images/gallery/${encodeURIComponent(entry.name)}`,
          filename: entry.name,
          title: formatPhotoTitle(entry.name),
          exif: getCachedExif(fullPath, entry.name),
        }
      })

    return NextResponse.json(
      { photos },
      {
        headers: {
          "Cache-Control":
            process.env.NODE_ENV === "production"
              ? "public, max-age=300, stale-while-revalidate=3600"
              : "no-store",
        },
      },
    )
  } catch {
    return NextResponse.json({ photos: [] satisfies GalleryPhotoItem[] })
  }
}
