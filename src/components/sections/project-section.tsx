"use client"

import { useRef, useState, type Ref } from "react"
import { ExternalLink, Github } from "lucide-react"
import { motion, useInView, useReducedMotion } from "motion/react"
import { useLocale, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { getProjects, type Project } from "@/lib/projects"

const EASE_UI = [0.16, 1, 0.3, 1] as const
type ProjectDialogView =
  | { type: "overview" }
  | { type: "project"; project: Project }
  | null

function ProjectCard({
  project,
  viewProjectLabel,
  onSelect,
  className,
  ref,
}: {
  project: Project
  viewProjectLabel: string
  onSelect: (project: Project) => void
  className?: string
  ref?: Ref<HTMLElement>
}) {
  const visibleTechnologies = project.technologies.slice(0, 3)
  const additionalCount = project.technologies.length - visibleTechnologies.length

  return (
    <article
      ref={ref}
      className={cn(
        "studio-surface-interactive group relative flex h-full flex-col overflow-hidden",
        className,
      )}
    >
      <button
        type="button"
        className="absolute inset-0 z-10 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        aria-label={`${viewProjectLabel}: ${project.title}`}
        onClick={() => onSelect(project)}
      />

      <div
        className={cn(
          "relative aspect-[16/7] w-full overflow-hidden border-b border-white/[0.08] bg-[#151519]",
        )}
      >
        <img
          src={project.thumbnail}
          alt={`${project.title} project`}
          width={1892}
          height={861}
          decoding="sync"
          className="project-image h-full w-full object-contain object-center"
        />
      </div>

      <div
        className={cn(
          "pointer-events-none flex flex-1 flex-col p-4 sm:p-5",
        )}
      >
        <div className="flex items-baseline justify-between gap-2">
          <h3
            className={cn(
              "truncate text-base font-medium text-foreground transition-colors group-hover:text-accent sm:text-lg",
            )}
          >
            {project.title}
          </h3>
          <span
            className={cn(
              "shrink-0 text-[11px] text-muted-foreground",
            )}
          >
            {project.duration}
          </span>
        </div>

        <p
          className={cn(
            "mt-0.5 truncate text-xs text-muted-foreground",
          )}
        >
          {project.role}
        </p>

        <p
          className={cn(
            "mt-2.5 line-clamp-2 text-xs leading-relaxed text-foreground/80 sm:text-sm",
          )}
        >
          {project.description}
        </p>

        <div className="mt-auto flex flex-wrap gap-1.5 pt-3.5">
          {visibleTechnologies.map((technology) => (
            <span
              key={`${project.key}-${technology}`}
              className={cn(
                "rounded-md border border-white/[0.08] bg-white/[0.025] px-2 py-0.5 text-[11px] text-foreground/80",
              )}
            >
              {technology}
            </span>
          ))}
          {additionalCount > 0 && (
            <span className="rounded-md border border-white/[0.08] px-2 py-0.5 text-[11px] text-muted-foreground">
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
  const ref = useRef<HTMLDivElement>(null)
  const [dialogView, setDialogView] = useState<ProjectDialogView>(null)
  const [mobileActiveIndex, setMobileActiveIndex] = useState(0)
  const mobileCarouselRef = useRef<HTMLDivElement>(null)
  const mobileCardRefs = useRef<(HTMLElement | null)[]>([])
  const isInView = useInView(ref, { once: true, amount: 0.2 })
  const prefersReducedMotion = useReducedMotion()

  const projects = getProjects(locale)

  const visibleProjects = projects.slice(0, 3)

  const updateMobileActiveIndex = () => {
    const carousel = mobileCarouselRef.current
    if (!carousel) return

    const carouselLeft = carousel.getBoundingClientRect().left
    let closestIndex = 0
    let closestDistance = Number.POSITIVE_INFINITY

    mobileCardRefs.current.forEach((card, index) => {
      if (!card) return
      const distance = Math.abs(card.getBoundingClientRect().left - carouselLeft)
      if (distance < closestDistance) {
        closestDistance = distance
        closestIndex = index
      }
    })

    setMobileActiveIndex(closestIndex)
  }

  const scrollMobileToIndex = (index: number) => {
    const carousel = mobileCarouselRef.current
    const card = mobileCardRefs.current[index]
    if (!carousel || !card) return

    carousel.scrollTo({
      left: card.offsetLeft - carousel.offsetLeft,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    })
  }

  return (
    <section id="project" className="snap-section">
      <div ref={ref} className="section-inner">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.48, ease: EASE_UI }}
        >
          <div className="mb-5 flex flex-col justify-between gap-3 sm:mb-7 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.025em] leading-[1.1] text-foreground sm:text-4xl">
                {t("title")} {t("titleHighlight")}
              </h2>
              <p className="mt-1.5 max-w-[56ch] text-sm text-muted-foreground sm:text-base">
                {t("description")}
              </p>
            </div>

            {projects.length > 3 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 w-fit gap-2 rounded-lg border-white/15 bg-transparent px-4 text-xs font-medium hover:bg-white/[0.06]"
                aria-haspopup="dialog"
                onClick={() => setDialogView({ type: "overview" })}
              >
                <span>{t("viewMore")}</span>
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Button>
            )}
          </div>

          <div
            ref={mobileCarouselRef}
            onScroll={updateMobileActiveIndex}
            className="panel-scroll -mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-2 max-[767px]:-mx-1 max-[767px]:flex max-[767px]:snap-x max-[767px]:snap-mandatory max-[767px]:gap-4 max-[767px]:overflow-x-auto max-[767px]:px-1 max-[767px]:pb-2 min-[768px]:mx-0 min-[768px]:grid min-[768px]:grid-cols-2 min-[768px]:overflow-visible min-[768px]:px-0 min-[768px]:pb-0 lg:h-[360px] lg:grid-cols-3 lg:gap-5"
          >
            {visibleProjects.map((project, index) => (
              <ProjectCard
                key={project.key}
                project={project}
                viewProjectLabel={t("viewProject")}
                ref={(card) => {
                  mobileCardRefs.current[index] = card
                }}
                className={cn(
                  "h-[360px] max-[767px]:w-[calc(100vw-2.5rem)] max-[767px]:max-w-[26rem] max-[767px]:shrink-0 max-[767px]:snap-start min-[768px]:min-w-0 min-[768px]:shrink",
                  index === 2 && "max-[767px]:flex lg:flex",
                  index === 2 && "min-[768px]:col-span-2 min-[768px]:mx-auto min-[768px]:w-1/2 lg:col-span-1 lg:w-full",
                )}
                onSelect={(selectedProject) =>
                  setDialogView({ type: "project", project: selectedProject })
                }
              />
            ))}
          </div>

          {visibleProjects.length > 1 && (
            <div className="mt-2 flex items-center justify-center gap-2 max-[767px]:flex min-[768px]:hidden" aria-label={t("viewProject")}>
              {visibleProjects.map((project, index) => (
                <button
                  key={project.key}
                  type="button"
                  onClick={() => scrollMobileToIndex(index)}
                  className={cn(
                    "h-2 rounded-full transition-[width,background-color] duration-200",
                    index === mobileActiveIndex
                      ? "w-5 bg-foreground"
                      : "w-2 bg-foreground/25 hover:bg-foreground/45",
                  )}
                  aria-label={`${t("viewProject")}: ${project.title}`}
                  aria-current={index === mobileActiveIndex ? "true" : undefined}
                />
              ))}
            </div>
          )}
        </motion.div>
      </div>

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
                {projects.map((project) => (
                  <ProjectCard
                    key={project.key}
                    project={project}
                    viewProjectLabel={t("viewProject")}
                    onSelect={(selectedProject) =>
                      setDialogView({ type: "project", project: selectedProject })
                    }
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
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-[#1a1a20]">
                <img
                  src={dialogView.project.thumbnail}
                  alt={`${dialogView.project.title} project`}
                  width={800}
                  height={450}
                  decoding="sync"
                  className="project-image h-full w-full object-contain object-center"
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
                      className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-foreground/85"
                    >
                      {technology}
                    </span>
                  ))}
                </div>
              </div>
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
                className="w-fit text-muted-foreground hover:text-foreground"
                onClick={() => setDialogView({ type: "overview" })}
              >
                {t("backToProjects")}
              </Button>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  )
}
