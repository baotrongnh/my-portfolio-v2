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
    m.prefetchCvPdf(cvPath),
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
          className="grid grid-cols-1 items-center gap-4 sm:gap-6 md:grid-cols-12 md:gap-8 lg:gap-12"
        >
          <div className="flex w-full justify-start md:col-span-5">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/10 bg-card sm:aspect-[4/5] sm:max-w-[230px] md:max-w-[270px] lg:max-w-[330px]">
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

          <div className="md:col-span-7">
            <h2 className="text-xl font-semibold tracking-[-0.03em] leading-[1.1] text-foreground sm:text-3xl md:text-[2.25rem] lg:text-[2.75rem]">
              {t("titlePrefix")} {profile.name}
            </h2>
            <p className="mt-1.5 text-sm font-medium text-muted-foreground sm:mt-2 sm:text-lg lg:text-xl">
              {profile.role}
            </p>

            <p className="mt-2.5 max-w-[58ch] text-xs leading-[1.55] text-foreground/82 sm:mt-4 sm:text-sm sm:leading-[1.62] lg:mt-5 lg:text-base lg:leading-[1.65]">
              {profile.bio}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-6 sm:gap-5 lg:mt-7">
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
