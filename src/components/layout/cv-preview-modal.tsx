"use client"

import { useEffect, useRef, useState } from "react"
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

export function CvPreviewModal() {
  const locale = useLocale()
  const isVi = locale === "vi"
  const t = useTranslations("AboutSection")
  const profile = getProfile(locale)
  const { cvModalOpen, setCvModalOpen } = useModalState()

  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const pagesHostRef = useRef<HTMLDivElement>(null)
  const [pageCount, setPageCount] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [loading, setLoading] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  // Lazy-load PDF.js ONLY when modal is opened (0 KB impact on initial page load)
  useEffect(() => {
    if (!cvModalOpen) return

    let cancelled = false
    let destroyDoc: (() => Promise<void>) | null = null

    const renderPdf = async () => {
      setLoading(true)
      setLoadFailed(false)

      try {
        const pdfjsLib = await import("pdfjs-dist")
        if (cancelled) return

        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs"

        const loadingTask = pdfjsLib.getDocument({ url: profile.cvPath })
        destroyDoc = () => loadingTask.destroy()
        const pdf = await loadingTask.promise
        if (cancelled) {
          await loadingTask.destroy()
          return
        }
        setPageCount(pdf.numPages)

        const host = pagesHostRef.current
        const scrollEl = scrollAreaRef.current
        if (!host || !scrollEl) return

        host.innerHTML = ""
        const availableWidth = Math.max(280, Math.min(scrollEl.clientWidth - 40, 820))
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5)

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (cancelled) return
          const page = await pdf.getPage(pageNum)
          if (cancelled) return

          const baseViewport = page.getViewport({ scale: 1 })
          const fitScale = (availableWidth / baseViewport.width) * zoom
          const viewport = page.getViewport({ scale: fitScale })

          const pageCard = document.createElement("div")
          pageCard.className =
            "relative mx-auto overflow-hidden rounded-md bg-white shadow-[0_14px_44px_rgba(0,0,0,0.55)] ring-1 ring-white/10"
          pageCard.style.width = `${Math.floor(viewport.width)}px`
          pageCard.style.height = `${Math.floor(viewport.height)}px`

          const canvas = document.createElement("canvas")
          canvas.width = Math.floor(viewport.width * dpr)
          canvas.height = Math.floor(viewport.height * dpr)
          canvas.style.width = `${Math.floor(viewport.width)}px`
          canvas.style.height = `${Math.floor(viewport.height)}px`
          canvas.style.display = "block"
          pageCard.appendChild(canvas)

          const ctx = canvas.getContext("2d")
          if (!ctx) continue
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

          host.appendChild(pageCard)
          await page.render({ canvasContext: ctx, canvas, viewport }).promise
        }
      } catch {
        if (!cancelled) {
          setLoadFailed(true)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    // Small rAF ensures Radix Dialog portal is mounted and measured before sizing canvases
    const raf = window.requestAnimationFrame(() => {
      void renderPdf()
    })

    return () => {
      cancelled = true
      window.cancelAnimationFrame(raf)
      if (destroyDoc) {
        void destroyDoc().catch(() => {})
      }
    }
  }, [cvModalOpen, profile.cvPath, zoom])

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
                disabled={zoom <= MIN_ZOOM}
                aria-label={isVi ? "Thu nhỏ CV" : "Zoom out"}
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground disabled:opacity-40"
              >
                <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="min-w-[3rem] px-1 text-center font-mono text-[11px] text-foreground/85 tabular-nums hover:text-foreground"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(MAX_ZOOM, +(z + 0.15).toFixed(2)))}
                disabled={zoom >= MAX_ZOOM}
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

        {/* High-DPI Retina PDF Paper Sheet Viewer */}
        <div
          ref={scrollAreaRef}
          className="panel-scroll relative min-h-0 flex-1 overflow-auto bg-[#0c0c10] px-3 py-5 sm:px-6"
        >
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0c0c10]/70">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
            </div>
          )}

          {loadFailed ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 text-center">
              <p className="max-w-sm text-sm text-muted-foreground">
                {t("cvMobileHint")}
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
