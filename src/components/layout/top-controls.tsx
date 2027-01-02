"use client"

import { setLocale } from "@/app/actions/locale"
import { useSectionActions } from "@/components/providers/active-section-provider"
import {
  useHeroMode,
  type HeroModeId,
  type HeroModelId,
} from "@/components/providers/hero-mode-provider"
import { prefetchHeroModel } from "@/components/three/load-studio-model"
import { warmPhotoGallery } from "@/lib/photo-gallery"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Camera, Code2, Command } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useLocale, useTranslations } from "next-intl"
import { useRouter } from "next/navigation"
import { useState } from "react"

const LANGUAGES = [
  {
    label: "Tiếng Việt",
    value: "vi",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
        <mask id="flag-vi">
          <circle cx="256" cy="256" r="256" fill="#fff" />
        </mask>
        <g mask="url(#flag-vi)">
          <path fill="#d80027" d="M0 0h512v512H0z" />
          <path
            fill="#ffda44"
            d="m256 133.6l27.6 85H373L300.7 271l27.6 85l-72.3-52.5l-72.3 52.6l27.6-85l-72.3-52.6h89.4z"
          />
        </g>
      </svg>
    ),
  },
  {
    label: "English",
    value: "en",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
        <mask id="flag-en">
          <circle cx="256" cy="256" r="256" fill="#fff" />
        </mask>
        <g mask="url(#flag-en)">
          <path
            fill="#eee"
            d="M256 0h256v64l-32 32l32 32v64l-32 32l32 32v64l-32 32l32 32v64l-256 32L0 448v-64l32-32l-32-32v-64z"
          />
          <path
            fill="#d80027"
            d="M224 64h288v64H224Zm0 128h288v64H256ZM0 320h512v64H0Zm0 128h512v64H0Z"
          />
          <path fill="#0052b4" d="M0 0h256v256H0Z" />
          <path
            fill="#eee"
            d="m187 243l57-41h-70l57 41l-22-67zm-81 0l57-41H93l57 41l-22-67zm-81 0l57-41H12l57 41l-22-67zm162-81l57-41h-70l57 41l-22-67zm-81 0l57-41H93l57 41l-22-67zm-81 0l57-41H12l57 41l-22-67Zm162-82l57-41h-70l57 41l-22-67Zm-81 0l57-41H93l57 41l-22-67zm-81 0l57-41H12l57 41l-22-67Z"
          />
        </g>
      </svg>
    ),
  },
]

const GLOBE_ICON = (
  <svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 24 24">
    <path
      fill="currentColor"
      d="M14.022 7h1a1 1 0 0 1 1 1v1a1 1 0 0 0 2 0V8a3.003 3.003 0 0 0-3-3h-1a1 1 0 0 0 0 2m-4 9h-1a1 1 0 0 1-1-1v-1a1 1 0 0 0-2 0v1a3.003 3.003 0 0 0 3 3h1a1 1 0 0 0 0-2m11-1a1 1 0 0 0 0-2h-3v-.5a1 1 0 0 0-2 0v.5h-3a1 1 0 0 0 0 2h5.184a6.7 6.7 0 0 1-1.225 2.527a6.7 6.7 0 0 1-.63-.983a1 1 0 1 0-1.779.912a8.7 8.7 0 0 0 .96 1.468a6.6 6.6 0 0 1-2.426 1.099a1 1 0 0 0 .427 1.954a8.6 8.6 0 0 0 3.445-1.622a8.7 8.7 0 0 0 3.469 1.622a1 1 0 1 0 .43-1.954a6.7 6.7 0 0 1-2.446-1.09A8.74 8.74 0 0 0 20.244 15Zm-11.97-3.757a1 1 0 0 0 1.94-.486l-1.757-7.03a2.281 2.281 0 0 0-4.426 0l-1.757 7.03a1 1 0 0 0 1.94.486L5.552 9h2.94ZM6.052 7l.698-2.787a.291.291 0 0 1 .544 0L7.991 7Z"
    />
  </svg>
)

function TrebleClefIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {/* Official Lucide treble clef (clef-treble, ISC license) */}
      <path d="M10.586 21.414a2 2 0 0 0 3.378-1.791L11.036 4.377a2 2 0 1 1 3.378 1.037C12.414 7.414 7 8 7 13a5 5 0 0 0 5 5a5 4 0 0 0 5-4a3 3 0 0 0-3-3a3 2 0 0 0-3 2" />
    </svg>
  )
}

const MODE_ICON: Record<HeroModeId, React.ComponentType<{ className?: string }>> = {
  tech: Code2,
  music: TrebleClefIcon,
  photo: Camera,
}

const NEXT_MODE_FIRST_MODEL: Record<HeroModeId, HeroModelId> = {
  tech: "piano",
  music: "camera",
  photo: "laptop",
}

export function TopControls() {
  const t = useTranslations("HomePage")
  const cmdT = useTranslations("CommandPalette")
  const initialLocale = useLocale()
  const [currentLocale, setCurrentLocale] = useState(initialLocale)
  const router = useRouter()
  const prefersReducedMotion = useReducedMotion()
  const { mode, cycleMode } = useHeroMode()
  const { setCommandOpen } = useSectionActions()

  const handleChangeLanguage = async (newLocale: string) => {
    setCurrentLocale(newLocale)
    await setLocale(newLocale)
    router.refresh()
  }

  const prefetchNextMode = () => {
    const upcoming = NEXT_MODE_FIRST_MODEL[mode]
    prefetchHeroModel(upcoming)
    if (upcoming === "camera") {
      warmPhotoGallery()
    }
  }

  const ActiveModeIcon = MODE_ICON[mode]
  const modeLabel = t(`modes.${mode}`)

  return (
    <div className="fixed top-4 right-4 z-40 flex items-center gap-2">
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        aria-label={`${cmdT("trigger")} (Ctrl+K)`}
        title={`${cmdT("trigger")} (⌘K / Ctrl+K)`}
        className="hidden h-9 items-center gap-1 rounded-full border border-white/10 bg-[#141418]/92 px-2.5 font-mono text-[11px] font-medium text-muted-foreground backdrop-blur-xl transition-colors duration-200 hover:border-white/25 hover:bg-[#1b1b21] hover:text-foreground sm:inline-flex"
      >
        <Command className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
        <span>K</span>
      </button>

      <button
        type="button"
        onMouseEnter={prefetchNextMode}
        onFocus={prefetchNextMode}
        onClick={cycleMode}
        aria-label={`${modeLabel} — ${t("modes.switchHint")}`}
        title={`${modeLabel} · ${t("modes.switchHint")}`}
        className="group inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/35 bg-[#141418]/92 text-foreground backdrop-blur-xl transition-all duration-300 hover:border-accent/70 hover:bg-[#1b1b21] active:scale-[0.95]"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={mode}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, rotate: -20, scale: 0.75 }
            }
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, rotate: 20, scale: 0.75 }
            }
            transition={{ duration: 0.18 }}
            className="flex items-center justify-center"
          >
            <ActiveModeIcon
              className={
                mode === "music"
                  ? "h-[18px] w-[18px] shrink-0 text-accent"
                  : "h-4 w-4 shrink-0 text-accent"
              }
            />
          </motion.span>
        </AnimatePresence>
      </button>

      <Select onValueChange={handleChangeLanguage} value={currentLocale}>
        <SelectTrigger className="h-9 rounded-full border-white/10 bg-[#141418]/92 px-3 text-xs backdrop-blur-xl hover:bg-[#1b1b21]">
          <SelectValue placeholder={GLOBE_ICON} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>{t("languages")}</SelectLabel>
            {LANGUAGES.map((language) => (
              <SelectItem value={language.value} key={language.value}>
                {language.icon}
                {language.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}
