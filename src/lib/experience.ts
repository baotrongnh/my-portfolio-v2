import experienceData from "@/data/experience.json"

export type LocalizedText = string | Record<string, string | undefined>
export type LocalizedList = string[] | Record<string, string[] | undefined>
export type LogoBackground = "light" | "dark" | "glass"

export interface ExperienceJsonItem {
  id?: string
  company: string
  logo?: string
  logoBg?: LogoBackground
  companyUrl?: string
  current?: boolean
  location?: LocalizedText
  employmentType?: LocalizedText
  role: LocalizedText
  period: LocalizedText
  description: LocalizedText
  responsibilities?: LocalizedList
  technologies?: string[]
  stack?: string
}

export interface ResolvedExperience {
  id: string
  company: string
  logo?: string
  logoBg: LogoBackground
  companyUrl?: string
  current: boolean
  location?: string
  employmentType?: string
  role: string
  period: string
  description: string
  responsibilities: string[]
  technologies: string[]
}

const FALLBACK_LOCALES = ["en", "vi"]

function resolveLocalizedText(value: LocalizedText | undefined, locale: string): string {
  if (!value) return ""
  if (typeof value === "string") return value

  if (value[locale]) return value[locale]!
  for (const fallback of FALLBACK_LOCALES) {
    if (value[fallback]) return value[fallback]!
  }

  const first = Object.values(value).find((item): item is string => Boolean(item))
  return first ?? ""
}

function resolveLocalizedList(value: LocalizedList | undefined, locale: string): string[] {
  if (!value) return []
  if (Array.isArray(value)) return value

  if (value[locale]) return value[locale]!
  for (const fallback of FALLBACK_LOCALES) {
    if (value[fallback]) return value[fallback]!
  }

  const first = Object.values(value).find((item): item is string[] => Array.isArray(item))
  return first ?? []
}

function resolveTechnologies(item: ExperienceJsonItem): string[] {
  if (Array.isArray(item.technologies) && item.technologies.length > 0) {
    return item.technologies.map((tech) => tech.trim()).filter(Boolean)
  }
  if (typeof item.stack === "string" && item.stack.trim()) {
    return item.stack
      .split(",")
      .map((tech) => tech.trim())
      .filter(Boolean)
  }
  return []
}

export function getCompanyInitials(company: string): string {
  const words = company.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return "?"
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

export function getExperiences(locale: string): ResolvedExperience[] {
  const rawItems = (experienceData.experiences ?? []) as ExperienceJsonItem[]

  return rawItems.map((item, index) => ({
    id: item.id?.trim() || `${item.company.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${index}`,
    company: item.company,
    logo: item.logo?.trim() || undefined,
    logoBg: item.logoBg ?? "light",
    companyUrl: item.companyUrl?.trim() || undefined,
    current: Boolean(item.current),
    location: resolveLocalizedText(item.location, locale) || undefined,
    employmentType: resolveLocalizedText(item.employmentType, locale) || undefined,
    role: resolveLocalizedText(item.role, locale),
    period: resolveLocalizedText(item.period, locale),
    description: resolveLocalizedText(item.description, locale),
    responsibilities: resolveLocalizedList(item.responsibilities, locale),
    technologies: resolveTechnologies(item),
  }))
}
