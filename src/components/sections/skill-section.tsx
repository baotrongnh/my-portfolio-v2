"use client"

import { useMemo, useRef, useState } from "react"
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react"
import { useLocale } from "next-intl"
import {
  Braces,
  ChevronRight,
  Code2,
  Database,
  Layers3,
  Paintbrush,
  Server,
  Sparkles,
  Workflow,
} from "lucide-react"
import { getSkillContent, type SkillCategoryKey } from "@/lib/skills"
import { cn } from "@/lib/utils"

const EASE_UI = [0.16, 1, 0.3, 1] as const

interface SkillCategoryMeta {
  key: SkillCategoryKey
  icon: typeof Braces
  desktopSpan: string
  featured?: boolean
}

const DESKTOP_BENTO_ORDER: SkillCategoryMeta[] = [
  // Row 1 — Core Engineering (5 + 4 + 3 = 12)
  { key: "frontend", icon: Code2, desktopSpan: "lg:col-span-5", featured: true },
  { key: "backend", icon: Server, desktopSpan: "lg:col-span-4" },
  { key: "languages", icon: Braces, desktopSpan: "lg:col-span-3" },
  // Row 2 — UI, Data & State (4 + 5 + 3 = 12)
  { key: "styling", icon: Paintbrush, desktopSpan: "lg:col-span-4" },
  { key: "databases", icon: Database, desktopSpan: "lg:col-span-5" },
  { key: "state", icon: Workflow, desktopSpan: "lg:col-span-3" },
  // Row 3 — AI & Workflow (6 + 6 = 12)
  { key: "ai", icon: Sparkles, desktopSpan: "lg:col-span-6" },
  { key: "tools", icon: Layers3, desktopSpan: "lg:col-span-6" },
]

const ICON_BY_KEY: Record<SkillCategoryKey, typeof Braces> = {
  languages: Braces,
  frontend: Code2,
  styling: Paintbrush,
  backend: Server,
  databases: Database,
  state: Workflow,
  ai: Sparkles,
  tools: Layers3,
}

interface MobileDomainGroup {
  id: string
  label: { en: string; vi: string }
  keys: SkillCategoryKey[]
}

const MOBILE_DOMAINS: MobileDomainGroup[] = [
  {
    id: "frontend",
    label: { en: "Frontend", vi: "Frontend" },
    keys: ["frontend", "styling", "state"],
  },
  {
    id: "backend",
    label: { en: "Backend", vi: "Backend" },
    keys: ["languages", "backend", "databases"],
  },
  {
    id: "tools",
    label: { en: "AI & Tools", vi: "AI & Công cụ" },
    keys: ["ai", "tools"],
  },
]

