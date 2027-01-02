import profileData from "@/data/profile.json"

const profile = profileData.en

export const siteConfig = {
  name: profile.name,
  shortName: "NHBT",
  role: profile.role,
  description: profile.description,
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://nhbt.vercel.app",
  locale: "en_US",
  email: profile.email,
  github: profile.github,
  linkedin: profile.linkedin,
  messenger: profile.messenger,
  image: "/images/avatar-2.jpg",
  keywords: [...profile.keywords],
} as const

export const absoluteUrl = (path = "/") => new URL(path, siteConfig.url).toString()
