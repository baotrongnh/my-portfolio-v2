"use client"

import React, { useEffect, useState } from "react"
import { AppleHelloEnglishEffect } from "@/components/ui/apple-hello-effect"

export function SplashScreen({ children }: { children: React.ReactNode }) {
  const [showSplash, setShowSplash] = useState(true)
  const [canContinue, setCanContinue] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setCanContinue(true), 2700)
    return () => clearTimeout(timer)
  }, [])

  const handleContinue = () => {
    if (canContinue) {
      setShowSplash(false)
    }
  }

  if (showSplash) {
    return (
      <div
        onClick={handleContinue}
        className={`fixed top-0 z-[100] flex h-svh w-screen flex-col items-center justify-center transition-colors duration-500 ${
          canContinue ? "cursor-pointer bg-background/95 backdrop-blur-md" : "bg-background"
        }`}
      >
        <AppleHelloEnglishEffect speed={0.6} />

        {canContinue && (
          <div className="absolute bottom-20 text-sm font-medium text-muted-foreground">
            Click anywhere to enter
          </div>
        )}
      </div>
    )
  }

  return children
}
