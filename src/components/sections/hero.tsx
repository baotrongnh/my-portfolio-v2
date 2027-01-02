"use client"

import { useLocale, useTranslations } from "next-intl"
import { ArrowDown, Camera, Facebook, FileText, Github, Linkedin, Mail } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Button } from "@/components/ui/button"
import { HeroStudio3D } from "@/components/three/hero-studio-3d"
import { useSectionActions } from "@/components/providers/active-section-provider"
import { MODE_ACCENT_HEX, useHeroMode } from "@/components/providers/hero-mode-provider"
import { getProfile } from "@/lib/profile"

const EASE_UI = [0.16, 1, 0.3, 1] as const

let warmedHeroCvUrl: string | null = null
function warmHeroCv(cvPath: string) {
  if (typeof window === "undefined" || warmedHeroCvUrl === cvPath) return
  warmedHeroCvUrl = cvPath
  void import("@/components/layout/cv-preview-modal").then((m) =>
    m.prefetchCvPdf(cvPath),
  )
}

export default function Hero() {
  const t = useTranslations("HomePage")
  const aboutT = useTranslations("AboutSection")
  const locale = useLocale()
  const profile = getProfile(locale)
  const { scrollToSection, setCvModalOpen, triggerCameraSnap } =
    useSectionActions()
  const { mode, activeModel } = useHeroMode()
  const prefersReducedMotion = useReducedMotion()

  const titlePrefix = t(`personas.${activeModel}.titlePrefix`)
  const titleHighlight = t(`personas.${activeModel}.titleHighlight`)
  const personaDescription = t(`personas.${activeModel}.description`)
  const modeGlowRgba = MODE_ACCENT_HEX[mode].glowRgba

  return (
    <section id="hero" className="snap-section viewport-fit-section hero-section">
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-glow hero-glow-one" aria-hidden="true" />
      <div className="hero-glow hero-glow-two" aria-hidden="true" />

      {/* Pure GPU-composited Radial Color-Wash Wave when switching Major Mode (zero blur-3xl overdraw) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`wash-${mode}`}
          aria-hidden="true"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0.68, scale: 0.78 }}
          animate={{ opacity: 0, scale: 1.42 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.7, ease: EASE_UI }}
          className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center will-change-[transform,opacity]"
        >
          <div
            className="h-[82vh] w-[82vh] rounded-full"
            style={{
              background: `radial-gradient(circle, ${modeGlowRgba} 0%, transparent 66%)`,
            }}
          />
        </motion.div>
      </AnimatePresence>

      <div className="section-inner">
        <div className="flex h-full max-h-[660px] min-h-0 w-full flex-col justify-between md:max-h-[760px] lg:max-h-[640px]">
          <div className="flex min-h-0 flex-1 flex-col gap-3 md:gap-5 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10">
            {/* Interactive 3D Stage (Top on Mobile/Tablet, Right 6 cols anchor on Desktop) */}
            <div className="order-1 min-h-[185px] w-full flex-1 sm:min-h-[245px] lg:order-2 lg:col-span-6 lg:h-full lg:max-h-[595px]">
              <HeroStudio3D locale={locale} />
            </div>

            {/* Dynamic Persona Copy & Actions (Bottom on Mobile/Tablet, Left 6 cols on Desktop) */}
            <div className="relative z-10 order-2 shrink-0 lg:order-1 lg:col-span-6">
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: prefersReducedMotion ? 0 : 0.1, ease: EASE_UI }}
                className="mb-3 hidden items-center gap-3 text-xs font-medium text-muted-foreground lg:mb-5 lg:flex"
              >
                <span className="h-px w-8 bg-accent transition-colors duration-500" />
                <span>NHBT</span>
              </motion.div>

              <motion.p
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: prefersReducedMotion ? 0 : 0.16, ease: EASE_UI }}
                className="text-sm font-medium text-muted-foreground sm:text-base lg:text-lg"
              >
                {t("greeting")}{" "}
                <span className="text-foreground">{t("myName")}</span>
              </motion.p>

              {/* Pure GPU-composited Headline & Bio Transition (zero CSS filter:blur stall) */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeModel}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 10 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -6 }
                  }
                  transition={{ duration: prefersReducedMotion ? 0.1 : 0.24, ease: EASE_UI }}
                  className="will-change-[transform,opacity]"
                >
                  <h1 className="mt-1 text-[2rem] font-semibold tracking-[-0.035em] leading-[1.04] text-foreground sm:mt-2 sm:text-5xl lg:max-w-[13ch] lg:text-[4.25rem]">
                    {titlePrefix}{" "}
                    <span className="developer-gradient">{titleHighlight}</span>
                  </h1>

                  <p className="mt-2 max-w-[50ch] text-xs leading-[1.5] text-muted-foreground sm:mt-3 sm:text-base lg:mt-4 lg:text-[17px] lg:leading-[1.55]">
                    {personaDescription}
                  </p>
                </motion.div>
              </AnimatePresence>

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: prefersReducedMotion ? 0 : 0.34, ease: EASE_UI }}
                className="mt-3.5 flex flex-wrap items-center gap-2.5 sm:mt-6 sm:gap-3 lg:mt-7"
              >
                <Button
                  type="button"
                  size="default"
                  onMouseEnter={() => warmHeroCv(profile.cvPath)}
                  onFocus={() => warmHeroCv(profile.cvPath)}
                  onClick={() => setCvModalOpen(true)}
                  className="h-9 gap-1.5 rounded-lg px-4 text-xs font-medium transition-transform active:scale-[0.98] sm:h-11 sm:px-5 sm:text-sm"
                >
                  <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.75} />
                  <span>{aboutT("viewCv")}</span>
                </Button>

                {mode === "photo" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    onClick={triggerCameraSnap}
                    className="h-9 gap-1.5 rounded-lg border-accent/40 bg-accent/10 px-4 text-xs font-medium text-foreground hover:border-accent/70 hover:bg-accent/18 active:scale-[0.98] sm:h-11 sm:px-5 sm:text-sm"
                  >
                    <Camera className="h-4 w-4 text-accent" strokeWidth={1.75} />
                    <span>{t("viewShots")}</span>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="default"
                    asChild
                    className="h-9 rounded-lg border-white/15 bg-transparent px-4 text-xs font-medium text-foreground hover:bg-white/[0.06] active:scale-[0.98] sm:h-11 sm:px-6 sm:text-sm"
                  >
                    <a href={profile.github} target="_blank" rel="noopener noreferrer">
                      <Github className="h-4 w-4" strokeWidth={1.75} />
                      {t("github")}
                    </a>
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => scrollToSection("about")}
                  className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground lg:hidden"
                >
                  <span>{t("scroll")}</span>
                  <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </motion.div>

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: prefersReducedMotion ? 0 : 0.4, ease: EASE_UI }}
                className="mt-3 flex items-center gap-2.5 sm:mt-4 lg:mt-5"
              >
                <a
                  href={`mailto:${profile.email}`}
                  aria-label="Email"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent"
                >
                  <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.75} />
                </a>
                <a
                  href={profile.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent"
                >
                  <Linkedin className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.75} />
                </a>
                <a
                  href={profile.messenger}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent"
                >
                  <Facebook className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.75} />
                </a>
              </motion.div>
            </div>
          </div>

          {/* Desktop subtle scroll cue */}
          <div className="relative z-10 mt-4 hidden shrink-0 lg:flex">
            <button
              type="button"
              onClick={() => scrollToSection("about")}
              className="inline-flex w-fit items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <span>{t("scroll")}</span>
              <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
