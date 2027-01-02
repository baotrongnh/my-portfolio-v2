"use client"

import dynamic from "next/dynamic"
import { useModalState } from "@/components/providers/active-section-provider"
import { CommandPalette } from "./command-palette"

const LazyCvPreviewModal = dynamic(
  () => import("./cv-preview-modal").then((mod) => mod.CvPreviewModal),
  { ssr: false },
)

export function AppModals() {
  const { cvModalOpen } = useModalState()

  return (
    <>
      {cvModalOpen && <LazyCvPreviewModal />}
      <CommandPalette />
    </>
  )
}
