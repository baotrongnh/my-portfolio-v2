"use client"

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

export type SectionId = "hero" | "about" | "experience" | "skill" | "project" | "contact"

export const SECTION_IDS: SectionId[] = [
  "hero",
  "about",
  "experience",
  "skill",
  "project",
  "contact",
]

export const SELECT_PROJECT_EVENT = "nhbt:select-project"
export const CAMERA_SNAP_EVENT = "nhbt:camera-snap"

interface SectionActionsContextType {
  setActiveSection: (section: SectionId) => void
  scrollToSection: (section: SectionId) => void
  openProjectByKey: (projectKey: string) => void
  triggerCameraSnap: () => void
  setCvModalOpen: (open: boolean) => void
  setCommandOpen: (open: boolean) => void
}

interface ModalStateContextType {
  cvModalOpen: boolean
  commandOpen: boolean
}

const ActiveSectionValueContext = createContext<SectionId | null>(null)
const ModalStateContext = createContext<ModalStateContextType | null>(null)
const SectionActionsContext = createContext<SectionActionsContextType | null>(null)

export function ActiveSectionProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSection] = useState<SectionId>("hero")
  const [cvModalOpen, setCvModalOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)

  // Expose active section to CSS so off-screen Hero ambient animations pause automatically
  useEffect(() => {
    document.documentElement.dataset.activeSection = activeSection
  }, [activeSection])

  const scrollToSection = useCallback((section: SectionId) => {
    setActiveSection(section)
    const target = document.getElementById(section)
    if (!target) return

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    })
  }, [])

  const openProjectByKey = useCallback(
    (projectKey: string) => {
      window.dispatchEvent(new CustomEvent(SELECT_PROJECT_EVENT, { detail: projectKey }))
      scrollToSection("project")
    },
    [scrollToSection],
  )

  const triggerCameraSnap = useCallback(() => {
    window.dispatchEvent(new Event(CAMERA_SNAP_EVENT))
  }, [])

  const actions = useMemo<SectionActionsContextType>(
    () => ({
      setActiveSection,
      scrollToSection,
      openProjectByKey,
      triggerCameraSnap,
      setCvModalOpen,
      setCommandOpen,
    }),
    [scrollToSection, openProjectByKey, triggerCameraSnap],
  )

  const modalState = useMemo<ModalStateContextType>(
    () => ({ cvModalOpen, commandOpen }),
    [cvModalOpen, commandOpen],
  )

  return (
    <SectionActionsContext.Provider value={actions}>
      <ModalStateContext.Provider value={modalState}>
        <ActiveSectionValueContext.Provider value={activeSection}>
          {children}
        </ActiveSectionValueContext.Provider>
      </ModalStateContext.Provider>
    </SectionActionsContext.Provider>
  )
}

/** Stable actions only — never triggers re-renders on scroll or modal state changes. */
export function useSectionActions() {
  const ctx = useContext(SectionActionsContext)
  if (!ctx) {
    throw new Error("useSectionActions must be used within ActiveSectionProvider")
  }
  return ctx
}

/** Modal open flags + actions — never triggers re-renders on scroll. */
export function useModalState() {
  const state = useContext(ModalStateContext)
  const actions = useSectionActions()
  if (!state) {
    throw new Error("useModalState must be used within ActiveSectionProvider")
  }
  return { ...state, ...actions }
}

/** Full active-section hook for components that react to the currently visible section. */
export function useActiveSection() {
  const activeSection = useContext(ActiveSectionValueContext)
  const actions = useSectionActions()
  if (!activeSection) {
    throw new Error("useActiveSection must be used within ActiveSectionProvider")
  }
  return { activeSection, ...actions }
}
