"use client"

import { useTranslations } from "next-intl"
import { ArrowDown } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { Button } from "@/components/ui/button"
import { LinkPreview } from "@/components/ui/link-preview"
import { useActiveSection } from "@/components/layout/active-section-context"

const EASE_UI = [0.16, 1, 0.3, 1] as const

export default function Hero() {
  const t = useTranslations("HomePage")
  const { scrollToSection } = useActiveSection()
  const prefersReducedMotion = useReducedMotion()

  return (
    <section id="hero" className="snap-section">
      <div className="section-inner flex h-full flex-col justify-between">
        <div className="my-auto grid items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,.85fr)] lg:gap-16">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_UI }}
          >
            <div className="mb-5 flex items-center gap-3 text-xs font-medium text-muted-foreground">
              <span className="h-px w-8 bg-accent" />
              <span>NHBT / 01</span>
            </div>

            <p className="text-base font-medium text-muted-foreground sm:text-lg">
              {t("hi")}, {t("i'm")}{" "}
              <span className="text-foreground">{t("myName")}</span>
            </p>

            <h1 className="mt-3 max-w-[12ch] text-4xl font-semibold tracking-[-0.035em] leading-[1.03] text-foreground sm:text-6xl lg:text-[4.5rem]">
              {t("role")}
            </h1>

            <p className="mt-5 max-w-[52ch] text-base leading-[1.6] text-muted-foreground sm:text-lg">
              {t("description")}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                onClick={() => scrollToSection("about")}
                className="h-11 rounded-lg px-6 text-sm font-medium transition-transform active:scale-[0.98]"
              >
                {t("hireMe")}
              </Button>

              <LinkPreview url="https://github.com/baotrongnh" openInNewTab={true}>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-11 rounded-lg border-white/15 bg-transparent px-6 text-sm font-medium text-foreground hover:bg-white/[0.06] active:scale-[0.98]"
                >
                  {t("github")}
                </Button>
              </LinkPreview>
            </div>
          </motion.div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, delay: prefersReducedMotion ? 0 : 0.12, ease: EASE_UI }}
            className="relative hidden h-[420px] lg:block"
          >
            <div className="absolute inset-y-8 left-8 right-0 overflow-hidden rounded-[1.25rem] border border-white/10 bg-card">
              <img
                src="/images/avatar-2.jpg"
                alt="Nguyen Huynh Bao Trong"
                width={4200}
                height={2800}
                decoding="sync"
                fetchPriority="high"
                className="avatar-image h-full w-full object-cover object-[50%_32%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white">
                <div>
                  <p className="text-xs text-white/65">Full-stack Developer</p>
                  <p className="mt-1 text-sm font-medium">Nguyen Huynh Bao Trong</p>
                </div>
                <span className="h-2 w-2 rounded-full bg-accent" />
              </div>
            </div>
            <div className="absolute left-0 top-0 h-24 w-px bg-accent" />
            <div className="absolute left-0 top-0 h-px w-24 bg-accent" />
            <p className="absolute -right-2 top-12 rotate-90 text-[10px] font-medium text-muted-foreground">
              PORTFOLIO / 2027
            </p>
          </motion.div>
        </div>

        <button
          type="button"
          onClick={() => scrollToSection("about")}
          className="inline-flex w-fit items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <span>{t("scroll")}</span>
          <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </section>
  )
}
