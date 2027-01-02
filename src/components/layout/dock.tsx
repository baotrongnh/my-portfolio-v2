"use client"

import { cn } from "@/lib/utils"
import {
  BriefcaseBusiness,
  CodeXml,
  FolderGit2,
  Home,
  Mail,
  User,
  Wrench,
} from "lucide-react"
import {
  AnimatePresence,
  MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  useActiveSection,
  useSectionActions,
  type SectionId,
} from "@/components/providers/active-section-provider"

const DOCK_ITEMS: { titleKey: string; icon: React.ReactNode; target: SectionId }[] = [
  { titleKey: "home", icon: <Home className="h-full w-full" strokeWidth={1.75} />, target: "hero" },
  { titleKey: "about", icon: <User className="h-full w-full" strokeWidth={1.75} />, target: "about" },
  { titleKey: "experience", icon: <BriefcaseBusiness className="h-full w-full" strokeWidth={1.75} />, target: "experience" },
  { titleKey: "skills", icon: <Wrench className="h-full w-full" strokeWidth={1.75} />, target: "skill" },
  { titleKey: "projects", icon: <FolderGit2 className="h-full w-full" strokeWidth={1.75} />, target: "project" },
  { titleKey: "contact", icon: <Mail className="h-full w-full" strokeWidth={1.75} />, target: "contact" },
]

export function Dock() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-2 z-[90] flex justify-center">
      <div className="pointer-events-auto">
        <FloatingDockDesktop />
        <FloatingDockMobile />
      </div>
    </div>
  )
}

