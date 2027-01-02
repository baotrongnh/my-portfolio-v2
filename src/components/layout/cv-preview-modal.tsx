"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Download, ExternalLink, FileText, X, ZoomIn, ZoomOut } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useModalState } from "@/components/providers/active-section-provider"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getProfile } from "@/lib/profile"

const MIN_ZOOM = 0.75
const MAX_ZOOM = 1.6

type PdfjsModule = typeof import("pdfjs-dist")
type PdfDocumentProxy = Awaited<ReturnType<PdfjsModule["getDocument"]>["promise"]>

let pdfjsPromise: Promise<PdfjsModule> | null = null
const pdfBytesCache = new Map<string, Promise<ArrayBuffer>>()

function loadPdfjs(): Promise<PdfjsModule> {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((mod) => {
      // Bundle worker via module URL so zero vendor .mjs file needs to live in public/ or Git
      mod.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).toString()
      return mod
    })
  }
  return pdfjsPromise
}

/** Streams PDF bytes with real download progress (0..1) and caches them in memory for instant re-opens. */
function fetchPdfBytes(
  url: string,
  onProgress?: (ratio: number) => void,
): Promise<ArrayBuffer> {
  const cached = pdfBytesCache.get(url)
  if (cached) {
    onProgress?.(1)
    return cached
  }

  const promise = (async () => {
    const res = await fetch(url, { credentials: "same-origin" })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const total = Number(res.headers.get("content-length") || 0)
    if (!res.body || !total) {
      const buf = await res.arrayBuffer()
      onProgress?.(1)
      return buf
    }

    const reader = res.body.getReader()
    const chunks: Uint8Array[] = []
    let received = 0

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        chunks.push(value)
        received += value.byteLength
        onProgress?.(Math.min(1, received / total))
      }
    }

    const merged = new Uint8Array(received)
    let offset = 0
    for (const chunk of chunks) {
      merged.set(chunk, offset)
      offset += chunk.byteLength
    }
    onProgress?.(1)
    return merged.buffer
  })().catch((err) => {
    pdfBytesCache.delete(url)
    throw err
  })

  pdfBytesCache.set(url, promise)
  return promise
}

/** Optional hover/focus pre-warm: 0 KB on initial load, near-instant open when clicking "View CV". */
export function prefetchCvPdf(cvPath: string) {
  if (typeof window === "undefined") return
  void loadPdfjs().catch(() => {})
  void fetchPdfBytes(cvPath).catch(() => {})
}

