"use client"

import { useRef } from "react"
import Image from "next/image"
import { FileText, MapPin } from "lucide-react"
import { motion, useInView, useReducedMotion } from "motion/react"
import { useLocale, useTranslations } from "next-intl"
import { useSectionActions } from "@/components/providers/active-section-provider"
import { Button } from "@/components/ui/button"
import { getProfile } from "@/lib/profile"

let warmedCvUrl: string | null = null
function warmCvAssets(cvPath: string) {
  if (typeof window === "undefined" || warmedCvUrl === cvPath) return
  warmedCvUrl = cvPath
  void import("@/components/layout/cv-preview-modal").then((m) =>
    m.prefetchCvViewer(cvPath),
  )
}

const EASE_UI = [0.16, 1, 0.3, 1] as const

export default function AboutSection() {
  const t = useTranslations("AboutSection")
  const locale = useLocale()
  const profile = getProfile(locale)
  const { setCvModalOpen } = useSectionActions()
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, amount: 0.25 })
  const prefersReducedMotion = useReducedMotion()

  return (
    <section id="about" className="snap-section">
      <div ref={ref} className="section-inner">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.5, ease: EASE_UI }}
          className="grid grid-cols-1 items-center gap-5 sm:gap-8 lg:grid-cols-12 lg:gap-12"
        >
          <div className="flex w-full justify-start lg:col-span-5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/10 bg-card sm:aspect-[4/5] sm:max-w-[230px] lg:max-w-[330px]">
              <Image
                alt={profile.imageAlt}
                src={profile.avatar}
                width={4200}
                height={2800}
                unoptimized
                className="avatar-image h-full w-full object-cover object-[50%_34%] sm:object-center"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-2xl font-semibold tracking-[-0.03em] leading-[1.08] text-foreground sm:text-4xl lg:text-[2.75rem]">
              {t("titlePrefix")} {profile.name}
            </h2>
            <p className="mt-2 text-base font-medium text-muted-foreground sm:text-xl">
              {profile.role}
            </p>

            <p className="mt-3 max-w-[58ch] text-sm leading-[1.55] text-foreground/82 sm:mt-5 sm:text-base sm:leading-[1.65]">
              {profile.bio}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-7 sm:gap-5">
              <Button
                type="button"
                size="default"
                onMouseEnter={() => warmCvAssets(profile.cvPath)}
                onFocus={() => warmCvAssets(profile.cvPath)}
                onClick={() => setCvModalOpen(true)}
                className="h-10 gap-1.5 rounded-lg px-5 text-sm font-medium transition-transform active:scale-[0.98]"
              >
                <FileText className="h-4 w-4" strokeWidth={1.75} />
                <span>{t("viewCv")}</span>
              </Button>

              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{profile.location}</span>
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
