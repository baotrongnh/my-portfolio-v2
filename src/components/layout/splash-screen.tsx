"use client"

import React, { useCallback, useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { AppleHelloEnglishEffect } from "@/components/ui/apple-hello-effect"

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

export function SplashScreen({ children }: { children: React.ReactNode }) {
  const prefersReducedMotion = useReducedMotion()
  const [showSplash, setShowSplash] = useState(true)

  const dismissSplash = useCallback(() => {
    setShowSplash(false)
  }, [])

  // Signal 3D engine so WebGL preloads silently behind the splash without competing
  // with the calligraphy draw, then wakes smoothly the instant the curtain dissolves.
  useEffect(() => {
    if (showSplash) {
      document.documentElement.setAttribute("data-splash-active", "true")
    } else {
      document.documentElement.removeAttribute("data-splash-active")
    }
    return () => {
      document.documentElement.removeAttribute("data-splash-active")
    }
  }, [showSplash])

  // Fallback auto-dismiss so entrance is always brisk and never stalls
  useEffect(() => {
    const fallbackMs = prefersReducedMotion ? 260 : 2150
    const timer = window.setTimeout(dismissSplash, fallbackMs)
    return () => window.clearTimeout(timer)
  }, [dismissSplash, prefersReducedMotion])

  const handleDrawComplete = useCallback(() => {
    window.setTimeout(dismissSplash, 220)
  }, [dismissSplash])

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
                    transition: { duration: 0.48, ease: EASE_OUT_EXPO },
                  }
            }
            className="fixed inset-0 z-[100] flex h-svh w-screen cursor-pointer flex-col items-center justify-center bg-[#0d0d10] will-change-[opacity,transform]"
          >
            <AppleHelloEnglishEffect
              speed={prefersReducedMotion ? 0.1 : 0.44}
              onAnimationComplete={handleDrawComplete}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
