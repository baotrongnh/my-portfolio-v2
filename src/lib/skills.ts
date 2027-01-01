import skillsData from "@/data/skills.json"

export type SkillCategoryKey =
  | "languages"
  | "frontend"
  | "styling"
  | "backend"
  | "databases"
  | "state"
  | "ai"
  | "tools"

export type SkillContent = (typeof skillsData)["en"]

export function getSkillContent(locale: string): SkillContent {
  if (locale === "vi") return skillsData.vi
  return skillsData.en
}
