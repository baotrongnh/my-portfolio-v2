"use client"

import { useRef } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"
import { useLocale } from "next-intl"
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
import { getSkillContent, type SkillCategoryKey } from "@/lib/skills"

const EASE_UI = [0.16, 1, 0.3, 1] as const

const SKILL_CATEGORIES: { key: SkillCategoryKey; icon: typeof Braces }[] = [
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
  const locale = useLocale()
  const content = getSkillContent(locale)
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
              {content.title} {content.titleHighlight}
            </h2>
            <p className="mt-1.5 max-w-[56ch] text-sm text-muted-foreground sm:text-base">
              {content.description}
            </p>
          </div>

          <div className="grid grid-cols-1 border-t border-white/[0.08] sm:grid-cols-2 lg:grid-cols-4">
            {SKILL_CATEGORIES.map((skill) => {
              const category = content.skills[skill.key]
              const items = category.items
              const Icon = skill.icon

              return (
                <article
                  key={skill.key}
                  className="group flex min-h-[168px] flex-col border-b border-r border-white/[0.08] bg-background p-4 transition-colors duration-150 hover:bg-card sm:p-5"
                >
                  <div className="mb-4 flex items-center gap-2.5">
                    <Icon
                      className="h-4 w-4 shrink-0 text-muted-foreground"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-medium leading-snug text-foreground">
                      {category.category}
                    </h3>
                  </div>

                  <p className="mt-auto text-xs leading-relaxed text-muted-foreground sm:hidden">
                    {items.join(" · ")}
                  </p>

                  <div className="mt-auto hidden flex-wrap gap-1.5 sm:flex">
                    {items.map((item) => (
                      <span
                        key={item}
                        className="rounded-md border border-white/[0.08] bg-white/[0.025] px-2 py-1 text-[11px] text-foreground/80"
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
