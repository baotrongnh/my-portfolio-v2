"use client"

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import { ArrowRight } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useTranslations } from "next-intl"
import { AppleHelloEnglishEffect } from "@/components/ui/apple-hello-effect"

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

export const SPLASH_DRAW_COMPLETE_EVENT = "nhbt:splash-draw-complete"
export const HERO_3D_READY_EVENT = "nhbt:hero-3d-ready"

export function SplashScreen({ children }: { children: React.ReactNode }) {
  const t = useTranslations("HomePage")
  const prefersReducedMotion = useReducedMotion()
  const [showSplash, setShowSplash] = useState(true)
  const [readyToEnter, setReadyToEnter] = useState(false)
  const drawDoneRef = useRef(false)

  const signalDrawComplete = useCallback(() => {
    if (drawDoneRef.current) return
    drawDoneRef.current = true
    document.documentElement.setAttribute("data-splash-phase", "ready")
    window.dispatchEvent(new Event(SPLASH_DRAW_COMPLETE_EVENT))
    setReadyToEnter(true)
  }, [])

  const dismissSplash = useCallback(() => {
    signalDrawComplete()
    setShowSplash(false)
  }, [signalDrawComplete])

  // Set data-splash-phase="drawing" synchronously BEFORE child HeroStudio3D effects run,
  // keeping WebGL/PMREM off the main thread while the pure-CSS "hello" stroke draws at 60/120 FPS.
  useLayoutEffect(() => {
    if (showSplash) {
      document.documentElement.setAttribute("data-splash-active", "true")
      if (!drawDoneRef.current) {
        document.documentElement.setAttribute("data-splash-phase", "drawing")
      }
    } else {
      document.documentElement.removeAttribute("data-splash-active")
      document.documentElement.removeAttribute("data-splash-phase")
    }
    return () => {
      document.documentElement.removeAttribute("data-splash-active")
      document.documentElement.removeAttribute("data-splash-phase")
    }
  }, [showSplash])

  // Guarantee the enter button & background WebGL warmup trigger even if CSS animation is skipped
  useEffect(() => {
    const fallbackMs = prefersReducedMotion ? 80 : 1850
    const timer = window.setTimeout(signalDrawComplete, fallbackMs)
    return () => window.clearTimeout(timer)
  }, [signalDrawComplete, prefersReducedMotion])

  // Keyboard support: Enter or Space enters cleanly once splash is shown
  useEffect(() => {
    if (!showSplash) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault()
        dismissSplash()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [showSplash, dismissSplash])

  return (
    <>
      {children}

      <AnimatePresence>
        {showSplash && (
          <motion.div
            key="portfolio-splash"
            onClick={dismissSplash}
            initial={{ opacity: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.2 } }
                : {
                    opacity: 0,
                    scale: 1.03,
                    transition: { duration: 0.44, ease: EASE_OUT_EXPO },
                  }
            }
            className="fixed inset-0 z-[100] flex h-svh w-screen cursor-pointer flex-col items-center justify-center bg-[#0d0d10] px-6 will-change-[opacity,transform]"
          >
            <div className="flex flex-col items-center">
              <AppleHelloEnglishEffect
                speed={prefersReducedMotion ? 0.1 : 0.44}
                reducedMotion={Boolean(prefersReducedMotion)}
                onAnimationComplete={signalDrawComplete}
              />

              {/* Reserved vertical slot so "hello" never shifts vertically when button appears */}
              <div className="mt-10 flex h-11 items-center justify-center">
                <motion.button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    dismissSplash()
                  }}
                  initial={false}
                  animate={
                    readyToEnter
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 8 }
                  }
                  transition={{
                    duration: prefersReducedMotion ? 0.12 : 0.42,
                    ease: EASE_OUT_EXPO,
                  }}
                  className="group inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 text-xs font-medium tracking-wide text-foreground/90 transition-colors duration-200 hover:border-white/30 hover:bg-white/[0.09] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                  style={{ pointerEvents: readyToEnter ? "auto" : "none" }}
                >
                  <span>{t("splashEnter")}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
