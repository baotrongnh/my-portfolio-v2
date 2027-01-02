"use client"

import React, { useEffect, useLayoutEffect, useRef } from "react"
import { SECTION_IDS, type SectionId, useSectionActions } from "@/components/providers/active-section-provider"

interface ScrollContainerProps {
  children: React.ReactNode
}

export function ScrollContainer({ children }: ScrollContainerProps) {
  const deckRef = useRef<HTMLElement>(null)
  const { setActiveSection, scrollToSection } = useSectionActions()

  useLayoutEffect(() => {
    const deck = deckRef.current
    if (!deck) return

    const previousScrollRestoration = window.history.scrollRestoration
    window.history.scrollRestoration = "manual"
    deck.scrollTop = 0
    setActiveSection("hero")

    const frame = window.requestAnimationFrame(() => {
      deck.scrollTop = 0
      setActiveSection("hero")
    })

    return () => {
      window.cancelAnimationFrame(frame)
      window.history.scrollRestoration = previousScrollRestoration
    }
  }, [setActiveSection])

  useEffect(() => {
    const deck = deckRef.current
    if (!deck) return

    const sectionElements = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    )

    if (sectionElements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        let bestEntry: IntersectionObserverEntry | null = null
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio) {
              bestEntry = entry
            }
          }
        }
        if (bestEntry) {
          const id = bestEntry.target.id as SectionId
          if (SECTION_IDS.includes(id)) {
            setActiveSection(id)
          }
        }
      },
      {
        root: deck,
        threshold: [0.55, 0.75],
      },
    )

    for (const el of sectionElements) {
      observer.observe(el)
    }

    return () => observer.disconnect()
  }, [setActiveSection])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[data-slot="dialog-content"][data-state="open"]')) return
      const tagName = (e.target as HTMLElement | null)?.tagName
      if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") return

      const currentId = (document.documentElement.dataset.activeSection ?? "hero") as SectionId
      const currentIndex = SECTION_IDS.indexOf(currentId)
      if (currentIndex === -1) return

      if (e.key === "ArrowDown" || e.key === "PageDown") {
        if (currentIndex < SECTION_IDS.length - 1) {
          e.preventDefault()
          scrollToSection(SECTION_IDS[currentIndex + 1])
        }
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        if (currentIndex > 0) {
          e.preventDefault()
          scrollToSection(SECTION_IDS[currentIndex - 1])
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [scrollToSection])

  return (
    <main ref={deckRef} id="top" className="snap-deck">
      {children}
    </main>
  )
}
