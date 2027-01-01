"use client"

import { useEffect } from "react"

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const root = document.documentElement
    root.classList.add("dark")
    root.style.colorScheme = "dark"
  }, [])

  return <>{children}</>
}
