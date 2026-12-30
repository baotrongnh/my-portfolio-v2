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
        <div className="my-auto max-w-4xl">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_UI }}
          >
            <p className="text-base font-medium text-muted-foreground sm:text-lg">
              {t("hi")}, {t("i'm")}{" "}
              <span className="text-foreground">{t("myName")}</span>
            </p>

            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.035em] leading-[1.03] text-foreground sm:text-6xl lg:text-[4.5rem]">
              {t("role")}
            </h1>

            <p className="mt-5 max-w-[54ch] text-base leading-[1.6] text-muted-foreground sm:text-lg">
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