export function CvPreviewModal() {
  const locale = useLocale()
  const isVi = locale === "vi"
  const t = useTranslations("AboutSection")
  const profile = getProfile(locale)
  const { cvModalOpen, setCvModalOpen } = useModalState()

  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const pagesHostRef = useRef<HTMLDivElement>(null)
  const pdfDocRef = useRef<PdfDocumentProxy | null>(null)
  const renderTokenRef = useRef(0)

  const [pageCount, setPageCount] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [progress, setProgress] = useState(0)
  const [loading, setLoading] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  // Renders pages incrementally (page 1 appears immediately on initial open; zoom swaps offscreen with 0 flash)
  const renderPages = useCallback(
    async (
      pdf: PdfDocumentProxy,
      scaleMultiplier: number,
      opts: { streamIncremental: boolean; onPageProgress?: (pct: number) => void },
    ) => {
      const host = pagesHostRef.current
      const scrollEl = scrollAreaRef.current
      if (!host || !scrollEl) return

      const token = ++renderTokenRef.current
      const availableWidth = Math.max(280, Math.min(scrollEl.clientWidth - 40, 820))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const renderedCards: HTMLDivElement[] = []

      if (opts.streamIncremental) {
        host.replaceChildren()
      }

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        if (renderTokenRef.current !== token) return
        const page = await pdf.getPage(pageNum)
        if (renderTokenRef.current !== token) return

        const baseViewport = page.getViewport({ scale: 1 })
        const fitScale = (availableWidth / baseViewport.width) * scaleMultiplier
        const viewport = page.getViewport({ scale: fitScale })
        const cssW = Math.floor(viewport.width)
        const cssH = Math.floor(viewport.height)

        const pageCard = document.createElement("div")
        pageCard.className =
          "relative mx-auto overflow-hidden rounded-md bg-white shadow-[0_14px_44px_rgba(0,0,0,0.55)] ring-1 ring-white/10"
        pageCard.style.width = `${cssW}px`
        pageCard.style.height = `${cssH}px`

        const canvas = document.createElement("canvas")
        canvas.width = Math.floor(viewport.width * dpr)
        canvas.height = Math.floor(viewport.height * dpr)
        canvas.style.width = `${cssW}px`
        canvas.style.height = `${cssH}px`
        canvas.style.display = "block"
        pageCard.appendChild(canvas)

        const ctx = canvas.getContext("2d")
        if (!ctx) continue
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

        await page.render({ canvasContext: ctx, canvas, viewport }).promise
        if (renderTokenRef.current !== token) return

        // Overlay real clickable hyperlinks directly from the PDF annotations
        try {
          const annotations = await page.getAnnotations()
          if (renderTokenRef.current !== token) return
          for (const ann of annotations) {
            const href = typeof ann?.url === "string" ? ann.url : null
            if (!href || !Array.isArray(ann.rect) || ann.rect.length !== 4) continue
            const [rx1, ry1, rx2, ry2] = ann.rect as [number, number, number, number]
            const [x1, y1] = viewport.convertToViewportPoint(rx1, ry1) as [number, number]
            const [x2, y2] = viewport.convertToViewportPoint(rx2, ry2) as [number, number]
            const left = Math.min(x1, x2)
            const top = Math.min(y1, y2)
            const width = Math.abs(x2 - x1)
            const height = Math.abs(y2 - y1)
            if (width < 2 || height < 2) continue

            const link = document.createElement("a")
            link.href = href
            link.target = "_blank"
            link.rel = "noopener noreferrer"
            link.title = href
            link.className =
              "absolute rounded-[2px] transition-colors hover:bg-blue-500/15 focus-visible:outline-2 focus-visible:outline-blue-500"
            link.style.left = `${left}px`
            link.style.top = `${top}px`
            link.style.width = `${width}px`
            link.style.height = `${height}px`
            pageCard.appendChild(link)
          }
        } catch {
          // Non-fatal if a PDF omits link annotations
        }

        if (opts.streamIncremental) {
          host.appendChild(pageCard)
        } else {
          renderedCards.push(pageCard)
        }

        opts.onPageProgress?.(70 + Math.round((pageNum / pdf.numPages) * 30))
      }

      if (!opts.streamIncremental && renderTokenRef.current === token) {
        host.replaceChildren(...renderedCards)
      }
    },
    [],
  )

  // Open & parse the real PDF directly with live 0% -> 100% progress tracking
  useEffect(() => {
    if (!cvModalOpen) return

    let cancelled = false
    let activeTask: ReturnType<PdfjsModule["getDocument"]> | null = null

    const openDocument = async () => {
      setLoading(true)
      setLoadFailed(false)
      setProgress(8)

      try {
        // Fetch PDF bytes + load PDF.js engine in parallel so total wait time is halved
        let engineDone = false
        let fetchRatio = 0
        const syncLoadProgress = () => {
          if (cancelled) return
          const pct = Math.min(68, 8 + (engineDone ? 24 : 0) + Math.round(fetchRatio * 36))
          setProgress((prev) => Math.max(prev, pct))
        }

        const [pdfjsLib, rawBuffer] = await Promise.all([
          loadPdfjs().then((m) => {
            engineDone = true
            syncLoadProgress()
            return m
          }),
          fetchPdfBytes(profile.cvPath, (ratio) => {
            fetchRatio = ratio
            syncLoadProgress()
          }),
        ])
        if (cancelled) return

        // Slice a copy so pdf.js worker transfer never detaches our cached ArrayBuffer
        activeTask = pdfjsLib.getDocument({
          data: rawBuffer.slice(0),
        })
        const pdf = await activeTask.promise
        if (cancelled) {
          await activeTask.destroy().catch(() => {})
          return
        }

        pdfDocRef.current = pdf
        setPageCount(pdf.numPages)
        setProgress(70)

        await renderPages(pdf, 1, {
          streamIncremental: true,
          onPageProgress: (pct) => {
            if (!cancelled) setProgress(pct)
          },
        })

        if (!cancelled) {
          setProgress(100)
        }
      } catch {
        if (!cancelled) {
          setLoadFailed(true)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    const raf = window.requestAnimationFrame(() => {
      void openDocument()
    })

    return () => {
      cancelled = true
      renderTokenRef.current += 1
      window.cancelAnimationFrame(raf)
      pdfDocRef.current = null
      if (activeTask) {
        void activeTask.destroy().catch(() => {})
      }
    }
  }, [cvModalOpen, profile.cvPath, renderPages])

  // Smooth zero-flash zoom re-render using the cached PDFDocumentProxy
  useEffect(() => {
    if (!cvModalOpen || !pdfDocRef.current) return
    void renderPages(pdfDocRef.current, zoom, { streamIncremental: false })
  }, [cvModalOpen, zoom, renderPages])

  const handleOpenChange = (open: boolean) => {
    setCvModalOpen(open)
    if (!open) {
      setZoom(1)
    }
  }

  return (
    <Dialog open={cvModalOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[88vh] w-[94vw] max-w-4xl flex-col gap-0 overflow-hidden border-white/12 bg-[#141418] p-0 text-foreground sm:max-w-4xl"
      >
        {/* Crisp Non-Overlapping Header Chrome */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.08] bg-[#16161c] px-4 py-3 sm:px-5">
          <DialogHeader className="min-w-0 flex-1 flex-row items-center gap-3 space-y-0 text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent/35 bg-accent/10 text-accent">
              <FileText className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <DialogTitle className="truncate text-sm font-semibold text-foreground sm:text-base">
                  {t("cvModalTitle")}
                </DialogTitle>
                {pageCount > 0 && (
                  <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
                    {isVi ? `${pageCount} trang` : `${pageCount} pages`}
                  </span>
                )}
              </div>
              <DialogDescription className="truncate text-[11px] text-muted-foreground sm:text-xs">
                {t("cvModalSubtitle")}
              </DialogDescription>
            </div>
          </DialogHeader>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Zoom Controls (Desktop / Tablet) */}
            <div className="hidden items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.03] p-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(MIN_ZOOM, +(z - 0.15).toFixed(2)))}
                disabled={zoom <= MIN_ZOOM || loading}
                aria-label={isVi ? "Thu nhỏ CV" : "Zoom out"}
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground disabled:opacity-40"
              >
                <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                disabled={loading}
                className="min-w-[3rem] px-1 text-center font-mono text-[11px] text-foreground/85 tabular-nums hover:text-foreground disabled:opacity-50"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(MAX_ZOOM, +(z + 0.15).toFixed(2)))}
                disabled={zoom >= MAX_ZOOM || loading}
                aria-label={isVi ? "Phóng to CV" : "Zoom in"}
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground disabled:opacity-40"
              >
                <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              asChild
              className="h-8 gap-1.5 rounded-lg border-white/12 bg-transparent px-2.5 text-xs text-foreground/85 hover:bg-white/[0.06] hover:text-foreground"
            >
              <a
                href={profile.cvPath}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="hidden md:inline">{t("openInNewTab")}</span>
              </a>
            </Button>

            <Button
              size="sm"
              asChild
              className="h-8 gap-1.5 rounded-lg px-3 text-xs font-medium"
            >
              <a
                href={profile.cvPath}
                download="Resume_CV_NguyenHuynhBaoTrong.pdf"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{t("downloadCv")}</span>
              </a>
            </Button>

            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              aria-label={isVi ? "Đóng" : "Close"}
              className="ml-0.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-muted-foreground transition-colors hover:border-white/25 hover:bg-white/[0.09] hover:text-foreground"
            >
              <X className="h-4 w-4" strokeWidth={1.85} />
            </button>
          </div>
        </div>

        {/* High-DPI Direct PDF Viewer with Live Percentage Progress */}
        <div
          ref={scrollAreaRef}
          className="panel-scroll relative min-h-0 flex-1 overflow-auto bg-[#0c0c10] px-3 py-5 sm:px-6"
        >
          {loading && (
            <div
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={isVi ? `Đang tải CV ${progress}%` : `Loading CV ${progress}%`}
              className="sticky top-1/2 z-20 mx-auto my-auto flex w-full max-w-[260px] -translate-y-1/2 flex-col items-center gap-3 rounded-2xl border border-white/10 bg-[#141418]/92 px-5 py-4 shadow-[0_18px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl"
            >
              <div className="flex w-full items-center justify-between text-xs">
                <span className="font-medium text-foreground/90">
                  {isVi ? "Đang tải CV..." : "Loading CV..."}
                </span>
                <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                  {progress}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-150 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {loadFailed ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 text-center">
              <p className="max-w-sm text-sm text-muted-foreground">
                {isVi
                  ? "Không thể hiển thị bản xem trước PDF. Bạn có thể mở tab mới hoặc tải CV trực tiếp nhé."
                  : "Couldn't render the PDF preview inline. You can open it in a new tab or download it directly."}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" asChild>
                  <a
                    href={profile.cvPath}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("openInNewTab")}
                  </a>
                </Button>
                <Button size="sm" asChild>
                  <a
                    href={profile.cvPath}
                    download="Resume_CV_NguyenHuynhBaoTrong.pdf"
                  >
                    {t("downloadCv")}
                  </a>
                </Button>
              </div>
            </div>
          ) : (
            <div
              ref={pagesHostRef}
              className="flex flex-col items-center gap-5 pb-4"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
