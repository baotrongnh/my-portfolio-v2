"use client"

import {
  BGM_RELEASE_EVENT,
  BGM_SUPPRESS_EVENT,
  GLOBAL_MUTE_EVENT,
  stopInstrumentTrack,
} from "@/lib/studio-audio"
import { cn } from "@/lib/utils"
import { Volume2, VolumeX } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useCallback, useEffect, useRef, useState } from "react"

const TARGET_BGM_VOLUME = 0.3

export function BackgroundMusic() {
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

  // Try to start background music on first user interaction (unless an instrument started first)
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

  return (
    <>
      <audio
        ref={audioRef}
        src="/audio/background-music.mp3"
        loop
        preload="none"
      />

      {/* Mute/Unmute Button — Top Left */}
      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1.6, duration: 0.45 }}
        onClick={toggleMute}
        className={cn(
          "fixed top-5 left-5 z-[100] flex items-center justify-center",
          "w-11 h-11 rounded-full",
          "bg-[#141418]/92 backdrop-blur-xl border border-white/10",
          "hover:bg-white/10 hover:border-white/20",
          "transition-all duration-300 ease-out",
          "group cursor-pointer",
        )}
        aria-label={isMuted ? "Unmute music" : "Mute music"}
      >
        <AnimatePresence mode="wait">
          {isMuted || !isPlaying ? (
            <motion.div
              key="muted"
              initial={{ opacity: 0, scale: 0.5, rotate: -90 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.5, rotate: 90 }}
              transition={{ duration: 0.2 }}
            >
              <VolumeX className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
            </motion.div>
          ) : (
            <motion.div
              key="playing"
              initial={{ opacity: 0, scale: 0.5, rotate: 90 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.5, rotate: -90 }}
              transition={{ duration: 0.2 }}
            >
              <Volume2 className="w-5 h-5 text-primary group-hover:text-foreground transition-colors" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </>
  )
}
