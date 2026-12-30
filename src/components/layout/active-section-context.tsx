"use client"

import React, { createContext, useCallback, useContext, useState } from "react"

export type SectionId = "hero" | "about" | "experience" | "skill" | "project" | "contact"

export const SECTION_IDS: SectionId[] = [
  "hero",
  "about",
  "experience",
  "skill",
  "project",
  "contact",
]

interface ActiveSectionContextType {
  activeSection: SectionId
  setActiveSection: (section: SectionId) => void
  scrollToSection: (section: SectionId) => void
}

const ActiveSectionContext = createContext<ActiveSectionContextType | null>(null)

export function ActiveSectionProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSection] = useState<SectionId>("hero")

  const scrollToSection = useCallback((section: SectionId) => {
    setActiveSection(section)
    const target = document.getElementById(section)
    if (!target) return

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    })
  }, [])

  return (
    <ActiveSectionContext.Provider value={{ activeSection, setActiveSection, scrollToSection }}>
      {children}
    </ActiveSectionContext.Provider>
  )
}

export function useActiveSection() {
  const context = useContext(ActiveSectionContext)
  if (!context) {
    throw new Error("useActiveSection must be used within an ActiveSectionProvider")
  }
  return context
}
