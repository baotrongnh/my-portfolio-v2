"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react"
import { useLocale, useTranslations } from "next-intl"
import { ArrowUpRight, ChevronLeft, ChevronRight, List } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useActiveSection } from "@/components/providers/active-section-provider"
import {
  getCompanyInitials,
  getExperiences,
  type ResolvedExperience,
} from "@/lib/experience"
import { cn } from "@/lib/utils"

const EASE_UI = [0.16, 1, 0.3, 1] as const

const LOGO_SIZE_CLASSES = {
  xs: "h-6 w-6 rounded-md text-[10px]",
  sm: "h-8 w-8 rounded-lg text-[11px]",
  md: "h-10 w-10 rounded-lg text-xs",
  lg: "h-11 w-11 sm:h-12 sm:w-12 lg:h-14 lg:w-14 rounded-xl text-sm sm:text-base",
} as const

function CompanyLogo({
  company,
  logo,
  size = "md",
}: {
  company: string
  logo?: string
  size?: keyof typeof LOGO_SIZE_CLASSES
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = Boolean(logo) && failedSrc !== logo
  const initials = getCompanyInitials(company)

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-white/[0.04]",
        LOGO_SIZE_CLASSES[size],
        !showImage && "text-foreground/90",
      )}
    >
      {showImage && logo ? (
        <Image
          src={logo}
          alt={`${company} logo`}
          width={56}
          height={56}
          sizes="56px"
          quality={90}
          onError={() => setFailedSrc(logo)}
          className="h-full w-full object-cover object-center"
        />
      ) : (
        <span className="font-medium tracking-wide select-none">{initials}</span>
      )}
    </div>
  )
}

