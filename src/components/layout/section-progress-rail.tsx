"use client"

import { useEffect, useRef } from "react"
import { useTranslations } from "next-intl"
import {
  SECTION_IDS,
  useActiveSection,
  type SectionId,
} from "@/components/providers/active-section-provider"
import { cn } from "@/lib/utils"

const SECTION_LABEL_KEY: Record<SectionId, string> = {
  hero: "home",
  about: "about",
  experience: "experience",
  skill: "skills",
  project: "projects",
  contact: "contact",
}

export function SectionProgressRail() {
  const t = useTranslations("Dock")
  const { activeSection, scrollToSection } = useActiveSection()
  const fillRef = useRef<HTMLDivElement>(null)

  // Continuous GPU-composited 1px scroll progress filament (0 React re-renders while scrolling)
  useEffect(() => {
    const deck = document.getElementById("top")
    if (!deck) return

    let rafId: number | null = null
    const syncProgress = () => {
      rafId = null
      const maxScroll = Math.max(1, deck.scrollHeight - deck.clientHeight)
      const ratio = Math.max(0, Math.min(1, deck.scrollTop / maxScroll))
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleY(${ratio})`
      }
    }

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(syncProgress)
      }
    }

    syncProgress()
    deck.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll, { passive: true })
    return () => {
      deck.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [])

  const activeIdx = Math.max(0, SECTION_IDS.indexOf(activeSection))

  return (
    <aside
      aria-label="Section progress"
      className="fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-center xl:flex"
    >
      <div className="relative flex flex-col items-center gap-2 py-0.5">
        {/* Ultra-fine 1px hairline track & continuous accent filament */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2 bottom-2 left-1/2 w-px -translate-x-1/2 overflow-hidden rounded-full bg-white/[0.08]"
        >
          <div
            ref={fillRef}
            className="h-full w-full origin-top bg-accent/55 will-change-transform"
            style={{
              transform: `scaleY(${activeIdx / Math.max(1, SECTION_IDS.length - 1)})`,
            }}
          />
        </div>

        {SECTION_IDS.map((id, idx) => {
          const isActive = activeSection === id
          const isPassed = idx < activeIdx
          const label = t(SECTION_LABEL_KEY[id])

          return (
            <button
              key={id}
              type="button"
              onClick={() => scrollToSection(id)}
              aria-label={t("goTo", { section: label })}
              aria-current={isActive ? "step" : undefined}
              className="group relative z-10 flex h-4 w-4 items-center justify-center focus-visible:outline-none"
            >
              <span
                className={cn(
                  "block rounded-full transition-all duration-300",
                  isActive
                    ? "h-3.5 w-[3px] bg-accent shadow-[0_0_8px_var(--accent)]"
                    : isPassed
                      ? "h-[3px] w-[3px] bg-accent/70 group-hover:scale-150 group-hover:bg-accent"
                      : "h-[3px] w-[3px] bg-white/25 group-hover:scale-150 group-hover:bg-white/70",
                )}
              />
              <span className="pointer-events-none absolute right-5 rounded-md border border-white/10 bg-[#141418]/92 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-foreground/90 opacity-0 backdrop-blur-md transition-all duration-150 group-hover:opacity-100">
                {label}
              </span>
            </button>
          )
        })}
      </div>
    </aside>
  )
}
