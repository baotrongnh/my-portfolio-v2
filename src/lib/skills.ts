import skillsData from "@/data/skills.json"
import type { Project } from "@/lib/projects"

export type SkillCategoryKey =
  | "languages"
  | "frontend"
  | "styling"
  | "backend"
  | "databases"
  | "state"
  | "ai"
  | "tools"
  | "audit"

export interface SkillCategoryEntry {
  category: string
  items: string[]
  note?: string
}

export interface SkillContent {
  title: string
  titleHighlight: string
  description: string
  skills: Record<SkillCategoryKey, SkillCategoryEntry>
}

export function getSkillContent(locale: string): SkillContent {
  if (locale === "vi") return skillsData.vi as SkillContent
  return skillsData.en as SkillContent
}

// Normalized alias map between Skill chip labels and Project technology tags
const SKILL_PROJECT_ALIASES: Record<string, readonly string[]> = {
  reactjs: ["react", "reactjs"],
  "next.js": ["next.js", "nextjs"],
  "react native": ["react native"],
  "tailwind css": ["tailwind css", "tailwindcss"],
  typescript: ["typescript"],
  nestjs: ["nestjs"],
  expressjs: ["expressjs", "express"],
  postgresql: ["postgresql", "postgres"],
  mysql: ["mysql"],
  mongodb: ["mongodb"],
  redis: ["redis"],
  zustand: ["zustand"],
  "arduino / iot": ["arduino", "iot"],
}

export function getProjectsForSkill(skillName: string, projects: Project[]): Project[] {
  const key = skillName.trim().toLowerCase()
  const aliases = SKILL_PROJECT_ALIASES[key]
  if (!aliases) return []
  return projects.filter((project) =>
    project.technologies.some((tech) => aliases.includes(tech.trim().toLowerCase())),
  )
}
