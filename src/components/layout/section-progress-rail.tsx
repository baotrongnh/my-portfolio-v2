"use client"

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

  return (
    <aside
      aria-label="Section progress"
      className="fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-center gap-2.5 xl:flex"
    >
      {SECTION_IDS.map((id) => {
        const isActive = activeSection === id
        const label = t(SECTION_LABEL_KEY[id])

        return (
          <button
            key={id}
            type="button"
            onClick={() => scrollToSection(id)}
            aria-label={t("goTo", { section: label })}
            aria-current={isActive ? "step" : undefined}
            className="group relative flex h-5 w-5 items-center justify-center focus-visible:outline-none"
          >
            <span
              className={cn(
                "block rounded-full transition-all duration-300",
                isActive
                  ? "h-5 w-1.5 bg-accent shadow-[0_0_10px_var(--accent)]"
                  : "h-1.5 w-1.5 bg-white/25 group-hover:scale-125 group-hover:bg-white/60",
              )}
            />
            <span className="pointer-events-none absolute right-6 rounded-md border border-white/10 bg-[#18181d]/95 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100">
              {label}
            </span>
          </button>
        )
      })}
    </aside>
  )
}
