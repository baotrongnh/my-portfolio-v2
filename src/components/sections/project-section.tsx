"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  Grid2x2,
  Maximize2,
} from "lucide-react"
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react"
import { useLocale, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  SELECT_PROJECT_EVENT,
  useActiveSection,
} from "@/components/providers/active-section-provider"
import { cn } from "@/lib/utils"
import { getProjects, type Project } from "@/lib/projects"

const EASE_UI = [0.16, 1, 0.3, 1] as const

type ProjectDialogView =
  | { type: "overview" }
  | { type: "project"; project: Project }
  | null

function getDisplayHost(project: Project): string {
  const raw = project.link || project.github
  if (!raw) return project.title.toLowerCase().replace(/\s+/g, "-")
  try {
    const parsed = new URL(raw)
    const host = parsed.hostname.replace(/^www\./, "")
    if (host === "github.com") {
      return `${host}${parsed.pathname}`.replace(/\/$/, "")
    }
    return host
  } catch {
    return raw.replace(/^https?:\/\//, "").replace(/\/$/, "")
  }
}

function getShortYear(duration: string): string {
  const years = duration.match(/\b20\d{2}\b/g)
  if (!years || years.length === 0) return duration
  const first = years[0]
  const last = years[years.length - 1]
  return first === last ? first : `${first}–${last}`
}

function BrowserPreviewFrame({
  project,
  onOpenPreview,
  previewLabel,
  compact = false,
}: {
  project: Project
  onOpenPreview: () => void
  previewLabel: string
  compact?: boolean
}) {
  const displayHost = getDisplayHost(project)
  const isBlankThumb = project.thumbnail.includes("blank-project-thumb")
  const isStandardAspect = project.key === "cih-lucky-race"

  return (
    <button
      type="button"
      onClick={onOpenPreview}
      aria-label={`${previewLabel}: ${project.title}`}
      className="group relative block w-full overflow-hidden rounded-xl border border-white/12 bg-[#141418] text-left shadow-[0_18px_44px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/22 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {/* Minimal Browser Chrome Bar */}
      <div
        className={cn(
          "flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#18181e]",
          compact ? "h-6 px-2.5" : "h-7 px-3",
        )}
      >
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-white/18" />
          <span className="h-2 w-2 rounded-full bg-white/18" />
          <span className="h-2 w-2 rounded-full bg-white/18" />
        </div>

        <span className="min-w-0 flex-1 truncate text-center font-mono text-[10px] text-muted-foreground/85 sm:text-[11px]">
          {displayHost}
        </span>

        <span className="flex shrink-0 items-center text-muted-foreground/70 transition-colors group-hover:text-foreground">
          <Maximize2 className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </div>

      {/* Crisp Uncropped Viewport */}
      <div
        className={cn(
          "relative w-full overflow-hidden bg-[#101014]",
          isStandardAspect ? "aspect-video" : "aspect-[1892/861]",
        )}
      >
        <Image
          src={project.thumbnail}
          alt={`${project.title} preview`}
          fill
          sizes="(max-width: 768px) 94vw, (max-width: 1200px) 62vw, 760px"
          quality={90}
          className={cn(
            "project-image transition-transform duration-300 ease-out group-hover:scale-[1.02]",
            isBlankThumb || isStandardAspect
              ? "object-cover object-center"
              : "object-cover object-top",
          )}
        />
      </div>
    </button>
  )
}

function OverviewProjectCard({
  project,
  viewProjectLabel,
  onSelect,
}: {
  project: Project
  viewProjectLabel: string
  onSelect: (project: Project) => void
}) {
  const isBlankThumb = project.thumbnail.includes("blank-project-thumb")
  const visibleTechnologies = project.technologies.slice(0, 4)
  const additionalCount = project.technologies.length - visibleTechnologies.length

  return (
    <article className="studio-surface-interactive group relative flex h-full flex-col overflow-hidden">
      <button
        type="button"
        className="absolute inset-0 z-10 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        aria-label={`${viewProjectLabel}: ${project.title}`}
        onClick={() => onSelect(project)}
      />

      <div className="relative aspect-[1892/861] w-full overflow-hidden border-b border-white/[0.08] bg-[#101014]">
        <Image
          src={project.thumbnail}
          alt={`${project.title} project`}
          fill
          sizes="(max-width: 640px) 92vw, 420px"
          quality={85}
          className={cn(
            "project-image transition-transform duration-300 ease-out group-hover:scale-[1.02]",
            isBlankThumb ? "object-cover object-center" : "object-cover object-top",
          )}
        />
      </div>

      <div className="pointer-events-none flex flex-1 flex-col p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="truncate text-base font-medium text-foreground transition-colors group-hover:text-accent">
            {project.title}
          </h3>
          <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
            {getShortYear(project.duration)}
          </span>
        </div>

        <p className="mt-0.5 truncate text-xs text-muted-foreground">{project.role}</p>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-foreground/80 sm:text-sm">
          {project.description}
        </p>

        <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
          {visibleTechnologies.map((technology) => (
            <span
              key={`${project.key}-${technology}`}
              className="rounded-md bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-foreground/82"
            >
              {technology}
            </span>
          ))}
          {additionalCount > 0 && (
            <span className="rounded-md bg-white/[0.03] px-2 py-0.5 text-[11px] text-muted-foreground">
              +{additionalCount}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

export default function ProjectSection() {
  const t = useTranslations("ProjectSection")
  const locale = useLocale()
  const isVi = locale === "vi"
  const { activeSection } = useActiveSection()
  const ref = useRef<HTMLDivElement>(null)
  const mobileTabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null)

  const [activeIndex, setActiveIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [dialogView, setDialogView] = useState<ProjectDialogView>(null)

  const isInView = useInView(ref, { once: true, amount: 0.2 })
  const prefersReducedMotion = useReducedMotion()

  const projects = useMemo(() => getProjects(locale), [locale])
  const safeIndex = Math.min(activeIndex, Math.max(0, projects.length - 1))
  const activeProject: Project | undefined = projects[safeIndex]

  const selectProject = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= projects.length || nextIndex === safeIndex) return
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
    if (!start || e.changedTouches.length !== 1 || projects.length <= 1) return
    const dx = e.changedTouches[0].clientX - start.x
    const dy = e.changedTouches[0].clientY - start.y
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      if (dx < 0) selectProject((safeIndex + 1) % projects.length)
      else selectProject((safeIndex - 1 + projects.length) % projects.length)
    }
  }

  useEffect(() => {
    mobileTabRefs.current[safeIndex]?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      inline: "center",
      block: "nearest",
    })
  }, [safeIndex, prefersReducedMotion])

  // Listen for cross-section jumps (e.g. clicking a Skill chip or Command Palette project link)
  useEffect(() => {
    const onSelectProject = (event: Event) => {
      const targetKey = (event as CustomEvent<string>).detail
      const nextIdx = projects.findIndex((p) => p.key === targetKey)
      if (nextIdx === -1) return
      setActiveIndex((prev) => {
        if (prev !== nextIdx) {
          setDirection(nextIdx > prev ? 1 : -1)
        }
        return nextIdx
      })
    }
    window.addEventListener(SELECT_PROJECT_EVENT, onSelectProject)
    return () => window.removeEventListener(SELECT_PROJECT_EVENT, onSelectProject)
  }, [projects])

  // Preload adjacent project thumbnails once user reaches Project section for 0ms switching
  useEffect(() => {
    if (!isInView && activeSection !== "project") return
    if (projects.length <= 1) return

    const neighborIndexes = [
      (safeIndex + 1) % projects.length,
      (safeIndex - 1 + projects.length) % projects.length,
    ]
    const preloaded: HTMLImageElement[] = []
    neighborIndexes.forEach((idx) => {
      const thumb = projects[idx]?.thumbnail
      if (!thumb) return
      const img = new window.Image()
      img.decoding = "async"
      img.src = thumb
      preloaded.push(img)
    })
    return () => {
      preloaded.length = 0
    }
  }, [isInView, activeSection, safeIndex, projects])

  useEffect(() => {
    if (activeSection !== "project" || projects.length <= 1) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (dialogView !== null) return
      if (document.querySelector('[data-slot="dialog-content"][data-state="open"]')) return
      const tagName = (event.target as HTMLElement | null)?.tagName
      if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") return

      if (event.key === "ArrowRight") {
        event.preventDefault()
        setDirection(1)
        setActiveIndex((prev) => (prev + 1) % projects.length)
      } else if (event.key === "ArrowLeft") {
        event.preventDefault()
        setDirection(-1)
        setActiveIndex((prev) => (prev - 1 + projects.length) % projects.length)
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [activeSection, projects.length, dialogView])

  if (!activeProject) return null

  const prevLabel = isVi ? "Dự án trước" : "Previous project"
  const nextLabel = isVi ? "Dự án tiếp theo" : "Next project"
  const allProjectsCountLabel = isVi
    ? `${projects.length} dự án`
    : `${projects.length} projects`

  const stageVariants = {
    enter: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : { opacity: 0, x: dir > 0 ? 14 : -14 },
    center: {
      opacity: 1,
      x: 0,
      transition: { duration: prefersReducedMotion ? 0.12 : 0.24, ease: EASE_UI },
    },
    exit: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : {
            opacity: 0,
            x: dir > 0 ? -12 : 12,
            transition: { duration: 0.15, ease: EASE_UI },
          },
  }

  return (
    <section id="project" className="snap-section viewport-fit-section">
      <div ref={ref} className="section-inner">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.45, ease: EASE_UI }}
          className="flex h-full max-h-[660px] min-h-0 w-full flex-col md:max-h-[760px] lg:max-h-[630px]"
        >
          {/* Section Header */}
          <div className="mb-2 shrink-0 sm:mb-2.5 md:mb-5">
            <div className="flex items-center justify-between gap-2 md:items-end">
              <h2 className="text-xl font-semibold tracking-[-0.025em] leading-[1.12] text-foreground sm:text-2xl md:text-3xl lg:text-[2.25rem]">
                {t("title")} {t("titleHighlight")}
              </h2>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {projects.length > 1 && (
                  <div className="hidden items-center gap-1 md:flex">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={() =>
                        selectProject((safeIndex - 1 + projects.length) % projects.length)
                      }
                      aria-label={prevLabel}
                      className="h-8 w-8 rounded-lg border-white/12 bg-transparent hover:bg-white/[0.06]"
                    >
                      <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={() => selectProject((safeIndex + 1) % projects.length)}
                      aria-label={nextLabel}
                      className="h-8 w-8 rounded-lg border-white/12 bg-transparent hover:bg-white/[0.06]"
                    >
                      <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                    </Button>
                  </div>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-haspopup="dialog"
                  onClick={() => setDialogView({ type: "overview" })}
                  className="h-8 gap-1.5 rounded-lg border border-white/[0.08] px-2.5 text-xs text-muted-foreground hover:bg-white/[0.06] hover:text-foreground md:border-transparent"
                >
                  <Grid2x2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{t("allProjects")}</span>
                </Button>
              </div>
            </div>

            <p className="mt-1 max-w-[60ch] text-xs leading-[1.45] text-muted-foreground sm:text-sm lg:mt-1.5 lg:text-[15px]">
              {t("description")}
            </p>
          </div>

          {/* Mobile Project Tabs (< 768px) with soft right-edge fade cue */}
          <div
            role="tablist"
            aria-label={t("allProjects")}
            className="experience-company-carousel -mx-1 mb-2 flex shrink-0 gap-1.5 overflow-x-auto px-1 pr-8 [mask-image:linear-gradient(to_right,black_0%,black_86%,transparent_100%)] sm:mb-2.5 md:hidden"
          >
            {projects.map((project, index) => {
              const isActive = index === safeIndex
              return (
                <button
                  key={project.key}
                  ref={(el) => {
                    mobileTabRefs.current[index] = el
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectProject(index)}
                  className={cn(
                    "relative shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "border-white/20 bg-card text-foreground"
                      : "border-white/[0.08] bg-white/[0.015] text-muted-foreground hover:text-foreground/85",
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="project-mobile-indicator"
                      transition={{ type: "spring", bounce: 0, duration: 0.25 }}
                      className="absolute inset-x-2.5 bottom-0 h-[2px] rounded-full bg-accent"
                    />
                  )}
                  <span>{project.title}</span>
                </button>
              )
            })}
          </div>

          {/* Featured Project Showcase Stage (swipeable left/right on touch screens) */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="studio-surface flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.article
                key={activeProject.key}
                role="tabpanel"
                custom={direction}
                variants={stageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="flex h-full min-h-0 flex-col lg:grid lg:grid-cols-12"
              >
                {/* Left Visual Stage (Desktop 7 cols / Mobile & Tablet Top) */}
                <div className="flex shrink-0 items-center justify-center border-b border-white/[0.08] bg-[#101014] p-2 sm:p-4 lg:col-span-7 lg:border-b-0 lg:border-r lg:p-6">
                  <BrowserPreviewFrame
                    project={activeProject}
                    onOpenPreview={() =>
                      setDialogView({ type: "project", project: activeProject })
                    }
                    previewLabel={t("preview")}
                    compact
                  />
                </div>

                {/* Right Editorial Dossier (Desktop 5 cols / Mobile & Tablet Bottom) */}
                <div className="flex min-h-0 flex-1 flex-col lg:col-span-5">
                  <div className="panel-scroll min-h-0 flex-1 overflow-y-auto px-3.5 py-2.5 sm:px-6 sm:py-5 lg:px-7 lg:py-6">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="min-w-0 truncate text-xs font-medium text-accent sm:text-[13px]">
                        {activeProject.role}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums sm:text-xs">
                        <span className="sm:hidden">{getShortYear(activeProject.duration)}</span>
                        <span className="hidden sm:inline">{activeProject.duration}</span>
                      </span>
                    </div>

                    <h3 className="mt-0.5 text-lg font-semibold tracking-[-0.025em] leading-tight text-foreground sm:mt-1 sm:text-2xl lg:text-[1.75rem]">
                      {activeProject.title}
                    </h3>

                    <p className="mt-1.5 text-[12.5px] leading-[1.48] text-foreground/84 sm:mt-3 sm:text-sm sm:leading-[1.62] lg:text-[15px]">
                      {activeProject.description}
                    </p>

                    <div className="mt-2.5 border-t border-white/[0.06] pt-2.5 sm:mt-4 sm:pt-4">
                      <p className="mb-2 hidden text-xs font-medium text-muted-foreground sm:block">
                        {t("technologies")}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {activeProject.technologies.map((tech) => (
                          <span
                            key={`${activeProject.key}-${tech}`}
                            className="rounded-md bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-foreground/88 sm:px-2.5 sm:py-1 sm:text-xs"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Action Footer Bar */}
                  <div className="flex shrink-0 items-center justify-between gap-2 border-t border-white/[0.08] bg-white/[0.015] px-4 py-2.5 sm:px-6 sm:py-3.5 lg:px-7">
                    <div className="flex flex-wrap items-center gap-2">
                      {activeProject.link && (
                        <Button
                          size="sm"
                          asChild
                          className="h-8 gap-1.5 rounded-lg px-3.5 text-xs font-medium sm:h-9 sm:px-4"
                        >
                          <a
                            href={activeProject.link}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <span>{t("liveDemo")}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </a>
                        </Button>
                      )}

                      {activeProject.github && (
                        <Button
                          variant={activeProject.link ? "outline" : "default"}
                          size="sm"
                          asChild
                          className={cn(
                            "h-8 gap-1.5 rounded-lg px-3.5 text-xs font-medium sm:h-9 sm:px-4",
                            activeProject.link &&
                              "border-white/15 bg-transparent hover:bg-white/[0.06]",
                          )}
                        >
                          <a
                            href={activeProject.github}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Github className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>{t("githubRepository")}</span>
                          </a>
                        </Button>
                      )}

                      <Button
                        type="button"
                        variant={!activeProject.link && !activeProject.github ? "outline" : "ghost"}
                        size="sm"
                        onClick={() =>
                          setDialogView({ type: "project", project: activeProject })
                        }
                        className={cn(
                          "h-8 rounded-lg px-3 text-xs sm:h-9",
                          !activeProject.link && !activeProject.github
                            ? "inline-flex border-white/15 bg-transparent text-foreground hover:bg-white/[0.06]"
                            : "hidden px-2.5 text-muted-foreground hover:bg-white/[0.06] hover:text-foreground sm:inline-flex",
                        )}
                      >
                        {t("preview")}
                      </Button>
                    </div>

                    {/* Mobile Step Controls + Counter / Desktop Counter */}
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="text-[11px] text-muted-foreground tabular-nums md:text-xs">
                        {safeIndex + 1} / {projects.length}
                      </span>
                      <div className="flex items-center gap-1 md:hidden">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          onClick={() =>
                            selectProject(
                              (safeIndex - 1 + projects.length) % projects.length,
                            )
                          }
                          aria-label={prevLabel}
                          className="h-7 w-7 rounded-md border-white/12 bg-transparent hover:bg-white/[0.06]"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          onClick={() =>
                            selectProject((safeIndex + 1) % projects.length)
                          }
                          aria-label={nextLabel}
                          className="h-7 w-7 rounded-md border-white/12 bg-transparent hover:bg-white/[0.06]"
                        >
                          <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.article>
            </AnimatePresence>
          </div>

          {/* Desktop & Tablet Horizontal 5-Project Index Strip */}
          <div
            role="tablist"
            aria-label={allProjectsCountLabel}
            className="mt-3 hidden shrink-0 gap-px overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.08] md:grid lg:mt-3.5"
            style={{ gridTemplateColumns: `repeat(${projects.length}, minmax(0, 1fr))` }}
          >
            {projects.map((project, index) => {
              const isActive = index === safeIndex
              return (
                <button
                  key={project.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectProject(index)}
                  className={cn(
                    "group relative flex min-w-0 flex-col justify-center px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:px-4 lg:py-3.5",
                    isActive
                      ? "bg-card text-foreground"
                      : "bg-background text-muted-foreground hover:bg-card/70 hover:text-foreground",
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="project-desktop-bar"
                      transition={{ type: "spring", bounce: 0, duration: 0.26 }}
                      className="absolute inset-x-0 top-0 h-[2px] bg-accent"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "truncate text-[13px] font-medium transition-colors lg:text-sm",
                        isActive
                          ? "text-foreground"
                          : "text-foreground/75 group-hover:text-foreground",
                      )}
                    >
                      {project.title}
                    </span>
                    <span className="shrink-0 text-[10px] text-muted-foreground/75 tabular-nums lg:text-[11px]">
                      {getShortYear(project.duration)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {project.technologies.slice(0, 2).join(" · ")}
                  </p>
                </button>
              )
            })}
          </div>
        </motion.div>
      </div>

      {/* Overview & Full-Preview Modal */}
      <Dialog
        open={dialogView !== null}
        onOpenChange={(open) => {
          if (!open) setDialogView(null)
        }}
      >
        <DialogContent className="panel-scroll max-h-[86vh] overflow-y-auto border-white/10 bg-card text-foreground sm:max-w-4xl">
          {dialogView?.type === "overview" ? (
            <>
              <DialogHeader className="pr-6 text-left">
                <DialogTitle className="text-xl font-semibold sm:text-2xl">
                  {t("allProjects")}
                </DialogTitle>
                <DialogDescription>{t("allProjectsDescription")}</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {projects.map((project, idx) => (
                  <OverviewProjectCard
                    key={project.key}
                    project={project}
                    viewProjectLabel={t("viewProject")}
                    onSelect={(selectedProject) => {
                      selectProject(idx)
                      setDialogView({ type: "project", project: selectedProject })
                    }}
                  />
                ))}
              </div>
            </>
          ) : dialogView?.type === "project" ? (
            <>
              <DialogHeader className="pr-6 text-left">
                <DialogTitle className="text-xl font-semibold sm:text-2xl">
                  {dialogView.project.title}
                </DialogTitle>
                <DialogDescription>
                  {dialogView.project.role} · {dialogView.project.duration}
                </DialogDescription>
              </DialogHeader>
              <div
                className={cn(
                  "relative w-full overflow-hidden rounded-xl border border-white/10 bg-[#101014]",
                  dialogView.project.key === "cih-lucky-race"
                    ? "aspect-video"
                    : "aspect-[1892/861]",
                )}
              >
                <Image
                  src={dialogView.project.thumbnail}
                  alt={`${dialogView.project.title} project`}
                  fill
                  sizes="(max-width: 768px) 94vw, 760px"
                  quality={90}
                  className={cn(
                    "project-image",
                    dialogView.project.thumbnail.includes("blank-project-thumb") ||
                      dialogView.project.key === "cih-lucky-race"
                      ? "object-cover object-center"
                      : "object-cover object-top",
                  )}
                />
              </div>
              <p className="text-sm leading-relaxed text-foreground/85">
                {dialogView.project.description}
              </p>
              <div className="flex flex-col gap-2">
                <h3 className="text-xs font-medium text-muted-foreground">
                  {t("technologies")}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {dialogView.project.technologies.map((technology) => (
                    <span
                      key={technology}
                      className="rounded-md bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-foreground/88"
                    >
                      {technology}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-2">
                  {dialogView.project.link && (
                    <Button className="gap-2 rounded-lg" asChild>
                      <a
                        href={dialogView.project.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="h-4 w-4" />
                        {t("liveDemo")}
                      </a>
                    </Button>
                  )}
                  {dialogView.project.github && (
                    <Button
                      variant="outline"
                      className="gap-2 rounded-lg border-white/15 bg-transparent hover:bg-white/[0.06]"
                      asChild
                    >
                      <a
                        href={dialogView.project.github}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Github className="h-4 w-4" />
                        {t("githubRepository")}
                      </a>
                    </Button>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => setDialogView({ type: "overview" })}
                >
                  {t("backToProjects")}
                </Button>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  )
}
