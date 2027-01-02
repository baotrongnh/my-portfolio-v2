"use client"

import {
  SECTION_IDS,
  useActiveSection,
  type SectionId,
} from "@/components/providers/active-section-provider"
import {
  BGM_RELEASE_EVENT,
  BGM_SUPPRESS_EVENT,
  GLOBAL_MUTE_EVENT,
  INSTRUMENT_PLAY_CHANGE_EVENT,
  stopInstrumentTrack,
  type InstrumentModelId,
} from "@/lib/studio-audio"
import { cn } from "@/lib/utils"
import { VolumeX } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react"

const SECTION_LABEL_KEY: Record<SectionId, string> = {
  hero: "home",
  about: "about",
  experience: "experience",
  skill: "skills",
  project: "projects",
  contact: "contact",
}

const TARGET_BGM_VOLUME = 0.3

const INSTRUMENT_NAMES: Record<InstrumentModelId, { vi: string; en: string }> = {
  piano: { vi: "Piano", en: "Piano" },
  guitar: { vi: "Guitar", en: "Guitar" },
  flute: { vi: "Sáo trúc", en: "Flute" },
  violin: { vi: "Violin", en: "Violin" },
}

export function BackgroundMusic() {
  const locale = useLocale()
  const isVi = locale === "vi"
  const audioRef = useRef<HTMLAudioElement>(null)
  const savedMuteRef = useRef(false)
  const isMutedRef = useRef(false)
  const isPlayingRef = useRef(false)
  const hasInteractedRef = useRef(false)
  const suppressedByInstrumentRef = useRef(false)
  const shouldResumeAfterInstrumentRef = useRef(false)
  const fadeRafRef = useRef<number | null>(null)

  const [isMuted, setIsMuted] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [activeInstrument, setActiveInstrument] =
    useState<InstrumentModelId | null>(null)

  const cancelFade = useCallback(() => {
    if (fadeRafRef.current !== null) {
      window.cancelAnimationFrame(fadeRafRef.current)
      fadeRafRef.current = null
    }
  }, [])

  const fadeVolume = useCallback(
    (
      audio: HTMLAudioElement,
      toVolume: number,
      durationMs: number,
      onComplete?: () => void,
    ) => {
      cancelFade()
      const fromVolume = audio.volume
      const start = performance.now()

      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / durationMs)
        audio.volume = Math.max(
          0,
          Math.min(1, fromVolume + (toVolume - fromVolume) * progress),
        )
        if (progress < 1) {
          fadeRafRef.current = window.requestAnimationFrame(step)
        } else {
          fadeRafRef.current = null
          onComplete?.()
        }
      }
      fadeRafRef.current = window.requestAnimationFrame(step)
    },
    [cancelFade],
  )

  useEffect(() => {
    const savedMuteState = localStorage.getItem("nhbt-music-muted") === "true"
    savedMuteRef.current = savedMuteState
    isMutedRef.current = savedMuteState

    if (audioRef.current) {
      audioRef.current.muted = savedMuteState
      audioRef.current.volume = TARGET_BGM_VOLUME
    }

    return () => cancelFade()
  }, [cancelFade])

  // Track active 3D instrument playback so the sound-wave badge reflects live instrument tracks too
  useEffect(() => {
    const onInstrumentChange = (e: Event) => {
      const id = (e as CustomEvent<InstrumentModelId | null>).detail ?? null
      setActiveInstrument(id)
    }
    window.addEventListener(INSTRUMENT_PLAY_CHANGE_EVENT, onInstrumentChange)
    return () =>
      window.removeEventListener(INSTRUMENT_PLAY_CHANGE_EVENT, onInstrumentChange)
  }, [])

  // Coordinate clean BGM pause / resume when a 3D musical instrument track plays
  useEffect(() => {
    const onSuppress = () => {
      const audio = audioRef.current
      const wasActive =
        isPlayingRef.current ||
        (!hasInteractedRef.current && !savedMuteRef.current)
      shouldResumeAfterInstrumentRef.current =
        shouldResumeAfterInstrumentRef.current || (wasActive && !isMutedRef.current)
      suppressedByInstrumentRef.current = true
      hasInteractedRef.current = true

      if (audio && !audio.paused) {
        fadeVolume(audio, 0, 220, () => {
          if (suppressedByInstrumentRef.current) {
            audio.pause()
          }
        })
      }
    }

    const onRelease = () => {
      const audio = audioRef.current
      suppressedByInstrumentRef.current = false
      const shouldResume =
        shouldResumeAfterInstrumentRef.current && !isMutedRef.current
      shouldResumeAfterInstrumentRef.current = false

      if (audio && shouldResume) {
        audio.muted = false
        audio.volume = 0
        audio
          .play()
          .then(() => {
            isPlayingRef.current = true
            setIsPlaying(true)
            fadeVolume(audio, TARGET_BGM_VOLUME, 450)
          })
          .catch(() => {})
      }
    }

    window.addEventListener(BGM_SUPPRESS_EVENT, onSuppress)
    window.addEventListener(BGM_RELEASE_EVENT, onRelease)
    return () => {
      window.removeEventListener(BGM_SUPPRESS_EVENT, onSuppress)
      window.removeEventListener(BGM_RELEASE_EVENT, onRelease)
    }
  }, [fadeVolume])

  // Start background music on first user interaction (unless an instrument started first)
  useEffect(() => {
    const cleanupListeners = () => {
      window.removeEventListener("click", handleInteraction)
      window.removeEventListener("keydown", handleInteraction)
      window.removeEventListener("touchstart", handleInteraction)
      window.removeEventListener("scroll", handleInteraction)
    }

    const handleInteraction = () => {
      if (hasInteractedRef.current) return
      hasInteractedRef.current = true
      cleanupListeners()

      if (suppressedByInstrumentRef.current) {
        shouldResumeAfterInstrumentRef.current = !savedMuteRef.current
        return
      }

      const audio = audioRef.current
      if (audio) {
        audio.muted = savedMuteRef.current
        audio.volume = TARGET_BGM_VOLUME
        audio
          .play()
          .then(() => {
            isPlayingRef.current = true
            setIsPlaying(true)
            isMutedRef.current = savedMuteRef.current
            setIsMuted(savedMuteRef.current)
          })
          .catch(() => {})
      }
    }

    window.addEventListener("click", handleInteraction, { once: true })
    window.addEventListener("keydown", handleInteraction, { once: true })
    window.addEventListener("touchstart", handleInteraction, { once: true, passive: true })
    window.addEventListener("scroll", handleInteraction, { once: true, passive: true })

    return cleanupListeners
  }, [])

  const toggleMute = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return

    // If an instrument track is currently playing, muting stops it cleanly too
    if (suppressedByInstrumentRef.current && !isMutedRef.current) {
      shouldResumeAfterInstrumentRef.current = false
      stopInstrumentTrack(false)
      suppressedByInstrumentRef.current = false
      audio.muted = true
      audio.pause()
      isMutedRef.current = true
      setIsMuted(true)
      localStorage.setItem("nhbt-music-muted", "true")
      window.dispatchEvent(new CustomEvent(GLOBAL_MUTE_EVENT))
      return
    }

    if (!isPlayingRef.current) {
      hasInteractedRef.current = true
      audio.muted = false
      audio.volume = TARGET_BGM_VOLUME
      audio
        .play()
        .then(() => {
          isPlayingRef.current = true
          setIsPlaying(true)
          isMutedRef.current = false
          setIsMuted(false)
          localStorage.setItem("nhbt-music-muted", "false")
        })
        .catch(() => {})
      return
    }

    const newMuted = !isMutedRef.current
    audio.muted = newMuted
    isMutedRef.current = newMuted
    setIsMuted(newMuted)
    localStorage.setItem("nhbt-music-muted", String(newMuted))

    if (!newMuted && !suppressedByInstrumentRef.current && audio.paused) {
      audio.volume = TARGET_BGM_VOLUME
      audio.play().catch(() => {})
    }
  }, [])

  const soundActive = Boolean(activeInstrument) || (isPlaying && !isMuted)

  const statusLabel = activeInstrument
    ? isVi
      ? `Đang phát · ${INSTRUMENT_NAMES[activeInstrument].vi}`
      : `Playing · ${INSTRUMENT_NAMES[activeInstrument].en}`
    : soundActive
      ? isVi
        ? "Nhạc nền · Tắt tiếng"
        : "Ambient · Mute"
      : isVi
        ? "Bật nhạc nền"
        : "Play ambient music"

  return (
    <>
      <audio
        ref={audioRef}
        src="/audio/background-music.mp3"
        loop
        preload="none"
      />

      {/* Refined Sound-Wave Audio Button + Mobile Top Progress — Top Left */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1.6, duration: 0.45 }}
        className="group fixed top-4 left-4 z-[100] flex items-center gap-1.5 sm:gap-2"
      >
        <button
          type="button"
          onClick={toggleMute}
          className={cn(
            "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border backdrop-blur-xl transition-all duration-300 ease-out active:scale-95 sm:h-10 sm:w-10",
            soundActive
              ? "border-accent/40 bg-[#141418]/92 shadow-[0_0_20px_-6px_var(--accent)] hover:border-accent/70 hover:bg-[#1b1b22]"
              : "border-white/10 bg-[#141418]/92 hover:border-white/25 hover:bg-white/10",
          )}
          aria-label={statusLabel}
          title={statusLabel}
        >
          <AnimatePresence mode="wait" initial={false}>
            {soundActive ? (
              <motion.span
                key="wave"
                initial={{ opacity: 0, scale: 0.65 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.65 }}
                transition={{ duration: 0.18 }}
                aria-hidden="true"
                className="flex h-3.5 items-end gap-[2.5px]"
              >
                <span
                  className="sound-wave-bar h-3.5 w-[2.5px] rounded-full bg-accent"
                  style={
                    {
                      "--wave-dur": "0.92s",
                      "--wave-delay": "0s",
                    } as CSSProperties
                  }
                />
                <span
                  className="sound-wave-bar h-3.5 w-[2.5px] rounded-full bg-accent"
                  style={
                    {
                      "--wave-dur": "0.72s",
                      "--wave-delay": "-0.34s",
                    } as CSSProperties
                  }
                />
                <span
                  className="sound-wave-bar h-3.5 w-[2.5px] rounded-full bg-accent"
                  style={
                    {
                      "--wave-dur": "1.08s",
                      "--wave-delay": "-0.18s",
                    } as CSSProperties
                  }
                />
              </motion.span>
            ) : (
              <motion.span
                key="muted"
                initial={{ opacity: 0, scale: 0.65 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.65 }}
                transition={{ duration: 0.18 }}
                className="flex items-center justify-center"
              >
                <VolumeX className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground" />
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        {/* Mobile Compact 6-Dot Section Progress right beside Audio Button */}
        <MobileTopProgress />

        {/* Minimal Desktop Hover Status Pill */}
        <span className="pointer-events-none hidden -translate-x-1 items-center gap-1.5 rounded-full border border-white/10 bg-[#141418]/92 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-foreground/85 opacity-0 backdrop-blur-xl transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 md:inline-flex">
          {soundActive && (
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
          )}
          <span>{statusLabel}</span>
        </span>
      </motion.div>
    </>
  )
}

