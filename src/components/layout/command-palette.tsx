"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  BriefcaseBusiness,
  Camera,
  Check,
  Copy,
  Download,
  FileText,
  FolderGit2,
  Home,
  ImageIcon,
  Languages,
  Laptop,
  Mail,
  Music,
  Search,
  ShieldCheck,
  User,
  Wrench,
} from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { setLocale } from "@/app/actions/locale"
import {
  useModalState,
  type SectionId,
} from "@/components/providers/active-section-provider"
import {
  useHeroMode,
  type HeroModeId,
  type HeroModelId,
} from "@/components/providers/hero-mode-provider"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { getProfile } from "@/lib/profile"
import { cn } from "@/lib/utils"

interface CommandItem {
  id: string
  group: "sections" | "studio" | "actions"
  label: string
  keywords: string
  icon: typeof Home
  run: () => void
}

export function CommandPalette() {
  const { commandOpen, setCommandOpen } = useModalState()

  // Global Cmd+K / Ctrl+K toggle (tiny listener only — heavy palette UI mounts strictly when open)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (document.documentElement.getAttribute("data-splash-active") === "true") {
          return
        }
        e.preventDefault()
        setCommandOpen(!commandOpen)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [commandOpen, setCommandOpen])

  if (!commandOpen) return null

  return <CommandPaletteDialog />
}

