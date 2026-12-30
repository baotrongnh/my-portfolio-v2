"use client"

import Image from "next/image"
import { useRef } from "react"
import { MapPin } from "lucide-react"
import { motion, useInView, useReducedMotion } from "motion/react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"

const cvPath = "/files/Resume_CV_NguyenHuynhBaoTrong.pdf"
const EASE_UI = [0.16, 1, 0.3, 1] as const

export default function AboutSection() {
  const t = useTranslations("AboutSection")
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
          className="grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-12"
        >
          <div className="flex justify-start lg:col-span-5">
            <div className="relative aspect-[4/5] w-full max-w-[175px] overflow-hidden rounded-2xl border border-white/10 bg-card sm:max-w-[230px] lg:max-w-[330px]">
              <Image
                alt={t("imageAlt")}
                src="/images/avatar-2.jpg"
                fill
                sizes="(max-width: 639px) 175px, (max-width: 1023px) 230px, 330px"
                className="object-cover object-center"
                priority
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-2xl font-semibold tracking-[-0.03em] leading-[1.08] text-foreground sm:text-4xl lg:text-[2.75rem]">
              {t("titlePrefix")} {t("titleName")}
            </h2>
            <p className="mt-2 text-base font-medium text-muted-foreground sm:text-xl">
              {t("titleSuffix")}
            </p>

            <p className="mt-4 max-w-[58ch] text-sm leading-[1.65] text-foreground/82 sm:mt-5 sm:text-base">
              {t("bio")}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-4 sm:mt-7 sm:gap-5">
              <a
                href={cvPath}
                download="Resume_CV_NguyenHuynhBaoTrong.pdf"
                aria-label={t("downloadCv")}
              >
                <Button
                  size="default"
                  className="h-10 rounded-lg px-5 text-sm font-medium transition-transform active:scale-[0.98]"
                >
                  {t("downloadCv")}
                </Button>
              </a>

              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{t("location")}</span>
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
