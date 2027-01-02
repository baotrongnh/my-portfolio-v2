"use client"

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

export type HeroModeId = "tech" | "music" | "photo"

export type HeroModelId =
  | "laptop"
  | "audit"
  | "piano"
  | "guitar"
  | "flute"
  | "violin"
  | "camera"

const HERO_MODE_ORDER: HeroModeId[] = ["tech", "music", "photo"]

const MODELS_BY_MODE: Record<HeroModeId, readonly HeroModelId[]> = {
  tech: ["laptop", "audit"],
  music: ["piano", "guitar", "flute", "violin"],
  photo: ["camera"],
}

export const MODE_ACCENT_HEX: Record<
  HeroModeId,
  { accent: number; light: number; glowRgba: string }
> = {
  tech: {
    accent: 0x6796f5,
    light: 0x93c5fd,
    glowRgba: "rgba(103, 150, 245, 0.16)",
  },
  music: {
    accent: 0xa78bfa,
    light: 0xc4b5fd,
    glowRgba: "rgba(167, 139, 250, 0.18)",
  },
  photo: {
    accent: 0x34d399,
    light: 0x6ee7b7,
    glowRgba: "rgba(52, 211, 153, 0.16)",
  },
}

interface HeroModeContextValue {
  mode: HeroModeId
  activeModel: HeroModelId
  modelIndex: number
  modeModels: readonly HeroModelId[]
  setMode: (nextMode: HeroModeId) => void
  cycleMode: () => void
  nextModel: () => void
  prevModel: () => void
  setModelIndex: (index: number) => void
  selectModeAndModel: (nextMode: HeroModeId, nextModel: HeroModelId) => void
}

const HeroModeContext = createContext<HeroModeContextValue | null>(null)

export function HeroModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<HeroModeId>("tech")
  const [modelIndexByMode, setModelIndexByMode] = useState<Record<HeroModeId, number>>({
    tech: 0,
    music: 0,
    photo: 0,
  })

  const modeModels = MODELS_BY_MODE[mode]
  const modelIndex = modelIndexByMode[mode] % modeModels.length
  const activeModel = modeModels[modelIndex] ?? modeModels[0]

  useEffect(() => {
    document.documentElement.dataset.heroMode = mode
  }, [mode])

  const setMode = useCallback((nextMode: HeroModeId) => {
    setModeState(nextMode)
  }, [])

  const cycleMode = useCallback(() => {
    setModeState((prev) => {
      const idx = HERO_MODE_ORDER.indexOf(prev)
      return HERO_MODE_ORDER[(idx + 1) % HERO_MODE_ORDER.length]
    })
  }, [])

  const nextModel = useCallback(() => {
    setModelIndexByMode((prev) => {
      const list = MODELS_BY_MODE[mode]
      if (list.length <= 1) return prev
      return {
        ...prev,
        [mode]: (prev[mode] + 1) % list.length,
      }
    })
  }, [mode])

  const prevModel = useCallback(() => {
    setModelIndexByMode((prev) => {
      const list = MODELS_BY_MODE[mode]
      if (list.length <= 1) return prev
      return {
        ...prev,
        [mode]: (prev[mode] - 1 + list.length) % list.length,
      }
    })
  }, [mode])

  const setModelIndex = useCallback(
    (index: number) => {
      setModelIndexByMode((prev) => {
        const list = MODELS_BY_MODE[mode]
        const safe = ((index % list.length) + list.length) % list.length
        return { ...prev, [mode]: safe }
      })
    },
    [mode],
  )

  const selectModeAndModel = useCallback(
    (nextMode: HeroModeId, nextModelId: HeroModelId) => {
      const list = MODELS_BY_MODE[nextMode]
      const targetIdx = list.indexOf(nextModelId)
      setModeState(nextMode)
      if (targetIdx >= 0) {
        setModelIndexByMode((prev) => ({ ...prev, [nextMode]: targetIdx }))
      }
    },
    [],
  )

  const value = useMemo<HeroModeContextValue>(
    () => ({
      mode,
      activeModel,
      modelIndex,
      modeModels,
      setMode,
      cycleMode,
      nextModel,
      prevModel,
      setModelIndex,
      selectModeAndModel,
    }),
    [
      mode,
      activeModel,
      modelIndex,
      modeModels,
      setMode,
      cycleMode,
      nextModel,
      prevModel,
      setModelIndex,
      selectModeAndModel,
    ],
  )

  return <HeroModeContext.Provider value={value}>{children}</HeroModeContext.Provider>
}

export function useHeroMode() {
  const ctx = useContext(HeroModeContext)
  if (!ctx) {
    throw new Error("useHeroMode must be used within HeroModeProvider")
  }
  return ctx
}