function CommandPaletteDialog() {
  const locale = useLocale()
  const router = useRouter()
  const t = useTranslations("CommandPalette")
  const dockT = useTranslations("Dock")
  const profile = getProfile(locale)

  const {
    commandOpen,
    setCommandOpen,
    scrollToSection,
    setCvModalOpen,
    triggerCameraSnap,
  } = useModalState()
  const { selectModeAndModel } = useHeroMode()

  const [query, setQuery] = useState("")
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [emailCopied, setEmailCopied] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleOpenChange = useCallback(
    (open: boolean) => {
      setCommandOpen(open)
      if (!open) {
        setQuery("")
        setSelectedIdx(0)
        setEmailCopied(false)
      }
    },
    [setCommandOpen],
  )

  const allItems = useMemo<CommandItem[]>(() => {
    const goSection = (id: SectionId) => () => {
      handleOpenChange(false)
      scrollToSection(id)
    }
    const goStudio = (m: HeroModeId, model: HeroModelId) => () => {
      handleOpenChange(false)
      selectModeAndModel(m, model)
      scrollToSection("hero")
    }

    return [
      {
        id: "sec-hero",
        group: "sections",
        label: dockT("home"),
        keywords: "home hero top trang chu dau trang",
        icon: Home,
        run: goSection("hero"),
      },
      {
        id: "sec-about",
        group: "sections",
        label: dockT("about"),
        keywords: "about bio avatar ve minh gioi thieu",
        icon: User,
        run: goSection("about"),
      },
      {
        id: "sec-experience",
        group: "sections",
        label: dockT("experience"),
        keywords: "experience career ey mindx fpt kinh nghiem hanh trinh",
        icon: BriefcaseBusiness,
        run: goSection("experience"),
      },
      {
        id: "sec-skill",
        group: "sections",
        label: dockT("skills"),
        keywords: "skills stack tech react nextjs nestjs ky nang cong cu",
        icon: Wrench,
        run: goSection("skill"),
      },
      {
        id: "sec-project",
        group: "sections",
        label: dockT("projects"),
        keywords: "projects homeiq lensor phu cuong cih ours du an",
        icon: FolderGit2,
        run: goSection("project"),
      },
      {
        id: "sec-contact",
        group: "sections",
        label: dockT("contact"),
        keywords: "contact email phone social lien he",
        icon: Mail,
        run: goSection("contact"),
      },
      {
        id: "studio-laptop",
        group: "studio",
        label: t("models.laptop"),
        keywords: "macbook laptop code tech developer",
        icon: Laptop,
        run: goStudio("tech", "laptop"),
      },
      {
        id: "studio-audit",
        group: "studio",
        label: t("models.audit"),
        keywords: "audit ey it auditor server rack tech kiem toan",
        icon: ShieldCheck,
        run: goStudio("tech", "audit"),
      },
      {
        id: "studio-piano",
        group: "studio",
        label: t("models.piano"),
        keywords: "piano grand music am nhac dan",
        icon: Music,
        run: goStudio("music", "piano"),
      },
      {
        id: "studio-guitar",
        group: "studio",
        label: t("models.guitar"),
        keywords: "guitar acoustic music am nhac dan",
        icon: Music,
        run: goStudio("music", "guitar"),
      },
      {
        id: "studio-flute",
        group: "studio",
        label: t("models.flute"),
        keywords: "flute sao truc go music am nhac",
        icon: Music,
        run: goStudio("music", "flute"),
      },
      {
        id: "studio-violin",
        group: "studio",
        label: t("models.violin"),
        keywords: "violin bow music am nhac dan",
        icon: Music,
        run: goStudio("music", "violin"),
      },
      {
        id: "studio-camera",
        group: "studio",
        label: t("models.camera"),
        keywords: "sony a7 camera photo photography nhiep anh may anh",
        icon: Camera,
        run: goStudio("photo", "camera"),
      },
      {
        id: "act-view-cv",
        group: "actions",
        label: t("actions.viewCv"),
        keywords: "cv resume pdf preview xem cv",
        icon: FileText,
        run: () => {
          handleOpenChange(false)
          setCvModalOpen(true)
        },
      },
      {
        id: "act-download-cv",
        group: "actions",
        label: t("actions.downloadCv"),
        keywords: "download cv resume pdf tai cv",
        icon: Download,
        run: () => {
          handleOpenChange(false)
          const a = document.createElement("a")
          a.href = profile.cvPath
          a.download = "Resume_CV_NguyenHuynhBaoTrong.pdf"
          a.click()
        },
      },
      {
        id: "act-gallery",
        group: "actions",
        label: t("actions.openGallery"),
        keywords: "photo gallery shots sony album anh chup",
        icon: ImageIcon,
        run: () => {
          handleOpenChange(false)
          selectModeAndModel("photo", "camera")
          scrollToSection("hero")
          window.setTimeout(() => triggerCameraSnap(), 160)
        },
      },
      {
        id: "act-copy-email",
        group: "actions",
        label: emailCopied ? t("actions.emailCopied") : t("actions.copyEmail"),
        keywords: "copy email mail nhbaotrong sao chep",
        icon: emailCopied ? Check : Copy,
        run: () => {
          void navigator.clipboard?.writeText(profile.email)
          setEmailCopied(true)
          window.setTimeout(() => {
            handleOpenChange(false)
          }, 650)
        },
      },
      {
        id: "act-locale",
        group: "actions",
        label: t("actions.toggleLanguage"),
        keywords: "language english vietnamese tieng viet ngon ngu",
        icon: Languages,
        run: async () => {
          const next = locale === "vi" ? "en" : "vi"
          handleOpenChange(false)
          await setLocale(next)
          router.refresh()
        },
      },
    ]
  }, [
    locale,
    dockT,
    t,
    profile,
    emailCopied,
    handleOpenChange,
    scrollToSection,
    selectModeAndModel,
    setCvModalOpen,
    triggerCameraSnap,
    router,
  ])

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allItems
    return allItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q),
    )
  }, [allItems, query])

  const safeSelectedIdx = Math.min(
    selectedIdx,
    Math.max(0, filteredItems.length - 1),
  )

  const grouped = useMemo(() => {
    const order: Array<"sections" | "studio" | "actions"> = [
      "sections",
      "studio",
      "actions",
    ]
    return order
      .map((group) => ({
        group,
        items: filteredItems.filter((i) => i.group === group),
      }))
      .filter((entry) => entry.items.length > 0)
  }, [filteredItems])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (filteredItems.length === 0) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIdx((prev) => (prev + 1) % filteredItems.length)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIdx(
        (prev) => (prev - 1 + filteredItems.length) % filteredItems.length,
      )
    } else if (e.key === "Enter") {
      e.preventDefault()
      filteredItems[safeSelectedIdx]?.run()
    }
  }

  return (
    <Dialog open={commandOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        onKeyDown={handleKeyDown}
        showCloseButton={false}
        className="top-[22%] flex max-h-[70vh] w-[92vw] max-w-lg translate-y-0 flex-col gap-0 overflow-hidden border-white/14 bg-[#141418]/98 p-0 text-foreground shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:max-w-lg"
      >
        <DialogTitle className="sr-only">{t("trigger")}</DialogTitle>
        <DialogDescription className="sr-only">
          {t("placeholder")}
        </DialogDescription>

        {/* Search Input */}
        <div className="flex shrink-0 items-center gap-2.5 border-b border-white/[0.08] px-4 py-3">
          <Search
            className="h-4 w-4 shrink-0 text-muted-foreground"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelectedIdx(0)
            }}
            placeholder={t("placeholder")}
            className="h-7 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
          />
          <kbd className="hidden rounded border border-white/12 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="panel-scroll min-h-0 flex-1 overflow-y-auto p-2">
          {grouped.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted-foreground">
              {t("empty")}
            </p>
          ) : (
            grouped.map(({ group, items }) => (
              <div key={group} className="mb-2 last:mb-0">
                <p className="px-2.5 py-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground/75 uppercase">
                  {t(`groups.${group}`)}
                </p>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const flatIdx = filteredItems.indexOf(item)
                    const isSelected = flatIdx === safeSelectedIdx
                    const Icon = item.icon

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setSelectedIdx(flatIdx)}
                        onClick={item.run}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors sm:text-[13px]",
                          isSelected
                            ? "bg-accent/15 text-foreground"
                            : "text-foreground/80 hover:bg-white/[0.05] hover:text-foreground",
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isSelected ? "text-accent" : "text-muted-foreground",
                          )}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
