import projectsData from "@/data/projects.json"

export type ProjectJson = (typeof projectsData)[number]
export type ProjectLocale = "en" | "vi"
export type Project = Omit<ProjectJson, "en" | "vi" | "link" | "github"> & {
  title: string
  role: string
  duration: string
  description: string
  link?: string
  github?: string
}

export function getProjects(locale: string): Project[] {
  const localeKey: ProjectLocale = locale === "vi" ? "vi" : "en"
  return projectsData.map((project) => ({
    key: project.key,
    thumbnail: project.thumbnail,
    link: project.link || undefined,
    github: project.github || undefined,
    technologies: project.technologies,
    ...project[localeKey],
  }))
}
