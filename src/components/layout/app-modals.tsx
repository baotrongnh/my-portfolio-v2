"use client"

import { useEffect } from "react"
import dynamic from "next/dynamic"
import { useModalState } from "@/components/providers/active-section-provider"

const LazyCvPreviewModal = dynamic(
  () => import("./cv-preview-modal").then((mod) => mod.CvPreviewModal),
  { ssr: false },
)

const LazyCommandPalette = dynamic(
  () => import("./command-palette").then((mod) => mod.CommandPalette),
  { ssr: false },
)

export function AppModals() {
  const { cvModalOpen, commandOpen, setCommandOpen } = useModalState()

  // Global Cmd+K / Ctrl+K shortcut kept ultra-light here so CommandPalette (400+ lines + icons)
  // adds 0 KB to initial page load and mounts strictly when opened.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (document.documentElement.getAttribute("data-splash-active") === "true") {
          return
        }
        e.preventDefault()
        setCommandOpen(!commandOpen)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [commandOpen, setCommandOpen])

  return (
    <>
      {cvModalOpen && <LazyCvPreviewModal />}
      {commandOpen && <LazyCommandPalette />}
    </>
  )
}