export default function ExperienceSection() {
  const t = useTranslations("ExperienceSection")
  const locale = useLocale()
  const prefersReducedMotion = useReducedMotion()
  const { activeSection } = useActiveSection()

  const sectionRef = useRef<HTMLDivElement>(null)
  const desktopItemRefs = useRef<Array<HTMLButtonElement | null>>([])
  const compactItemRefs = useRef<Array<HTMLButtonElement | null>>([])
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null)

  const isInView = useInView(sectionRef, { once: true, amount: 0.2 })

  const experiences = useMemo(() => getExperiences(locale), [locale])
  const [activeIndex, setActiveIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [overviewOpen, setOverviewOpen] = useState(false)

  const safeIndex = Math.min(activeIndex, Math.max(0, experiences.length - 1))
  const activeExperience: ResolvedExperience | undefined = experiences[safeIndex]
  const useCompactGrid = experiences.length <= 3

  const selectStep = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= experiences.length || nextIndex === safeIndex) return
    setDirection(nextIndex > safeIndex ? 1 : -1)
    setActiveIndex(nextIndex)
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return
    swipeStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = swipeStartRef.current
    swipeStartRef.current = null
    if (!start || e.changedTouches.length !== 1) return
    const dx = e.changedTouches[0].clientX - start.x
    const dy = e.changedTouches[0].clientY - start.y
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      if (dx < 0) selectStep(safeIndex + 1)
      else selectStep(safeIndex - 1)
    }
  }

  useEffect(() => {
    desktopItemRefs.current[safeIndex]?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "nearest",
    })
    if (!useCompactGrid) {
      compactItemRefs.current[safeIndex]?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        inline: "center",
        block: "nearest",
      })
    }
  }, [safeIndex, prefersReducedMotion, useCompactGrid])

  useEffect(() => {
    if (activeSection !== "experience" || experiences.length <= 1) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (overviewOpen) return
      if (document.querySelector('[data-slot="dialog-content"][data-state="open"]')) return
      const tagName = (event.target as HTMLElement | null)?.tagName
      if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") return

      if (event.key === "ArrowRight") {
        event.preventDefault()
        setDirection(1)
        setActiveIndex((prev) => Math.min(experiences.length - 1, prev + 1))
      } else if (event.key === "ArrowLeft") {
        event.preventDefault()
        setDirection(-1)
        setActiveIndex((prev) => Math.max(0, prev - 1))
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [activeSection, experiences.length, overviewOpen])

  if (!activeExperience) return null

  const metaParts = [
    activeExperience.period,
    activeExperience.location,
    activeExperience.employmentType,
  ].filter(Boolean)

  const detailVariants = {
    enter: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : { opacity: 0, y: dir > 0 ? 10 : -10 },
    center: {
      opacity: 1,
      y: 0,
      transition: { duration: prefersReducedMotion ? 0.12 : 0.22, ease: EASE_UI },
    },
    exit: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : {
            opacity: 0,
            y: dir > 0 ? -8 : 8,
            transition: { duration: 0.14, ease: EASE_UI },
          },
  }

  return (
    <section id="experience" className="snap-section viewport-fit-section">
      <div ref={sectionRef} className="section-inner">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.45, ease: EASE_UI }}
          className="flex h-full max-h-[660px] min-h-0 w-full flex-col md:max-h-[760px] lg:max-h-[630px]"
        >
          {/* Section Header */}
          <div className="mb-2.5 shrink-0 md:mb-5 lg:mb-5">
            <div className="flex items-center justify-between gap-2 md:items-end">
              <h2 className="text-xl font-semibold tracking-[-0.025em] leading-[1.12] text-foreground sm:text-2xl md:text-3xl lg:text-[2.25rem]">
                {t("title")} {t("titleHighlight")}
              </h2>

              {experiences.length > 1 && (
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  <div className="hidden items-center gap-1 md:flex">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={() => selectStep(safeIndex - 1)}
                      disabled={safeIndex === 0}
                      aria-label={t("previous")}
                      className="h-8 w-8 rounded-lg border-white/12 bg-transparent hover:bg-white/[0.06]"
                    >
                      <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={() => selectStep(safeIndex + 1)}
                      disabled={safeIndex === experiences.length - 1}
                      aria-label={t("next")}
                      className="h-8 w-8 rounded-lg border-white/12 bg-transparent hover:bg-white/[0.06]"
                    >
                      <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setOverviewOpen(true)}
                    className="h-8 gap-1.5 rounded-lg border border-white/[0.08] px-2.5 text-xs text-muted-foreground hover:bg-white/[0.06] hover:text-foreground md:border-transparent"
                  >
                    <List className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span>{t("viewDetails")}</span>
                  </Button>
                </div>
              )}
            </div>

            <p className="mt-1 max-w-[60ch] text-xs leading-[1.45] text-muted-foreground sm:text-sm lg:mt-1.5 lg:text-[15px]">
              {t("description")}
            </p>
          </div>

          {/* Interactive Split Workspace */}
          <div className="flex min-h-0 flex-1 flex-col gap-3 md:gap-4 lg:grid lg:grid-cols-12 lg:gap-7">
            {/* Mobile & Tablet Company Switcher */}
            <div
              className={cn(
                "shrink-0 lg:hidden",
                useCompactGrid
                  ? "flex gap-2 md:grid md:grid-cols-3"
                  : "experience-company-carousel -mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1",
              )}
              role="tablist"
              aria-label={t("experienceTitle")}
            >
              {experiences.map((item, index) => {
                const isActive = index === safeIndex
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      compactItemRefs.current[index] = el
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectStep(index)}
                    className={cn(
                      "relative flex min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:justify-start md:gap-3 md:px-3.5 md:py-2.5",
                      useCompactGrid ? "flex-auto md:flex-none" : "w-[11rem] shrink-0 snap-start",
                      isActive
                        ? "border-white/20 bg-card text-foreground"
                        : "border-white/[0.08] bg-white/[0.015] text-muted-foreground hover:bg-white/[0.04]",
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="experience-compact-indicator"
                        transition={{ type: "spring", bounce: 0, duration: 0.26 }}
                        className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-accent"
                      />
                    )}
                    <CompanyLogo company={item.company} logo={item.logo} size="xs" />
                    <div className="min-w-0 md:flex-1">
                      <p
                        className={cn(
                          "truncate text-xs font-medium md:text-sm",
                          isActive ? "text-foreground" : "text-foreground/75",
                        )}
                      >
                        {item.company}
                      </p>
                      <p className="hidden truncate text-xs text-muted-foreground md:block">
                        {item.role}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Desktop Index Column (4 cols) */}
            <div className="hidden min-h-0 flex-col lg:col-span-4 lg:flex">
              <div
                className="panel-scroll min-h-0 flex-1 overflow-y-auto pr-1"
                role="tablist"
                aria-orientation="vertical"
                aria-label={t("experienceTitle")}
              >
                <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                  {experiences.map((item, index) => {
                    const isActive = index === safeIndex
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          desktopItemRefs.current[index] = el
                        }}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => selectStep(index)}
                        className="group relative flex w-full items-center gap-3.5 px-3.5 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {isActive && (
                          <motion.span
                            layoutId="experience-active-row"
                            transition={{ type: "spring", bounce: 0, duration: 0.28 }}
                            className="absolute inset-0 -z-10 bg-card"
                          />
                        )}
                        {isActive && (
                          <motion.span
                            layoutId="experience-active-bar"
                            transition={{ type: "spring", bounce: 0, duration: 0.28 }}
                            className="absolute bottom-2.5 left-0 top-2.5 w-[2px] rounded-full bg-accent"
                          />
                        )}

                        <CompanyLogo company={item.company} logo={item.logo} size="md" />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                "truncate text-sm font-medium transition-colors",
                                isActive
                                  ? "text-foreground"
                                  : "text-foreground/75 group-hover:text-foreground",
                              )}
                            >
                              {item.company}
                            </span>
                            {item.current && (
                              <span className="shrink-0 text-[11px] font-medium text-accent">
                                {t("currentBadge")}
                              </span>
                            )}
                          </div>

                          <p className="mt-0.5 truncate text-[13px] text-foreground/75">
                            {item.role}
                          </p>
                          <p className="mt-1 truncate text-xs text-muted-foreground tabular-nums">
                            {item.period}
                          </p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mt-auto flex shrink-0 items-center justify-between border-t border-white/[0.08] pt-3.5 text-xs text-muted-foreground">
                <span>{t("rolesCount", { count: experiences.length })}</span>
                <span className="tabular-nums">
                  {safeIndex + 1} / {experiences.length}
                </span>
              </div>
            </div>

            {/* Detail Panel — Primary Focal Point (8 cols on desktop, full remaining height on mobile/tablet; swipeable on touch) */}
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="studio-surface flex min-h-0 flex-1 flex-col overflow-hidden lg:col-span-8"
            >
              <AnimatePresence mode="wait" initial={false} custom={direction}>
                <motion.article
                  key={activeExperience.id}
                  role="tabpanel"
                  custom={direction}
                  variants={detailVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="flex h-full min-h-0 flex-col"
                >
                  {/* Top Identity Header */}
                  <div className="shrink-0 border-b border-white/[0.08] px-3.5 py-3 sm:px-6 sm:py-4 lg:px-7 lg:py-5">
                    <div className="flex items-start gap-3 sm:gap-4">
                      <CompanyLogo
                        company={activeExperience.company}
                        logo={activeExperience.logo}
                        size="lg"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                          {activeExperience.companyUrl ? (
                            <a
                              href={activeExperience.companyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-accent transition-colors hover:underline sm:text-sm"
                            >
                              <span>{activeExperience.company}</span>
                              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </a>
                          ) : (
                            <span className="text-xs font-medium text-accent sm:text-sm">
                              {activeExperience.company}
                            </span>
                          )}

                          {activeExperience.current && (
                            <span className="text-[11px] font-medium text-accent lg:hidden">
                              {t("currentBadge")}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-0.5 text-base font-semibold tracking-[-0.02em] leading-snug text-foreground sm:text-xl lg:text-[1.5rem]">
                          {activeExperience.role}
                        </h3>

                        {metaParts.length > 0 && (
                          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground sm:text-[13px]">
                            {metaParts.join(" · ")}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Middle Scrollable Body */}
                  <div className="panel-scroll min-h-0 flex-1 overflow-y-auto px-3.5 py-3 sm:px-6 sm:py-4 lg:px-7 lg:py-5">
                    <p className="text-[12.5px] leading-[1.5] text-foreground/88 sm:text-sm sm:leading-[1.58] lg:text-[15px] lg:leading-[1.6]">
                      {activeExperience.description}
                    </p>

                    {activeExperience.responsibilities.length > 0 && (
                      <div className="mt-3 border-t border-white/[0.06] pt-3 sm:mt-4 sm:pt-4">
                        <h4 className="mb-2 text-xs font-medium text-muted-foreground sm:mb-2.5">
                          {t("responsibilities")}
                        </h4>
                        <ul className="space-y-1.5 sm:space-y-2">
                          {activeExperience.responsibilities.map((item, idx) => (
                            <li
                              key={`${activeExperience.id}-resp-${idx}`}
                              className="flex gap-2.5 text-[12.5px] leading-[1.48] text-foreground/82 sm:text-[13.5px] sm:leading-[1.52] lg:text-sm lg:leading-[1.55]"
                            >
                              <span className="mt-[0.5rem] h-1 w-1 shrink-0 rounded-full bg-foreground/45" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Bottom Technologies Footer */}
                  {activeExperience.technologies.length > 0 && (
                    <div className="shrink-0 border-t border-white/[0.08] bg-white/[0.015] px-3.5 py-2.5 sm:px-6 sm:py-3.5 lg:px-7">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="mr-1 text-[11px] font-medium text-muted-foreground sm:text-xs">
                          {t("technologies")}
                        </span>
                        {activeExperience.technologies.map((tech) => (
                          <span
                            key={`${activeExperience.id}-tech-${tech}`}
                            className="rounded-md bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-foreground/88 sm:px-2.5 sm:py-1 sm:text-xs"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.article>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Overview Modal */}
      <Dialog open={overviewOpen} onOpenChange={setOverviewOpen}>
        <DialogContent className="panel-scroll max-h-[85vh] overflow-y-auto border-white/10 bg-card text-foreground sm:max-w-3xl">
          <DialogHeader className="pr-6 text-left">
            <DialogTitle className="text-xl font-semibold">
              {t("title")} {t("titleHighlight")}
            </DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>

          <div className="divide-y divide-white/[0.08]">
            {experiences.map((item, index) => {
              const isActive = index === safeIndex
              return (
                <button
                  key={`overview-${item.id}`}
                  type="button"
                  onClick={() => {
                    selectStep(index)
                    setOverviewOpen(false)
                  }}
                  className={cn(
                    "flex w-full items-start gap-3.5 rounded-lg px-2 py-4 text-left transition-colors hover:bg-white/[0.02]",
                    isActive && "bg-white/[0.03]",
                  )}
                >
                  <CompanyLogo company={item.company} logo={item.logo} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-accent">{item.company}</span>
                      <span className="text-xs text-muted-foreground">{item.period}</span>
                    </div>
                    <h4 className="mt-0.5 text-base font-medium text-foreground">{item.role}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {item.description}
                    </p>
                    {item.technologies.length > 0 && (
                      <p className="mt-2 text-xs text-foreground/70">
                        {item.technologies.join(" · ")}
                      </p>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