function MobileTopProgress() {
  const t = useTranslations("Dock")
  const { activeSection, scrollToSection } = useActiveSection()
  const activeIdx = Math.max(0, SECTION_IDS.indexOf(activeSection))

  return (
    <nav
      aria-label="Section progress"
      className="flex h-9 items-center gap-0.5 rounded-full border border-white/10 bg-[#141418]/92 px-2 backdrop-blur-xl md:hidden"
    >
      {SECTION_IDS.map((id, idx) => {
        const isActive = activeSection === id
        const isPassed = idx < activeIdx
        const label = t(SECTION_LABEL_KEY[id])
        return (
          <button
            key={`top-dot-${id}`}
            type="button"
            onClick={() => scrollToSection(id)}
            aria-label={t("goTo", { section: label })}
            aria-current={isActive ? "step" : undefined}
            className="flex h-6 items-center justify-center px-[1.5px] focus-visible:outline-none"
          >
            <span
              className={cn(
                "block h-1.5 rounded-full transition-all duration-300",
                isActive
                  ? "w-3 bg-accent shadow-[0_0_8px_var(--accent)]"
                  : isPassed
                    ? "w-1.5 bg-accent/65"
                    : "w-1.5 bg-white/25",
              )}
            />
          </button>
        )
      })}
    </nav>
  )
}
