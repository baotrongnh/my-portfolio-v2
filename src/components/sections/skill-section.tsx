"use client"

import { useMemo, useRef, useState } from "react"
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react"
import { useLocale, useTranslations } from "next-intl"
import {
  ArrowUpRight,
  Braces,
  ChevronRight,
  Code2,
  Database,
  Layers3,
  Paintbrush,
  Server,
  ShieldCheck,
  Sparkles,
  Workflow,
  X,
} from "lucide-react"
import { useSectionActions } from "@/components/providers/active-section-provider"
import { getProjects, type Project } from "@/lib/projects"
import {
  getProjectsForSkill,
  getSkillContent,
  type SkillCategoryKey,
} from "@/lib/skills"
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
  // Row 2 — UI, Data & State (4 + 4 + 4 = 12)
  { key: "styling", icon: Paintbrush, desktopSpan: "lg:col-span-4" },
  { key: "databases", icon: Database, desktopSpan: "lg:col-span-4" },
  { key: "state", icon: Workflow, desktopSpan: "lg:col-span-4" },
  // Row 3 — AI, Tools & New IT Audit Catalog (5 + 4 + 3 = 12)
  { key: "ai", icon: Sparkles, desktopSpan: "lg:col-span-5" },
  { key: "tools", icon: Layers3, desktopSpan: "lg:col-span-4" },
  { key: "audit", icon: ShieldCheck, desktopSpan: "lg:col-span-3" },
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
  audit: ShieldCheck,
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
    label: { en: "AI & Audit", vi: "AI & Khác" },
    keys: ["ai", "tools", "audit"],
  },
]