export default function SkillSection() {
  const locale = useLocale()
  const isVi = locale === "vi"
  const content = getSkillContent(locale)
  const ref = useRef<HTMLDivElement>(null)
  const [activeDomainIndex, setActiveDomainIndex] = useState(0)
  const isInView = useInView(ref, { once: true, amount: 0.2 })
  const prefersReducedMotion = useReducedMotion()

  const totalSkillsCount = useMemo(
    () =>
      DESKTOP_BENTO_ORDER.reduce(
        (sum, entry) => sum + content.skills[entry.key].items.length,
        0,
      ),
    [content],
  )

  const summaryLabel = isVi
    ? `${DESKTOP_BENTO_ORDER.length} nhóm · ${totalSkillsCount} công nghệ`
    : `${DESKTOP_BENTO_ORDER.length} areas · ${totalSkillsCount} technologies`

  const activeDomain = MOBILE_DOMAINS[activeDomainIndex] ?? MOBILE_DOMAINS[0]
  const nextDomainIndex = (activeDomainIndex + 1) % MOBILE_DOMAINS.length
  const nextDomain = MOBILE_DOMAINS[nextDomainIndex]

  return (
    <section id="skill" className="snap-section viewport-fit-section">
      <div ref={ref} className="section-inner">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.45, ease: EASE_UI }}
          className="flex h-full max-h-[660px] min-h-0 w-full flex-col md:max-h-[760px] lg:max-h-[610px]"
        >
          {/* Section Header */}
          <div className="mb-3 flex shrink-0 flex-col justify-between gap-1 md:mb-5 md:flex-row md:items-end lg:mb-5">
            <div>
              <h2 className="text-xl font-semibold tracking-[-0.025em] leading-[1.12] text-foreground sm:text-2xl md:text-3xl lg:text-[2.25rem]">
                {content.title} {content.titleHighlight}
              </h2>
              <p className="mt-1 line-clamp-2 max-w-[56ch] text-xs leading-[1.45] text-muted-foreground sm:text-sm lg:mt-1.5 lg:text-[15px]">
                {content.description}
              </p>
            </div>

            <p className="hidden shrink-0 text-xs text-muted-foreground tabular-nums md:block lg:text-[13px]">
              {summaryLabel}
            </p>
          </div>

          {/* Mobile Layout (< 768px): 3 Balanced Domain Tabs + Full-Height Divided Surface */}
          <div className="flex min-h-0 flex-1 flex-col gap-3 md:hidden">
            <div
              role="tablist"
              aria-label={`${content.title} ${content.titleHighlight}`}
              className="grid shrink-0 grid-cols-3 gap-1.5 rounded-xl border border-white/[0.08] bg-card/70 p-1"
            >
              {MOBILE_DOMAINS.map((domain, index) => {
                const isActive = index === activeDomainIndex
                const domainItemCount = domain.keys.reduce(
                  (sum, key) => sum + content.skills[key].items.length,
                  0,
                )
                return (
                  <button
                    key={domain.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveDomainIndex(index)}
                    className={cn(
                      "relative flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground/80",
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="skill-mobile-tab"
                        transition={{ type: "spring", bounce: 0, duration: 0.25 }}
                        className="absolute inset-0 rounded-lg border border-white/14 bg-background"
                      />
                    )}
                    <span className="relative z-10 truncate">
                      {isVi ? domain.label.vi : domain.label.en}
                    </span>
                    <span
                      className={cn(
                        "relative z-10 shrink-0 text-[10px] tabular-nums",
                        isActive ? "text-accent" : "text-muted-foreground/75",
                      )}
                    >
                      {domainItemCount}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="studio-surface flex min-h-0 flex-1 flex-col overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeDomain.id}
                  role="tabpanel"
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: prefersReducedMotion ? 0.12 : 0.2, ease: EASE_UI }}
                  className="panel-scroll flex min-h-0 flex-1 flex-col divide-y divide-white/[0.08] overflow-y-auto"
                >
                  {activeDomain.keys.map((key, idx) => {
                    const category = content.skills[key]
                    const Icon = ICON_BY_KEY[key]
                    const isLead = idx === 0

                    return (
                      <div
                        key={key}
                        className="flex flex-1 flex-col justify-center px-4 py-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <Icon
                              className={cn(
                                "h-4 w-4 shrink-0",
                                isLead ? "text-accent" : "text-muted-foreground",
                              )}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            <h3 className="truncate text-[13px] font-medium text-foreground">
                              {category.category}
                            </h3>
                          </div>
                          <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                            {category.items.length}
                          </span>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {category.items.map((item) => (
                            <span
                              key={`${key}-${item}`}
                              className="rounded-md bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-foreground/88"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </motion.div>
              </AnimatePresence>

              <div className="flex shrink-0 items-center justify-between border-t border-white/[0.08] bg-white/[0.015] px-4 py-2.5 text-[11px] text-muted-foreground">
                <span className="tabular-nums">{summaryLabel}</span>
                <button
                  type="button"
                  onClick={() => setActiveDomainIndex(nextDomainIndex)}
                  className="inline-flex items-center gap-1 font-medium text-foreground/85 transition-colors hover:text-accent"
                >
                  <span>{isVi ? nextDomain.label.vi : nextDomain.label.en}</span>
                  <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>

          {/* Tablet (2x4) & Desktop (12-col Asymmetric 3-Row Architectural Bento) */}
          <div className="hidden min-h-0 flex-1 gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.08] md:grid md:grid-cols-2 md:grid-rows-4 lg:grid-cols-12 lg:grid-rows-[1.15fr_1fr_1fr]">
            {DESKTOP_BENTO_ORDER.map((entry) => {
              const category = content.skills[entry.key]
              const Icon = entry.icon

              return (
                <article
                  key={entry.key}
                  className={cn(
                    "group flex h-full min-h-0 flex-col justify-start gap-3.5 p-4 transition-colors duration-150 lg:gap-4 lg:p-5 xl:p-6",
                    entry.desktopSpan,
                    entry.featured
                      ? "bg-card hover:bg-[#19191f]"
                      : "bg-background hover:bg-card/85",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          entry.featured
                            ? "text-accent"
                            : "text-muted-foreground group-hover:text-foreground/80",
                        )}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <h3 className="truncate text-sm font-medium leading-snug text-foreground xl:text-[15px]">
                        {category.category}
                      </h3>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground/80 tabular-nums">
                      {category.items.length}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 lg:gap-2">
                    {category.items.map((item) => (
                      <span
                        key={`${entry.key}-${item}`}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-xs font-medium text-foreground/88 lg:text-[13px]",
                          entry.featured
                            ? "bg-white/[0.06]"
                            : "bg-white/[0.04]",
                        )}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
