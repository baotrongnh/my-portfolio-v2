"use client"

import { useRef } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"
import { useTranslations } from "next-intl"
import {
  Braces,
  Code2,
  Database,
  Layers3,
  Paintbrush,
  Server,
  Sparkles,
  Workflow,
} from "lucide-react"

const EASE_UI = [0.16, 1, 0.3, 1] as const

const SKILL_CATEGORIES = [
  { key: "languages", icon: Braces },
  { key: "frontend", icon: Code2 },
  { key: "styling", icon: Paintbrush },
  { key: "backend", icon: Server },
  { key: "databases", icon: Database },
  { key: "state", icon: Workflow },
  { key: "ai", icon: Sparkles },
  { key: "tools", icon: Layers3 },
] as const

export default function SkillSection() {
  const t = useTranslations("SkillSection")
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, amount: 0.2 })
  const prefersReducedMotion = useReducedMotion()

  return (
    <section id="skill" className="snap-section">
      <div ref={ref} className="section-inner">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.48, ease: EASE_UI }}
        >
          <div className="mb-5 sm:mb-7">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] leading-[1.1] text-foreground sm:text-4xl">
              {t("title")} {t("titleHighlight")}
            </h2>
            <p className="mt-1.5 max-w-[56ch] text-sm text-muted-foreground sm:text-base">
              {t("description")}
            </p>
          </div>

          <div className="grid grid-cols-2 border-l border-t border-white/[0.08] lg:grid-cols-4">
            {SKILL_CATEGORIES.map((skill) => {
              const items = t.raw(`skills.${skill.key}.items`) as string[]
              const Icon = skill.icon

              return (
                <article
                  key={skill.key}
                  className="flex flex-col border-b border-r border-white/[0.08] bg-background p-3 transition-colors duration-150 hover:bg-card sm:p-4 lg:p-5"
                >
                  <div className="mb-2 flex items-center gap-2 sm:mb-3">
                    <Icon
                      className="h-4 w-4 shrink-0 text-muted-foreground"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <h3 className="text-xs font-medium leading-snug text-foreground sm:text-sm">
                      {t(`skills.${skill.key}.category`)}
                    </h3>
                  </div>

                  <p className="mt-auto text-[11px] leading-relaxed text-muted-foreground sm:hidden">
                    {items.join(" · ")}
                  </p>

                  <div className="mt-auto hidden flex-wrap gap-1.5 sm:flex">
                    {items.map((item) => (
                      <span
                        key={item}
                        className="rounded-md border border-white/[0.08] bg-white/[0.025] px-2 py-0.5 text-[11px] text-foreground/80"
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
