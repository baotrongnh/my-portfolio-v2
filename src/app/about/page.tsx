import React from "react"
import { Button } from "@/components/ui/button"
import { Tilt } from "@/components/ui/tilt"
import { siteConfig } from "@/lib/site"
import { getLocale, getTranslations } from "next-intl/server"
import type { Metadata } from "next"
import { getProfile } from "@/lib/profile"


export const metadata: Metadata = {
  title: `About ${siteConfig.name}`,
  description:
    "Learn more about Nguyen Huynh Bao Trong, a full-stack developer focused on modern web applications, backend systems, and practical product delivery.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: `About ${siteConfig.name}`,
    description:
      "Learn more about Nguyen Huynh Bao Trong, a full-stack developer focused on modern web applications, backend systems, and practical product delivery.",
    url: "/about",
  },
}

export default async function About() {
  const t = await getTranslations("AboutSection")
  const locale = await getLocale()
  const profile = getProfile(locale)

  return (
    <div className="h-svh py-20 sm:py-40 flex items-center">
      <div className="container" data-aos="fade-up">
        <div className="grid grid-cols-12">
          <div className="col-span-12 lg:col-span-6 px-4 xl:px-7">
            <Tilt rotationFactor={8} isRevese>
              <img
                alt={profile.imageAlt}
                width={4200}
                height={2800}
                src={profile.avatar}
                decoding="sync"
                fetchPriority="high"
                className="avatar-image h-auto w-full rounded-2xl"
              />
            </Tilt>
          </div>

          <div className="col-span-12 lg:col-span-6 px-3 xl:px-7 xl:pt-3">
            <p className="text-2xl font-bold text-primary">{t("eyebrow")}</p>
            <h1 className="text-4xl xl:text-5xl font-bold tracking-tight text-balance my-3 xl:mt-5 xl:mb-6">
              {t("titlePrefix")} {profile.name}, {profile.role}
            </h1>
            <p className="leading-7 text-justify text-muted-foreground">&quot;{profile.bio}&quot;</p>

            <div className="mt-5">
              <a href={profile.cvPath} download="Resume_CV_NguyenHuynhBaoTrong.pdf">
                <Button>{t("downloadCv")}</Button>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
