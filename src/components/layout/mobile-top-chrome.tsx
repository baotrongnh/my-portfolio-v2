"use client"

import { useActiveSection } from "@/components/providers/active-section-provider"
import { cn } from "@/lib/utils"

export function MobileTopChrome() {
  const { activeSection } = useActiveSection()
  const isHero = activeSection === "hero"

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-[39] h-16 md:hidden",
        isHero
          ? "bg-transparent"
          : "bg-background/85 backdrop-blur-md",
      )}
    />
  )
}