export default function SkillSection() {
  const locale = useLocale()
  const isVi = locale === "vi"
  const t = useTranslations("SkillSection")
  const content = getSkillContent(locale)
  const projects = useMemo(() => getProjects(locale), [locale])
  const { openProjectByKey } = useSectionActions()

  const ref = useRef<HTMLDivElement>(null)
  const [activeDomainIndex, setActiveDomainIndex] = useState(0)
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null)
  const isInView = useInView(ref, { once: true, amount: 0.2 })
  const prefersReducedMotion = useReducedMotion()

  // Precompute skill -> matching projects map cleanly once per locale
  const projectsBySkill = useMemo(() => {
    const map = new Map<string, Project[]>()
    DESKTOP_BENTO_ORDER.forEach(({ key }) => {
      content.skills[key].items.forEach((item) => {
        const matches = getProjectsForSkill(item, projects)
        if (matches.length > 0) {
          map.set(item, matches)
        }
      })
    })
    return map
  }, [content, projects])

  const selectedProjects = useMemo(
    () => (selectedSkill ? (projectsBySkill.get(selectedSkill) ?? []) : []),
    [selectedSkill, projectsBySkill],
  )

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

  const toggleSkill = (skill: string) => {
    if (!projectsBySkill.has(skill)) return
    setSelectedSkill((prev) => (prev === skill ? null : skill))
  }

  const handleJumpToProject = (projectKey: string) => {
    setSelectedSkill(null)
    openProjectByKey(projectKey)
  }

  const renderSkillChip = (
    categoryKey: SkillCategoryKey,
    item: string,
    featured = false,
    compact = false,
  ) => {
    const matches = projectsBySkill.get(item)
    const isInteractive = Boolean(matches && matches.length > 0)
    const isSelected = selectedSkill === item

    if (!isInteractive) {
      return (
        <span
          key={`${categoryKey}-${item}`}
          className={cn(
            "rounded-md font-medium text-foreground/82",
            compact ? "px-2.5 py-1 text-xs" : "px-2.5 py-1 text-xs lg:text-[13px]",
            featured ? "bg-white/[0.06]" : "bg-white/[0.04]",
          )}
        >
          {item}
        </span>
      )
    }

    return (
      <button
        key={`${categoryKey}-${item}`}
        type="button"
        onClick={() => toggleSkill(item)}
        aria-pressed={isSelected}
        title={t("usedIn", { count: matches!.length })}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          compact ? "px-2.5 py-1 text-xs" : "px-2.5 py-1 text-xs lg:text-[13px]",
          isSelected
            ? "border-accent/70 bg-accent/15 text-foreground"
            : featured
              ? "border-white/[0.09] bg-white/[0.07] text-foreground/92 hover:border-accent/50 hover:bg-accent/10 hover:text-foreground"
              : "border-white/[0.07] bg-white/[0.05] text-foreground/90 hover:border-accent/50 hover:bg-accent/10 hover:text-foreground",
        )}
      >
        <span>{item}</span>
        <span
          aria-hidden="true"
          className={cn(
            "h-1.5 w-1.5 rounded-full transition-colors",
            isSelected ? "bg-accent" : "bg-accent/65",
          )}
        />
      </button>
    )
  }

  return (
    <section id="skill" className="snap-section viewport-fit-section">
      <div ref={ref} className="section-inner">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.45, ease: EASE_UI }}
          className="relative flex h-full max-h-[660px] min-h-0 w-full flex-col md:max-h-[760px] lg:max-h-[615px]"
        >
          {/* Section Header — Desktop Skill->Project bar docks right here so it NEVER collides with the bottom Dock */}
          <div className="mb-2.5 flex shrink-0 flex-col justify-between gap-1.5 md:mb-3.5 md:flex-row md:items-end lg:mb-4">
            <div className="min-w-0">
              <h2 className="text-xl font-semibold tracking-[-0.025em] leading-[1.15] text-foreground sm:text-2xl md:text-3xl lg:text-[2.25rem]">
                {content.title} {content.titleHighlight}
              </h2>
              <p className="mt-1 max-w-[54ch] text-xs leading-[1.42] text-muted-foreground sm:text-sm lg:mt-1.5 lg:text-[15px]">
                {content.description}
              </p>
            </div>

            <div className="hidden shrink-0 items-center justify-end md:flex">
              <AnimatePresence mode="wait" initial={false}>
                {selectedSkill && selectedProjects.length > 0 ? (
                  <motion.div
                    key={`desktop-skill-links-${selectedSkill}`}
                    initial={
                      prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }
                    }
                    transition={{ duration: 0.18, ease: EASE_UI }}
                    className="flex max-w-[520px] flex-wrap items-center justify-end gap-1.5 rounded-xl border border-accent/45 bg-[#15151c]/95 px-3 py-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-md"
                  >
                    <span className="text-xs font-semibold text-accent">
                      {selectedSkill}
                    </span>
                    <span className="text-xs text-muted-foreground">·</span>
                    {selectedProjects.map((project) => (
                      <button
                        key={`skill-jump-desktop-${project.key}`}
                        type="button"
                        onClick={() => handleJumpToProject(project.key)}
                        aria-label={`${t("jumpHint")}: ${project.title}`}
                        className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:border-accent/65 hover:bg-accent/15 hover:text-foreground"
                      >
                        <span>{project.title}</span>
                        <ArrowUpRight className="h-3 w-3 text-accent" strokeWidth={2} />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setSelectedSkill(null)}
                      aria-label={t("clearFilter")}
                      className="ml-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </motion.div>
                ) : (
                  <motion.p
                    key="desktop-skill-summary"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="text-xs text-muted-foreground tabular-nums lg:text-[13px]"
                  >
                    {summaryLabel}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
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
                    onClick={() => {
                      setActiveDomainIndex(index)
                      setSelectedSkill(null)
                    }}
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
                    const isCatalogOnly = category.items.length === 0

                    return (
                      <div
                        key={key}
                        className="flex shrink-0 flex-1 flex-col justify-center px-3.5 py-2.5 sm:px-4 sm:py-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <Icon
                              className={cn(
                                "h-4 w-4 shrink-0",
                                isLead || isCatalogOnly
                                  ? "text-accent"
                                  : "text-muted-foreground",
                              )}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            <h3 className="truncate text-[13px] font-medium text-foreground">
                              {category.category}
                            </h3>
                          </div>
                          {isCatalogOnly ? (
                            <span className="shrink-0 rounded-full border border-accent/35 bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">
                              {t("exploringBadge")}
                            </span>
                          ) : (
                            <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                              {category.items.length}
                            </span>
                          )}
                        </div>

                        {isCatalogOnly && category.note ? (
                          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                            {category.note}
                          </p>
                        ) : (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {category.items.map((item) =>
                              renderSkillChip(key, item, isLead, true),
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </motion.div>
              </AnimatePresence>

              {/* Mobile Skill->Project inline strip cleanly docked right above card footer (zero Dock overlap) */}
              <AnimatePresence initial={false}>
                {selectedSkill && selectedProjects.length > 0 && (
                  <motion.div
                    key={`mobile-skill-links-${selectedSkill}`}
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    transition={{ duration: 0.18, ease: EASE_UI }}
                    className="flex shrink-0 items-center justify-between gap-2 border-t border-accent/35 bg-accent/[0.08] px-3.5 py-2"
                  >
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-accent">
                        {selectedSkill}:
                      </span>
                      {selectedProjects.map((project) => (
                        <button
                          key={`skill-jump-mobile-${project.key}`}
                          type="button"
                          onClick={() => handleJumpToProject(project.key)}
                          aria-label={`${t("jumpHint")}: ${project.title}`}
                          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#15151c]/90 px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-accent/65 hover:bg-accent/15"
                        >
                          <span>{project.title}</span>
                          <ArrowUpRight className="h-3 w-3 text-accent" strokeWidth={2} />
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedSkill(null)}
                      aria-label={t("clearFilter")}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-white/10 hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex shrink-0 items-center justify-between border-t border-white/[0.08] bg-white/[0.015] px-4 py-2.5 text-[11px] text-muted-foreground">
                <span className="tabular-nums">{summaryLabel}</span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDomainIndex(nextDomainIndex)
                    setSelectedSkill(null)
                  }}
                  className="inline-flex items-center gap-1 font-medium text-foreground/85 transition-colors hover:text-accent"
                >
                  <span>{isVi ? nextDomain.label.vi : nextDomain.label.en}</span>
                  <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>

          {/* Tablet (3x3) & Desktop (12-col Asymmetric 3-Row Architectural Bento) */}
          <div className="panel-scroll hidden min-h-0 flex-1 overflow-y-auto rounded-2xl border border-white/[0.08] bg-white/[0.08] md:block">
            <div className="grid min-h-full gap-px md:grid-cols-3 lg:grid-cols-12">
              {DESKTOP_BENTO_ORDER.map((entry) => {
                const category = content.skills[entry.key]
                const Icon = entry.icon
                const isCatalogOnly = category.items.length === 0

                return (
                  <article
                    key={entry.key}
                    className={cn(
                      "group flex flex-col justify-start gap-2 p-3 transition-colors duration-150 lg:gap-2.5 lg:p-3.5 xl:gap-3 xl:p-5",
                      entry.desktopSpan,
                      entry.featured
                        ? "bg-card hover:bg-[#19191f]"
                        : "bg-background hover:bg-card/85",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            entry.featured || isCatalogOnly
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
                      {isCatalogOnly ? (
                        <span className="shrink-0 rounded-full border border-accent/35 bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">
                          {t("exploringBadge")}
                        </span>
                      ) : (
                        <span className="shrink-0 text-xs text-muted-foreground/80 tabular-nums">
                          {category.items.length}
                        </span>
                      )}
                    </div>

                    {isCatalogOnly && category.note ? (
                      <p className="text-xs leading-relaxed text-muted-foreground lg:text-[13px]">
                        {category.note}
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 lg:gap-1.5 xl:gap-2">
                        {category.items.map((item) =>
                          renderSkillChip(entry.key, item, entry.featured),
                        )}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
