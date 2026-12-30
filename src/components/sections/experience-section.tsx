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
import { useActiveSection } from "@/components/layout/active-section-context"
import {
  getCompanyInitials,
  getExperiences,
  type LogoBackground,
  type ResolvedExperience,
} from "@/lib/experience"
import { cn } from "@/lib/utils"

const EASE_UI = [0.16, 1, 0.3, 1] as const

const LOGO_SIZE_CLASSES = {
  sm: "h-8 w-8 rounded-lg text-[11px]",
  md: "h-10 w-10 rounded-lg text-xs",
  lg: "h-12 w-12 sm:h-14 sm:w-14 rounded-xl text-sm sm:text-base",
} as const

const LOGO_BG_CLASSES: Record<LogoBackground, string> = {
  light: "bg-white/95 border-white/25 text-neutral-900",
  dark: "bg-[#1b1b21] border-white/12 text-foreground",
  glass: "bg-white/[0.06] border-white/12 text-foreground",
}

function CompanyLogo({
  company,
  logo,
  logoBg,
  size = "md",
}: {
  company: string
  logo?: string
  logoBg: LogoBackground
  size?: keyof typeof LOGO_SIZE_CLASSES
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = Boolean(logo) && failedSrc !== logo
  const initials = getCompanyInitials(company)

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden border",
        LOGO_SIZE_CLASSES[size],
        showImage
          ? LOGO_BG_CLASSES[logoBg]
          : "border-white/12 bg-[#1c1c22] text-foreground/90",
      )}
    >
      {showImage && logo ? (
        <Image
          src={logo}
          alt={`${company} logo`}
          fill
          sizes={size === "lg" ? "56px" : "40px"}
          unoptimized
          onError={() => setFailedSrc(logo)}
          className="object-contain p-1.5"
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
  const mobileItemRefs = useRef<Array<HTMLButtonElement | null>>([])

  const isInView = useInView(sectionRef, { once: true, amount: 0.2 })

  const experiences = useMemo(() => getExperiences(locale), [locale])
  const [activeIndex, setActiveIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [overviewOpen, setOverviewOpen] = useState(false)

  const safeIndex = Math.min(activeIndex, Math.max(0, experiences.length - 1))
  const activeExperience: ResolvedExperience | undefined = experiences[safeIndex]

  const selectStep = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= experiences.length || nextIndex === safeIndex) return
    setDirection(nextIndex > safeIndex ? 1 : -1)
    setActiveIndex(nextIndex)
  }

  useEffect(() => {
    desktopItemRefs.current[safeIndex]?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "nearest",
    })
    mobileItemRefs.current[safeIndex]?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      inline: "center",
      block: "nearest",
    })
  }, [safeIndex, prefersReducedMotion])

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
        : { opacity: 0, y: dir > 0 ? 12 : -12 },
    center: {
      opacity: 1,
      y: 0,
      transition: { duration: prefersReducedMotion ? 0.12 : 0.24, ease: EASE_UI },
    },
    exit: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : {
            opacity: 0,
            y: dir > 0 ? -10 : 10,
            transition: { duration: 0.16, ease: EASE_UI },
          },
  }

  return (
    <section id="experience" className="snap-section">
      <div ref={sectionRef} className="section-inner">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.48, ease: EASE_UI }}
        >
          {/* Section Header */}
          <div className="mb-5 flex flex-col justify-between gap-3 sm:mb-7 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.025em] leading-[1.1] text-foreground sm:text-4xl">
                {t("title")} {t("titleHighlight")}
              </h2>
              <p className="mt-1.5 max-w-[56ch] text-sm text-muted-foreground sm:text-base">
                {t("description")}
              </p>
            </div>

            {experiences.length > 1 && (
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <div className="flex items-center gap-1">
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
                  className="h-8 gap-1.5 rounded-lg px-2.5 text-xs text-muted-foreground hover:bg-white/[0.06] hover:text-foreground"
                >
                  <List className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {t("viewDetails")}
                </Button>
              </div>
            )}
          </div>

          {/* Interactive Split Layout */}
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-8">
            {/* Mobile Company Strip */}
            <div className="panel-scroll -mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-1 lg:hidden">
              {experiences.map((item, index) => {
                const isActive = index === safeIndex
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      mobileItemRefs.current[index] = el
                    }}
                    type="button"
                    onClick={() => selectStep(index)}
                    aria-current={isActive ? "step" : undefined}
                    className={cn(
                      "flex min-w-[185px] max-w-[220px] shrink-0 snap-start items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors",
                      isActive
                        ? "border-white/20 bg-card text-foreground"
                        : "border-white/[0.07] bg-transparent text-muted-foreground hover:bg-white/[0.03]",
                    )}
                  >
                    <CompanyLogo
                      company={item.company}
                      logo={item.logo}
                      logoBg={item.logoBg}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-foreground">
                        {item.company}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {item.role}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Desktop Open Index List */}
            <div className="hidden lg:col-span-5 lg:block">
              <div className="panel-scroll max-h-[380px] overflow-y-auto pr-1">
                <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                  {experiences.map((item, index) => {
                    const isActive = index === safeIndex
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          desktopItemRefs.current[index] = el
                        }}
                        type="button"
                        onClick={() => selectStep(index)}
                        aria-current={isActive ? "step" : undefined}
                        className="group relative flex w-full items-center gap-3.5 px-3 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                            className="absolute bottom-2 left-0 top-2 w-[2px] rounded-full bg-accent"
                          />
                        )}

                        <CompanyLogo
                          company={item.company}
                          logo={item.logo}
                          logoBg={item.logoBg}
                          size="md"
                        />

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

                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {item.role}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground/75">
                            {item.period}
                          </p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Right Detail Panel */}
            <div className="studio-surface p-5 sm:p-6 lg:col-span-7 lg:p-7">
              <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                <motion.article
                  key={activeExperience.id}
                  custom={direction}
                  variants={detailVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="flex w-full flex-col"
                >
                  <div className="flex items-start gap-3.5 sm:gap-4">
                    <CompanyLogo
                      company={activeExperience.company}
                      logo={activeExperience.logo}
                      logoBg={activeExperience.logoBg}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        {activeExperience.companyUrl ? (
                          <a
                            href={activeExperience.companyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-sm font-medium text-accent transition-colors hover:underline"
                          >
                            <span>{activeExperience.company}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </a>
                        ) : (
                          <span className="text-sm font-medium text-accent">
                            {activeExperience.company}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
                        {activeExperience.role}
                      </h3>

                      {metaParts.length > 0 && (
                        <p className="mt-1 text-xs text-muted-foreground sm:text-[13px]">
                          {metaParts.join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-[1.6] text-foreground/85 sm:text-[15px]">
                    {activeExperience.description}
                  </p>

                  {activeExperience.responsibilities.length > 0 && (
                    <div className="mt-4 border-t border-white/[0.08] pt-4">
                      <h4 className="mb-2 text-xs font-medium text-muted-foreground">
                        {t("responsibilities")}
                      </h4>
                      <ul className="panel-scroll max-h-[110px] space-y-2 overflow-y-auto pr-1.5 sm:max-h-[165px]">
                        {activeExperience.responsibilities.map((item, idx) => (
                          <li
                            key={`${activeExperience.id}-resp-${idx}`}
                            className="flex gap-2.5 text-xs leading-6 text-foreground/80 sm:text-sm"
                          >
                            <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-foreground/45" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {activeExperience.technologies.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5 border-t border-white/[0.08] pt-4">
                      {activeExperience.technologies.map((tech) => (
                        <span
                          key={`${activeExperience.id}-tech-${tech}`}
                          className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-foreground/85"
                        >
                          {tech}
                        </span>
                      ))}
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
                    "flex w-full items-start gap-3.5 py-4 text-left transition-colors hover:bg-white/[0.02] px-2 rounded-lg",
                    isActive && "bg-white/[0.03]",
                  )}
                >
                  <CompanyLogo
                    company={item.company}
                    logo={item.logo}
                    logoBg={item.logoBg}
                    size="md"
                  />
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