function FloatingDockDesktop() {
  const t = useTranslations("Dock")
  const mouseX = useMotionValue(Infinity)
  const { activeSection } = useActiveSection()
  const iconNodesRef = useRef<Array<HTMLDivElement | null>>([])
  const iconCentersRef = useRef<number[]>([])

  // Cache resting center-X coordinates once on enter/resize to avoid 6x forced reflow per pointer pixel
  const measureCenters = useCallback(() => {
    iconCentersRef.current = iconNodesRef.current.map((node) => {
      if (!node) return 0
      const r = node.getBoundingClientRect()
      return r.left + r.width / 2
    })
  }, [])

  useEffect(() => {
    const onResize = () => {
      iconCentersRef.current = []
    }
    window.addEventListener("resize", onResize, { passive: true })
    return () => window.removeEventListener("resize", onResize)
  }, [])

  return (
    <nav
      aria-label="Primary"
      onMouseEnter={() => {
        if (iconCentersRef.current.length !== DOCK_ITEMS.length) {
          measureCenters()
        }
      }}
      onMouseMove={(e) => mouseX.set(e.clientX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className={cn(
        "mx-auto hidden h-15 items-end gap-3.5 rounded-2xl border border-white/10 px-4 pb-2.5 md:flex",
        "bg-[#141418]/85 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.45)]",
      )}
    >
      {DOCK_ITEMS.map((item, idx) => (
        <IconContainer
          mouseX={mouseX}
          key={item.target}
          index={idx}
          centersRef={iconCentersRef}
          registerNode={(el) => {
            iconNodesRef.current[idx] = el
          }}
          title={t(item.titleKey)}
          icon={item.icon}
          target={item.target}
          isActive={item.target === activeSection}
        />
      ))}
    </nav>
  )
}

function FloatingDockMobile() {
  const t = useTranslations("Dock")
  const [open, setOpen] = useState(false)
  const { activeSection, scrollToSection } = useActiveSection()

  return (
    <div className="relative block md:hidden">
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="absolute bottom-full left-1/2 z-50 mb-3 flex -translate-x-1/2 flex-col gap-2"
            >
              {DOCK_ITEMS.map((item) => {
                const isActive = item.target === activeSection
                return (
                  <button
                    key={item.target}
                    type="button"
                    onClick={() => {
                      scrollToSection(item.target)
                      setOpen(false)
                    }}
                    className={cn(
                      "flex h-11 items-center gap-2.5 rounded-full border px-4 text-xs font-medium whitespace-nowrap transition-colors",
                      isActive
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-white/12 bg-[#16161b]/95 text-foreground",
                    )}
                    aria-label={t("goTo", { section: t(item.titleKey) })}
                  >
                    <span className="h-4 w-4">{item.icon}</span>
                    <span>{t(item.titleKey)}</span>
                  </button>
                )
              })}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "mobile-dock-button relative z-50 flex h-11 w-11 items-center justify-center rounded-full border border-white/10 text-foreground backdrop-blur-xl transition-transform active:scale-95",
          open && "border-accent/50 text-accent",
        )}
        aria-label={t("toggleNavigation")}
        aria-expanded={open}
      >
        <CodeXml className="h-4 w-4" strokeWidth={1.85} />
      </button>
    </div>
  )
}

function IconContainer({
  mouseX,
  index,
  centersRef,
  registerNode,
  title,
  icon,
  target,
  isActive,
}: {
  mouseX: MotionValue
  index: number
  centersRef: React.RefObject<number[]>
  registerNode: (el: HTMLDivElement | null) => void
  title: string
  icon: React.ReactNode
  target: SectionId
  isActive: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollToSection } = useSectionActions()
  const prefersReducedMotion = useReducedMotion()

  const distance = useTransform(mouseX, (val) => {
    if (!Number.isFinite(val)) return Infinity
    const cachedCenter = centersRef.current?.[index]
    if (cachedCenter) return val - cachedCenter
    const bounds = ref.current?.getBoundingClientRect()
    return bounds ? val - bounds.left - bounds.width / 2 : Infinity
  })

  const widthTransform = useTransform(distance, [-130, 0, 130], [38, 56, 38])
  const heightTransform = useTransform(distance, [-130, 0, 130], [38, 56, 38])
  const iconTransform = useTransform(distance, [-130, 0, 130], [18, 26, 18])

  const width = useSpring(widthTransform, { mass: 0.12, stiffness: 200, damping: 16 })
  const height = useSpring(heightTransform, { mass: 0.12, stiffness: 200, damping: 16 })
  const iconSize = useSpring(iconTransform, { mass: 0.12, stiffness: 200, damping: 16 })

  const [hovered, setHovered] = useState(false)

  return (
    <button
      type="button"
      onClick={() => scrollToSection(target)}
      aria-label={title}
      aria-current={isActive ? "page" : undefined}
      className="focus-visible:outline-none"
    >
      <motion.div
        ref={(el) => {
          ref.current = el
          registerNode(el)
        }}
        style={prefersReducedMotion ? { width: 38, height: 38 } : { width, height }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={cn(
          "relative flex aspect-square items-center justify-center rounded-xl transition-colors duration-150",
          isActive
            ? "bg-primary text-primary-foreground"
            : "bg-white/[0.05] text-foreground/75 hover:bg-white/[0.11] hover:text-foreground",
        )}
      >
        <AnimatePresence>
          {hovered && (
            <motion.span
              initial={{ opacity: 0, y: 6, x: "-50%" }}
              animate={{ opacity: 1, y: 0, x: "-50%" }}
              exit={{ opacity: 0, y: 2, x: "-50%" }}
              transition={{ duration: 0.14 }}
              className="pointer-events-none absolute -top-9 left-1/2 w-fit rounded-md border border-white/10 bg-[#18181d] px-2.5 py-1 text-xs font-medium whitespace-pre text-foreground"
            >
              {title}
            </motion.span>
          )}
        </AnimatePresence>

        <motion.div
          style={prefersReducedMotion ? { width: 18, height: 18 } : { width: iconSize, height: iconSize }}
          className="flex items-center justify-center"
        >
          {icon}
        </motion.div>
      </motion.div>
    </button>
  )
}
