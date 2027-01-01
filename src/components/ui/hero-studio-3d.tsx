"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ChevronRight, Pause, Play, RotateCcw } from "lucide-react"
import { useReducedMotion } from "motion/react"
import {
  MODE_ACCENT_HEX,
  useHeroMode,
  type HeroModeId,
  type HeroModelId,
} from "@/components/layout/hero-mode-context"
import {
  FLUTE_PHRASE,
  GUITAR_STRING_NOTES,
  playCameraShutter,
  playFluteNote,
  playGuitarString,
  playPianoFrequency,
  playSoftPulseTone,
  playViolinString,
} from "@/lib/studio-audio"
import { cn } from "@/lib/utils"

// 10 white keys (C4–E5) + 7 black keys with exact frequencies
const WHITE_KEYS = [
  { note: "C4", freq: 261.63 },
  { note: "D4", freq: 293.66 },
  { note: "E4", freq: 329.63 },
  { note: "F4", freq: 349.23 },
  { note: "G4", freq: 392.0 },
  { note: "A4", freq: 440.0 },
  { note: "B4", freq: 493.88 },
  { note: "C5", freq: 523.25 },
  { note: "D5", freq: 587.33 },
  { note: "E5", freq: 659.25 },
] as const

const BLACK_KEYS = [
  { afterWhite: 0, note: "C#4", freq: 277.18 },
  { afterWhite: 1, note: "D#4", freq: 311.13 },
  { afterWhite: 3, note: "F#4", freq: 369.99 },
  { afterWhite: 4, note: "G#4", freq: 415.3 },
  { afterWhite: 5, note: "A#4", freq: 466.16 },
  { afterWhite: 7, note: "C#5", freq: 554.37 },
  { afterWhite: 8, note: "D#5", freq: 622.25 },
] as const

const PIANO_ARPEGGIO_WHITE_INDICES = [0, 2, 4, 6, 8, 9]

interface HeroStudio3DProps {
  locale: string
  isActiveSection?: boolean
  className?: string
}

// ─── Procedural Studio Textures ──────────────────────────────────────────────

function createContactShadowTexture(THREE: typeof import("three")) {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext("2d")!
  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 236)
  grad.addColorStop(0, "rgba(0, 0, 0, 0.72)")
  grad.addColorStop(0.55, "rgba(0, 0, 0, 0.32)")
  grad.addColorStop(1, "rgba(0, 0, 0, 0)")
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 512)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createCodeEditorTexture(THREE: typeof import("three"), buildOk = false) {
  const canvas = document.createElement("canvas")
  canvas.width = 1024
  canvas.height = 640
  const ctx = canvas.getContext("2d")!

  ctx.fillStyle = "#0e1017"
  ctx.fillRect(0, 0, 1024, 640)

  ctx.fillStyle = "#141722"
  ctx.fillRect(0, 0, 1024, 44)
  ctx.fillStyle = "rgba(255,255,255,0.08)"
  ctx.fillRect(0, 44, 1024, 2)

  const dots = ["#ef6b73", "#e5c07b", "#6cc686"]
  dots.forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(26 + i * 20, 22, 5.5, 0, Math.PI * 2)
    ctx.fill()
  })

  ctx.fillStyle = "#1c2030"
  ctx.beginPath()
  ctx.roundRect(108, 8, 220, 36, [8, 8, 0, 0])
  ctx.fill()
  ctx.fillStyle = "#93c5fd"
  ctx.font = "600 16px monospace"
  ctx.fillText("portfolio.service.ts", 130, 31)

  ctx.fillStyle = "#11131c"
  ctx.fillRect(0, 46, 200, 594)
  ctx.fillStyle = "rgba(255,255,255,0.06)"
  ctx.fillRect(200, 46, 2, 594)

  const files = [
    "src/",
    "  app/",
    "  components/",
    "  api/audit.ts",
    "  api/iot.ts",
    "  lib/prisma.ts",
    "  next.config.ts",
  ]
  ctx.font = "500 15px monospace"
  files.forEach((f, idx) => {
    if (idx === 3) {
      ctx.fillStyle = "rgba(103, 150, 245, 0.18)"
      ctx.fillRect(10, 74 + idx * 34 - 20, 180, 28)
      ctx.fillStyle = "#93c5fd"
    } else {
      ctx.fillStyle = "rgba(242, 241, 237, 0.45)"
    }
    ctx.fillText(f, 20, 74 + idx * 34)
  })

  const lines: Array<Array<{ text: string; color: string }>> = [
    [
      { text: "import", color: "#c084fc" },
      { text: " { Injectable } ", color: "#f2f1ed" },
      { text: "from", color: "#c084fc" },
      { text: " '@nestjs/common'", color: "#7dd3fc" },
    ],
    [
      { text: "import", color: "#c084fc" },
      { text: " { verifyControls } ", color: "#f2f1ed" },
      { text: "from", color: "#c084fc" },
      { text: " './it-audit'", color: "#7dd3fc" },
    ],
    [],
    [{ text: "@Injectable()", color: "#6796f5" }],
    [
      { text: "export class ", color: "#c084fc" },
      { text: "SystemCore", color: "#fde68a" },
      { text: " {", color: "#f2f1ed" },
    ],
    [
      { text: "  async ", color: "#c084fc" },
      { text: "deployStack", color: "#93c5fd" },
      { text: "(env: 'prod') {", color: "#f2f1ed" },
    ],
    [
      { text: "    const ", color: "#c084fc" },
      { text: "audit", color: "#f2f1ed" },
      { text: " = await ", color: "#c084fc" },
      { text: "verifyControls", color: "#93c5fd" },
      { text: "(env)", color: "#f2f1ed" },
    ],
    [
      { text: "    const ", color: "#c084fc" },
      { text: "edge", color: "#f2f1ed" },
      { text: "  = await ", color: "#c084fc" },
      { text: "syncIoTNodes", color: "#93c5fd" },
      { text: "()", color: "#f2f1ed" },
    ],
    [
      { text: "    return ", color: "#c084fc" },
      { text: "{ status: ", color: "#f2f1ed" },
      { text: "'READY'", color: "#6ee7b7" },
      { text: ", audit, edge }", color: "#f2f1ed" },
    ],
    [{ text: "  }", color: "#f2f1ed" }],
    [{ text: "}", color: "#f2f1ed" }],
  ]

  ctx.font = "500 19px monospace"
  lines.forEach((tokens, row) => {
    const y = 96 + row * 34
    ctx.fillStyle = "rgba(242,241,237,0.22)"
    ctx.fillText(String(row + 1).padStart(2, " "), 222, y)

    let x = 266
    tokens.forEach((tk) => {
      ctx.fillStyle = tk.color
      ctx.fillText(tk.text, x, y)
      x += ctx.measureText(tk.text).width
    })
  })

  ctx.fillStyle = "#0b0d13"
  ctx.fillRect(202, 476, 822, 164)
  ctx.fillStyle = "rgba(255,255,255,0.08)"
  ctx.fillRect(202, 476, 822, 2)

  ctx.font = "500 16px monospace"
  ctx.fillStyle = "#9b9aa3"
  ctx.fillText("TERMINAL", 226, 508)
  ctx.fillStyle = "#6796f5"
  ctx.fillText("❯ next build && jest --coverage", 226, 544)
  ctx.fillStyle = buildOk ? "#6ee7b7" : "#93c5fd"
  ctx.fillText(
    buildOk
      ? "✓ Compiled in 1.4s · 42/42 tests passed · Audit green"
      : "✓ Ready on localhost:3000 · API & IoT bridge active",
    226,
    580,
  )

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function createSheetMusicTexture(THREE: typeof import("three")) {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 320
  const ctx = canvas.getContext("2d")!

  ctx.fillStyle = "#f4efe4"
  ctx.fillRect(0, 0, 512, 320)

  // Center book fold shadow
  const fold = ctx.createLinearGradient(240, 0, 272, 0)
  fold.addColorStop(0, "rgba(0,0,0,0)")
  fold.addColorStop(0.5, "rgba(20,16,12,0.22)")
  fold.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = fold
  ctx.fillRect(240, 0, 32, 320)

  // Draw two pages of crisp musical staves & notes
  const drawPage = (offsetX: number) => {
    for (let s = 0; s < 4; s++) {
      const sy = 52 + s * 64
      ctx.strokeStyle = "rgba(30, 28, 34, 0.45)"
      ctx.lineWidth = 1.4
      for (let line = 0; line < 5; line++) {
        ctx.beginPath()
        ctx.moveTo(offsetX + 20, sy + line * 7)
        ctx.lineTo(offsetX + 224, sy + line * 7)
        ctx.stroke()
      }
      // Subtle notes
      ctx.fillStyle = "#1c1a24"
      for (let n = 0; n < 7; n++) {
        const nx = offsetX + 38 + n * 26
        const ny = sy + ((n * 3 + s * 2) % 5) * 7
        ctx.beginPath()
        ctx.ellipse(nx, ny, 4.5, 3.2, -0.35, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillRect(nx + 3.5, ny - 20, 1.4, 20)
      }
    }
  }
  drawPage(8)
  drawPage(264)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function createWoodGrainTexture(
  THREE: typeof import("three"),
  variant: "violin" | "spruce" | "bamboo" = "violin",
) {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext("2d")!

  const grad = ctx.createLinearGradient(0, 0, 512, 512)
  if (variant === "spruce") {
    grad.addColorStop(0, "#d7a568")
    grad.addColorStop(0.5, "#e4b77d")
    grad.addColorStop(1, "#bd894d")
  } else if (variant === "bamboo") {
    grad.addColorStop(0, "#cfa25f")
    grad.addColorStop(0.5, "#e2bc7b")
    grad.addColorStop(1, "#b68846")
  } else {
    grad.addColorStop(0, "#7c3214")
    grad.addColorStop(0.45, "#a4471b")
    grad.addColorStop(0.75, "#873615")
    grad.addColorStop(1, "#5c200b")
  }
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 512)

  for (let x = 0; x < 512; x += 3) {
    const alpha = 0.05 + (Math.sin(x * 0.45) * 0.5 + 0.5) * 0.07
    ctx.fillStyle =
      variant === "violin"
        ? `rgba(38, 12, 4, ${alpha})`
        : `rgba(82, 50, 18, ${alpha * 0.9})`
    ctx.fillRect(x, 0, 1.5, 512)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

function createAuditCardTexture(
  THREE: typeof import("three"),
  title: string,
  rows: Array<{ label: string; status: string }>,
) {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 320
  const ctx = canvas.getContext("2d")!

  ctx.fillStyle = "rgba(18, 20, 29, 0.94)"
  ctx.beginPath()
  ctx.roundRect(12, 12, 488, 296, 24)
  ctx.fill()

  ctx.strokeStyle = "rgba(103, 150, 245, 0.55)"
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(12, 12, 488, 296, 24)
  ctx.stroke()

  ctx.fillStyle = "#93c5fd"
  ctx.font = "600 24px monospace"
  ctx.fillText(title, 40, 64)

  ctx.fillStyle = "rgba(255,255,255,0.12)"
  ctx.fillRect(40, 84, 432, 2)

  rows.forEach((r, idx) => {
    const y = 136 + idx * 58
    ctx.fillStyle = "rgba(242, 241, 237, 0.88)"
    ctx.font = "500 21px sans-serif"
    ctx.fillText(r.label, 40, y)

    ctx.fillStyle = "rgba(103, 150, 245, 0.18)"
    ctx.beginPath()
    ctx.roundRect(354, y - 26, 118, 36, 10)
    ctx.fill()

    ctx.fillStyle = "#6ee7b7"
    ctx.font = "600 18px monospace"
    ctx.fillText(r.status, 372, y - 2)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// ─── Precision Geometries ────────────────────────────────────────────────────

function createRoundedSlabGeo(
  THREE: typeof import("three"),
  width: number,
  depth: number,
  thickness: number,
  radius: number,
  bevel = 0.02,
) {
  const shape = new THREE.Shape()
  const hw = width / 2
  const hd = depth / 2
  const r = Math.min(radius, hw, hd)
  shape.moveTo(-hw + r, -hd)
  shape.lineTo(hw - r, -hd)
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r)
  shape.lineTo(hw, hd - r)
  shape.quadraticCurveTo(hw, hd, hw - r, hd)
  shape.lineTo(-hw + r, hd)
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r)
  shape.lineTo(-hw, -hd + r)
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd)

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  })
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, -thickness / 2, 0)
  geo.computeVertexNormals()
  return geo
}

// Classic Grand Piano S-curve rim silhouette (in XZ via rotateX(-PI/2))
function createGrandPianoRimShape(THREE: typeof import("three")) {
  const s = new THREE.Shape()
  // Front-left corner (bass side) -> long straight spine going back
  s.moveTo(-1.38, -0.36)
  s.lineTo(-1.38, 1.32)
  // Rounded curved tail at the back-left
  s.bezierCurveTo(-1.38, 1.98, -0.35, 2.02, 0.08, 1.46)
  // Iconic inward S-curve bentside along treble side
  s.bezierCurveTo(0.45, 0.96, 0.62, 0.52, 1.18, 0.24)
  s.bezierCurveTo(1.36, 0.14, 1.38, -0.02, 1.38, -0.36)
  s.lineTo(-1.38, -0.36)
  return s
}

function createGuitarBodyGeo(THREE: typeof import("three")) {
  const s = new THREE.Shape()
  s.moveTo(0, -1.48)
  // Right lower bout (broad warm curve)
  s.bezierCurveTo(0.95, -1.48, 1.18, -0.92, 1.04, -0.34)
  // Right waist
  s.bezierCurveTo(0.94, -0.06, 0.64, 0.06, 0.64, 0.28)
  // Right upper bout
  s.bezierCurveTo(0.64, 0.58, 0.94, 0.78, 0.84, 1.12)
  s.bezierCurveTo(0.74, 1.42, 0.36, 1.52, 0, 1.52)
  // Left upper bout (mirrored)
  s.bezierCurveTo(-0.36, 1.52, -0.74, 1.42, -0.84, 1.12)
  s.bezierCurveTo(-0.94, 0.78, -0.64, 0.58, -0.64, 0.28)
  // Left waist
  s.bezierCurveTo(-0.64, 0.06, -0.94, -0.06, -1.04, -0.34)
  // Left lower bout
  s.bezierCurveTo(-1.18, -0.92, -0.95, -1.48, 0, -1.48)

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.028,
    bevelSegments: 4,
    curveSegments: 24,
  })
  geo.translate(0, 0, -0.21)
  geo.computeVertexNormals()
  return geo
}

function createViolinBodyGeo(THREE: typeof import("three")) {
  const s = new THREE.Shape()
  s.moveTo(0, -1.35)
  s.bezierCurveTo(0.72, -1.35, 0.96, -0.96, 0.88, -0.5)
  s.bezierCurveTo(0.84, -0.32, 0.56, -0.26, 0.5, -0.02)
  s.bezierCurveTo(0.47, 0.16, 0.64, 0.34, 0.72, 0.44)
  s.bezierCurveTo(0.78, 0.78, 0.58, 1.18, 0, 1.18)
  s.bezierCurveTo(-0.58, 1.18, -0.78, 0.78, -0.72, 0.44)
  s.bezierCurveTo(-0.64, 0.34, -0.47, 0.16, -0.5, -0.02)
  s.bezierCurveTo(-0.56, -0.26, -0.84, -0.32, -0.88, -0.5)
  s.bezierCurveTo(-0.96, -0.96, -0.72, -1.35, 0, -1.35)

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.032,
    bevelSegments: 4,
    curveSegments: 24,
  })
  geo.translate(0, 0, -0.12)
  geo.computeVertexNormals()
  return geo
}

export function HeroStudio3D({
  locale,
  isActiveSection = true,
  className,
}: HeroStudio3DProps) {
  const isVi = locale === "vi"
  const prefersReducedMotion = useReducedMotion()
  const { mode, activeModel, modeModels, nextModel } = useHeroMode()

  const hostRef = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const [webglReady, setWebglReady] = useState(false)
  const [webglFailed, setWebglFailed] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [feedbackBadge, setFeedbackBadge] = useState<string | null>(null)

  const timersRef = useRef<number[]>([])
  const badgeTimerRef = useRef<number | null>(null)

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
  }, [])

  const showBadge = useCallback((text: string, ms = 2200) => {
    setFeedbackBadge(text)
    if (badgeTimerRef.current !== null) {
      window.clearTimeout(badgeTimerRef.current)
    }
    badgeTimerRef.current = window.setTimeout(() => {
      setFeedbackBadge(null)
      badgeTimerRef.current = null
    }, ms)
  }, [])

  const engineRef = useRef({
    mode: "tech" as HeroModeId,
    activeModel: "laptop" as HeroModelId,
    paused: false,
    isActiveSection: true,
    reducedMotion: Boolean(prefersReducedMotion),
    resetRequested: false,
    // Interactive pulses for all 7 models
    codeBuildPulse: 0,
    auditScanPulse: 0,
    pianoKeyPress: {} as Record<string, number>,
    guitarStrumPulse: 0,
    guitarStringVibe: [0, 0, 0, 0, 0, 0] as number[],
    fluteBreathPulse: 0,
    violinPluckPulse: 0,
    violinStringVibe: [0, 0, 0, 0] as number[],
    cameraShutterPulse: 0,
    triggerModelAction: null as ((model: HeroModelId) => void) | null,
  })

  useEffect(() => {
    engineRef.current.mode = mode
  }, [mode])

  useEffect(() => {
    engineRef.current.activeModel = activeModel
    setFeedbackBadge(null)
    clearTimers()
  }, [activeModel, clearTimers])

  useEffect(() => {
    engineRef.current.paused = paused
  }, [paused])

  useEffect(() => {
    engineRef.current.isActiveSection = isActiveSection
  }, [isActiveSection])

  useEffect(() => {
    engineRef.current.reducedMotion = Boolean(prefersReducedMotion)
  }, [prefersReducedMotion])

  const triggerModelAction = useCallback(
    (modelId: HeroModelId) => {
      clearTimers()
      if (modelId === "laptop") {
        engineRef.current.codeBuildPulse = 1
        playSoftPulseTone(523.25, 0.065)
        showBadge("Build ✓ 1.4s")
      } else if (modelId === "audit") {
        engineRef.current.auditScanPulse = 1
        playSoftPulseTone(659.25, 0.065)
        showBadge("ITGC · PASS")
      } else if (modelId === "piano") {
        PIANO_ARPEGGIO_WHITE_INDICES.forEach((whiteIdx, step) => {
          const key = WHITE_KEYS[whiteIdx]
          const tid = window.setTimeout(() => {
            playPianoFrequency(key.freq, 0.15, 1.45)
            engineRef.current.pianoKeyPress[key.note] = 1
            showBadge(`♪ ${key.note}`, 1600)
          }, step * 170)
          timersRef.current.push(tid)
        })
      } else if (modelId === "guitar") {
        engineRef.current.guitarStrumPulse = 1
        ;[0, 1, 2, 3, 4, 5].forEach((strIdx, step) => {
          const tid = window.setTimeout(() => {
            playGuitarString(strIdx, 0.11)
            engineRef.current.guitarStringVibe[strIdx] = 1
            showBadge(`♪ ${GUITAR_STRING_NOTES[strIdx]}`, 1500)
          }, step * 55)
          timersRef.current.push(tid)
        })
      } else if (modelId === "flute") {
        engineRef.current.fluteBreathPulse = 1
        FLUTE_PHRASE.forEach((item, step) => {
          const tid = window.setTimeout(() => {
            playFluteNote(item.freq, 0.1, 0.56)
            engineRef.current.fluteBreathPulse = 1
            showBadge(`♪ ${item.note}`, 1500)
          }, step * 210)
          timersRef.current.push(tid)
        })
      } else if (modelId === "violin") {
        engineRef.current.violinPluckPulse = 1
        ;[0, 1, 2, 3].forEach((strIdx, step) => {
          const tid = window.setTimeout(() => {
            playViolinString(strIdx, 0.12)
            engineRef.current.violinStringVibe[strIdx] = 1
            showBadge(`♪ ${["G3", "D4", "A4", "E5"][strIdx]}`, 1500)
          }, step * 125)
          timersRef.current.push(tid)
        })
      } else if (modelId === "camera") {
        engineRef.current.cameraShutterPulse = 1
        playCameraShutter(0.16)
        showBadge("1/250s · f/1.8 · ISO 200", 2000)
      }
    },
    [clearTimers, showBadge],
  )

  useEffect(() => {
    engineRef.current.triggerModelAction = triggerModelAction
    return () => {
      clearTimers()
      if (badgeTimerRef.current !== null) {
        window.clearTimeout(badgeTimerRef.current)
      }
    }
  }, [triggerModelAction, clearTimers])

  useEffect(() => {
    const container = hostRef.current
    if (!container) return

    let disposed = false
    let cleanup: (() => void) | undefined

    async function initThree() {
      try {
        const [THREE, { RoomEnvironment }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/environments/RoomEnvironment.js"),
        ])
        if (disposed || !container) return

        const isMobileViewport = () => window.innerWidth < 768
        const width = Math.max(container.clientWidth, 240)
        const height = Math.max(container.clientHeight, 180)

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        })
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio || 1, isMobileViewport() ? 1.35 : 1.5),
        )
        renderer.setSize(width, height, false)
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.15
        renderer.outputColorSpace = THREE.SRGBColorSpace
        renderer.domElement.style.width = "100%"
        renderer.domElement.style.height = "100%"
        renderer.domElement.style.display = "block"
        renderer.domElement.style.touchAction = "pan-y"

        container.innerHTML = ""
        container.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 45)

        const updateCamera = (w: number, h: number) => {
          const aspect = w / Math.max(h, 1)
          camera.aspect = aspect
          const dist =
            aspect < 0.95
              ? 6.5 / Math.max(aspect, 0.78)
              : aspect > 1.55
                ? 5.85
                : 6.25
          camera.position.set(0, 1.32, Math.min(Math.max(dist, 5.5), 8.2))
          camera.lookAt(0, -0.02, 0)
          camera.updateProjectionMatrix()
        }
        updateCamera(width, height)

        // Studio environment map
        const pmrem = new THREE.PMREMGenerator(renderer)
        const envScene = new RoomEnvironment()
        const envRT = pmrem.fromScene(envScene, 0.04)
        scene.environment = envRT.texture
        scene.environmentIntensity = 0.78
        envScene.dispose()

        // Dynamic studio lighting rig (lerps accent smoothly across Tech / Music / Photo)
        const keyLight = new THREE.DirectionalLight(0xf3f6ff, 1.92)
        keyLight.position.set(-4.2, 6.2, 5.4)
        scene.add(keyLight)

        const rimLight = new THREE.DirectionalLight(0x6796f5, 2.2)
        rimLight.position.set(5.2, 3.0, -4.4)
        scene.add(rimLight)

        const warmFill = new THREE.DirectionalLight(0xffe6cc, 0.72)
        warmFill.position.set(2.8, -1.6, 4.2)
        scene.add(warmFill)

        const pointerLight = new THREE.PointLight(0x93c5fd, 1.45, 11, 1.6)
        pointerLight.position.set(1.4, 2.0, 3.0)
        scene.add(pointerLight)

        const targetRimColor = new THREE.Color(MODE_ACCENT_HEX.tech.accent)
        const targetPointerColor = new THREE.Color(MODE_ACCENT_HEX.tech.light)

        // Disposable resource registries
        const geometries: Array<import("three").BufferGeometry> = []
        const materials: Array<import("three").Material> = []
        const textures: Array<import("three").Texture> = []
        const trackGeo = <T extends import("three").BufferGeometry>(g: T): T => {
          geometries.push(g)
          return g
        }
        const trackMat = <T extends import("three").Material>(m: T): T => {
          materials.push(m)
          return m
        }
        const trackTex = <T extends import("three").Texture>(t: T): T => {
          textures.push(t)
          return t
        }

        const shadowTex = trackTex(createContactShadowTexture(THREE))
        const codeTexDefault = trackTex(createCodeEditorTexture(THREE, false))
        const codeTexBuild = trackTex(createCodeEditorTexture(THREE, true))
        const sheetMusicTex = trackTex(createSheetMusicTexture(THREE))
        const violinWoodTex = trackTex(createWoodGrainTexture(THREE, "violin"))
        const spruceWoodTex = trackTex(createWoodGrainTexture(THREE, "spruce"))
        const bambooWoodTex = trackTex(createWoodGrainTexture(THREE, "bamboo"))
        const auditCardTex1 = trackTex(
          createAuditCardTexture(THREE, "ITGC · ACCESS", [
            { label: "Role-Based Access", status: "PASS ✓" },
            { label: "MFA Enforcement", status: "PASS ✓" },
            { label: "Privilege Review", status: "PASS ✓" },
          ]),
        )
        const auditCardTex2 = trackTex(
          createAuditCardTexture(THREE, "ERP · INTEGRITY", [
            { label: "Change Management", status: "PASS ✓" },
            { label: "Audit Trail Logs", status: "PASS ✓" },
            { label: "Data Backup SLA", status: "PASS ✓" },
          ]),
        )

        const rig = new THREE.Group()
        scene.add(rig)

        const shadowPlane = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(4.4, 4.4)),
          trackMat(
            new THREE.MeshBasicMaterial({
              map: shadowTex,
              transparent: true,
              opacity: 0.82,
              depthWrite: false,
            }),
          ),
        )
        shadowPlane.rotation.x = -Math.PI / 2
        shadowPlane.position.y = -1.38
        rig.add(shadowPlane)

        const pickMeshesByModel: Record<HeroModelId, Array<import("three").Mesh>> = {
          laptop: [],
          audit: [],
          piano: [],
          guitar: [],
          flute: [],
          violin: [],
          camera: [],
        }

        const restRotation: Record<HeroModelId, { x: number; y: number }> = {
          laptop: { x: 0.2, y: -0.32 },
          audit: { x: 0.18, y: -0.2 },
          piano: { x: 0.34, y: -0.44 },
          guitar: { x: 0.12, y: -0.26 },
          flute: { x: 0.2, y: -0.22 },
          violin: { x: 0.12, y: -0.24 },
          camera: { x: 0.14, y: -0.36 },
        }

        // =====================================================================
        // MODEL 1: CODING LAPTOP (Tech)
        // =====================================================================
        const laptopGroup = new THREE.Group()
        let codeScreenMat: import("three").MeshBasicMaterial
        let codeScreenGlow: import("three").PointLight
        {
          const chassisMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x1b1e28,
              metalness: 0.88,
              roughness: 0.26,
            }),
          )
          const darkKeyMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x101218,
              metalness: 0.3,
              roughness: 0.65,
            }),
          )
          const accentKeyMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x3b5998,
              emissive: 0x6796f5,
              emissiveIntensity: 0.42,
              roughness: 0.35,
            }),
          )

          const base = new THREE.Mesh(
            trackGeo(createRoundedSlabGeo(THREE, 2.72, 1.88, 0.08, 0.12, 0.018)),
            chassisMat,
          )
          base.position.set(0, -0.58, 0.22)
          base.userData.action = "laptop"
          pickMeshesByModel.laptop.push(base)
          laptopGroup.add(base)

          const well = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(2.36, 0.015, 0.86)),
            darkKeyMat,
          )
          well.position.set(0, -0.525, 0.06)
          laptopGroup.add(well)

          const keyGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.025, 0.12))
          const spaceGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.025, 0.12))
          for (let r = 0; r < 5; r++) {
            const cols = r === 4 ? 7 : 12
            for (let c = 0; c < cols; c++) {
              const isAccent = r === 4 && c === 3
              const keyMesh = new THREE.Mesh(
                isAccent ? spaceGeo : keyGeo,
                isAccent ? accentKeyMat : darkKeyMat,
              )
              const startX = -1.04
              const xPos = isAccent
                ? 0
                : r === 4
                  ? c < 3
                    ? startX + c * 0.18
                    : 0.52 + (c - 4) * 0.18
                  : startX + c * 0.188
              keyMesh.position.set(xPos, -0.508, -0.24 + r * 0.15)
              laptopGroup.add(keyMesh)
            }
          }

          const trackpad = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.86, 0.008, 0.5)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0x151720,
                metalness: 0.65,
                roughness: 0.18,
              }),
            ),
          )
          trackpad.position.set(0, -0.522, 0.78)
          laptopGroup.add(trackpad)

          const lidPivot = new THREE.Group()
          lidPivot.position.set(0, -0.54, -0.68)
          lidPivot.rotation.x = -0.24
          laptopGroup.add(lidPivot)

          const lidBack = new THREE.Mesh(
            trackGeo(createRoundedSlabGeo(THREE, 2.72, 1.76, 0.055, 0.11, 0.015)),
            chassisMat,
          )
          lidBack.rotation.x = Math.PI / 2
          lidBack.position.set(0, 0.9, 0)
          lidBack.userData.action = "laptop"
          pickMeshesByModel.laptop.push(lidBack)
          lidPivot.add(lidBack)

          codeScreenMat = trackMat(
            new THREE.MeshBasicMaterial({ map: codeTexDefault }),
          )
          const screen = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(2.54, 1.58)),
            codeScreenMat,
          )
          screen.position.set(0, 0.9, 0.046)
          screen.userData.action = "laptop"
          pickMeshesByModel.laptop.push(screen)
          lidPivot.add(screen)

          codeScreenGlow = new THREE.PointLight(0x6796f5, 0.9, 3.6)
          codeScreenGlow.position.set(0, 0.35, 0.45)
          laptopGroup.add(codeScreenGlow)

          rig.add(laptopGroup)
        }

        // =====================================================================
        // MODEL 2: IT AUDIT & CONTROLS GYROSCOPE (Tech)
        // =====================================================================
        const auditGroup = new THREE.Group()
        let auditOuterRing: import("three").Mesh
        let auditInnerRing: import("three").Mesh
        let auditCoreMesh: import("three").Mesh
        let auditScanRing: import("three").Mesh
        {
          const titaniumMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x1e2230,
              metalness: 0.9,
              roughness: 0.22,
            }),
          )
          const accentRingMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x6796f5,
              emissive: 0x6796f5,
              emissiveIntensity: 1.05,
              metalness: 0.6,
              roughness: 0.18,
            }),
          )
          const coreGlassMat = trackMat(
            new THREE.MeshPhysicalMaterial({
              color: 0x1c2842,
              metalness: 0.2,
              roughness: 0.1,
              transmission: 0.55,
              ior: 1.5,
              thickness: 0.6,
              clearcoat: 1,
            }),
          )

          auditCoreMesh = new THREE.Mesh(
            trackGeo(new THREE.OctahedronGeometry(0.66, 0)),
            coreGlassMat,
          )
          auditCoreMesh.userData.action = "audit"
          pickMeshesByModel.audit.push(auditCoreMesh)
          auditGroup.add(auditCoreMesh)

          const innerCore = new THREE.Mesh(
            trackGeo(new THREE.OctahedronGeometry(0.32, 0)),
            accentRingMat,
          )
          auditCoreMesh.add(innerCore)

          auditOuterRing = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(1.16, 0.055, 16, 64)),
            titaniumMat,
          )
          auditOuterRing.userData.action = "audit"
          pickMeshesByModel.audit.push(auditOuterRing)
          auditGroup.add(auditOuterRing)

          auditInnerRing = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(0.92, 0.026, 12, 56)),
            accentRingMat,
          )
          auditInnerRing.rotation.x = Math.PI / 3
          auditGroup.add(auditInnerRing)

          auditScanRing = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(1.38, 0.012, 8, 64)),
            trackMat(
              new THREE.MeshBasicMaterial({
                color: 0x93c5fd,
                transparent: true,
                opacity: 0.45,
              }),
            ),
          )
          auditScanRing.rotation.x = Math.PI / 2
          auditGroup.add(auditScanRing)

          const cardGeo = trackGeo(new THREE.PlaneGeometry(1.18, 0.74))
          const card1 = new THREE.Mesh(
            cardGeo,
            trackMat(
              new THREE.MeshBasicMaterial({
                map: auditCardTex1,
                transparent: true,
                side: THREE.DoubleSide,
              }),
            ),
          )
          card1.position.set(-1.12, 0.44, 0.62)
          card1.rotation.y = 0.42
          card1.userData.action = "audit"
          pickMeshesByModel.audit.push(card1)
          auditGroup.add(card1)

          const card2 = new THREE.Mesh(
            cardGeo,
            trackMat(
              new THREE.MeshBasicMaterial({
                map: auditCardTex2,
                transparent: true,
                side: THREE.DoubleSide,
              }),
            ),
          )
          card2.position.set(1.12, -0.34, 0.54)
          card2.rotation.y = -0.38
          card2.userData.action = "audit"
          pickMeshesByModel.audit.push(card2)
          auditGroup.add(card2)

          auditGroup.visible = false
          rig.add(auditGroup)
        }

        // =====================================================================
        // MODEL 3: SCULPTED GRAND PIANO (Music — Upgraded with Curved S-Rim,
        //          Open Gloss Lid, Gold Harp Strings, Sheet Music & Playable Keys!)
        // =====================================================================
        const pianoGroup = new THREE.Group()
        const pianoKeyPivots: Record<string, import("three").Group> = {}
        const pianoKeyMats: Record<string, import("three").MeshPhysicalMaterial> = {}
        {
          const holder = new THREE.Group()
          holder.position.set(0, -0.18, 0.16)
          holder.scale.setScalar(0.86)
          pianoGroup.add(holder)

          const ebonyGlossMat = trackMat(
            new THREE.MeshPhysicalMaterial({
              color: 0x0e0f15,
              metalness: 0.18,
              roughness: 0.06,
              clearcoat: 1,
              clearcoatRoughness: 0.04,
            }),
          )
          const brassGoldMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xd4ae68,
              metalness: 0.92,
              roughness: 0.22,
            }),
          )
          const soundboardMat = trackMat(
            new THREE.MeshStandardMaterial({
              map: spruceWoodTex,
              roughness: 0.36,
              metalness: 0.1,
            }),
          )

          // Iconic Grand Piano S-curve rim body
          const rimShape = createGrandPianoRimShape(THREE)
          const rimGeo = trackGeo(
            new THREE.ExtrudeGeometry(rimShape, {
              depth: 0.42,
              bevelEnabled: true,
              bevelThickness: 0.028,
              bevelSize: 0.022,
              bevelSegments: 3,
              curveSegments: 24,
            }),
          )
          rimGeo.rotateX(-Math.PI / 2)
          const rimMesh = new THREE.Mesh(rimGeo, ebonyGlossMat)
          rimMesh.position.set(0, -0.18, 0)
          rimMesh.userData.action = "piano-body"
          pickMeshesByModel.piano.push(rimMesh)
          holder.add(rimMesh)

          // Inner warm spruce soundboard + gold cast-iron harp plate
          const boardGeo = trackGeo(new THREE.ShapeGeometry(rimShape, 20))
          boardGeo.rotateX(-Math.PI / 2)
          const board = new THREE.Mesh(boardGeo, soundboardMat)
          board.scale.set(0.92, 1, 0.92)
          board.position.set(0, 0.25, -0.02)
          holder.add(board)

          const harpPlate = new THREE.Mesh(boardGeo, brassGoldMat)
          harpPlate.scale.set(0.76, 1, 0.78)
          harpPlate.position.set(-0.08, 0.265, -0.06)
          holder.add(harpPlate)

          // Gleaming diagonal piano strings inside harp
          const stringMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xe9cf97,
              metalness: 0.94,
              roughness: 0.18,
            }),
          )
          const harpStrGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 1.35, 6))
          harpStrGeo.rotateX(Math.PI / 2)
          for (let i = 0; i < 11; i++) {
            const s = new THREE.Mesh(harpStrGeo, stringMat)
            const x = -0.96 + i * 0.17
            const lenScale = Math.max(0.45, 1.0 - i * 0.055)
            s.scale.set(1, 1, lenScale)
            s.position.set(x, 0.285, -0.18 - lenScale * 0.52)
            s.rotation.y = 0.09
            holder.add(s)
          }

          // Open glossy Grand Piano Lid propped UPWARD along the bass (left) hinge!
          const lidPivot = new THREE.Group()
          lidPivot.position.set(-1.36, 0.28, 0)
          lidPivot.rotation.z = 0.44 // positive Z lifts the right (+X) rim upward!
          holder.add(lidPivot)

          const lidGeo = trackGeo(
            new THREE.ExtrudeGeometry(rimShape, {
              depth: 0.045,
              bevelEnabled: true,
              bevelThickness: 0.015,
              bevelSize: 0.015,
              bevelSegments: 2,
              curveSegments: 24,
            }),
          )
          lidGeo.rotateX(-Math.PI / 2)
          const lidMesh = new THREE.Mesh(lidGeo, ebonyGlossMat)
          lidMesh.position.set(1.36, 0, 0)
          lidMesh.userData.action = "piano-body"
          pickMeshesByModel.piano.push(lidMesh)
          lidPivot.add(lidMesh)

          // Brass lid prop stick resting cleanly between right rim and raised lid underside
          const propStick = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.96, 10)),
            brassGoldMat,
          )
          propStick.position.set(0.76, 0.68, -0.08)
          propStick.rotation.z = -0.14
          holder.add(propStick)

          // Protruding front keybed extending toward the viewer
          const keybed = new THREE.Mesh(
            trackGeo(createRoundedSlabGeo(THREE, 2.84, 0.96, 0.2, 0.06, 0.016)),
            ebonyGlossMat,
          )
          keybed.position.set(0, -0.12, 0.72)
          keybed.userData.action = "piano-body"
          pickMeshesByModel.piano.push(keybed)
          holder.add(keybed)

          // Subtle brass nameplate strip on fallboard
          const brassTrim = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(2.58, 0.02, 0.02)),
            brassGoldMat,
          )
          brassTrim.position.set(0, 0.21, 0.36)
          holder.add(brassTrim)

          // Music stand with real sheet music score
          const musicStand = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(1.18, 0.56, 0.025)),
            ebonyGlossMat,
          )
          musicStand.position.set(0, 0.5, 0.22)
          musicStand.rotation.x = -0.25
          holder.add(musicStand)

          const sheet = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(1.04, 0.48)),
            trackMat(new THREE.MeshBasicMaterial({ map: sheetMusicTex })),
          )
          sheet.position.set(0, 0.5, 0.238)
          sheet.rotation.x = -0.25
          holder.add(sheet)

          // 3 Tapered Grand Piano legs + brass casters + pedal lyre
          const legGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.042, 0.78, 12))
          const casterGeo = trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.08, 12))
          ;[
            [-1.12, -0.56, 0.88],
            [1.12, -0.56, 0.88],
            [-0.65, -0.56, -1.42],
          ].forEach(([lx, ly, lz]) => {
            const leg = new THREE.Mesh(legGeo, ebonyGlossMat)
            leg.position.set(lx, ly, lz)
            holder.add(leg)
            const caster = new THREE.Mesh(casterGeo, brassGoldMat)
            caster.position.set(lx, ly - 0.39, lz)
            holder.add(caster)
          })

          // Brass pedal lyre at bottom center
          const lyreBar = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.36, 0.06, 0.08)),
            ebonyGlossMat,
          )
          lyreBar.position.set(0, -0.82, 0.26)
          holder.add(lyreBar)
          ;[-0.09, 0, 0.09].forEach((px) => {
            const pedal = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(0.036, 0.018, 0.14)),
              brassGoldMat,
            )
            pedal.position.set(px, -0.83, 0.35)
            holder.add(pedal)
          })

          // 10 Playable 3D White Keys + 7 Black Keys
          const whiteW = 0.242
          const whiteGap = 0.013
          const whiteStep = whiteW + whiteGap
          const startX = -((WHITE_KEYS.length - 1) * whiteStep) / 2
          const whiteGeo = trackGeo(
            createRoundedSlabGeo(THREE, whiteW, 0.84, 0.085, 0.018, 0.008),
          )
          WHITE_KEYS.forEach((wk, i) => {
            const pivot = new THREE.Group()
            pivot.position.set(startX + i * whiteStep, 0.02, 0.36)
            const mat = trackMat(
              new THREE.MeshPhysicalMaterial({
                color: 0xf6f4ee,
                metalness: 0.02,
                roughness: 0.16,
                clearcoat: 0.7,
                emissive: 0xa78bfa,
                emissiveIntensity: 0,
              }),
            )
            const mesh = new THREE.Mesh(whiteGeo, mat)
            mesh.position.set(0, 0, 0.42)
            mesh.userData = { action: "piano-key", note: wk.note, freq: wk.freq }
            pickMeshesByModel.piano.push(mesh)
            pivot.add(mesh)
            holder.add(pivot)
            pianoKeyPivots[wk.note] = pivot
            pianoKeyMats[wk.note] = mat
          })

          const blackGeo = trackGeo(
            createRoundedSlabGeo(THREE, 0.145, 0.52, 0.09, 0.015, 0.008),
          )
          BLACK_KEYS.forEach((bk) => {
            const pivot = new THREE.Group()
            const bx = startX + (bk.afterWhite + 0.5) * whiteStep
            pivot.position.set(bx, 0.09, 0.36)
            const mat = trackMat(
              new THREE.MeshPhysicalMaterial({
                color: 0x15161e,
                metalness: 0.14,
                roughness: 0.18,
                clearcoat: 0.85,
                emissive: 0xa78bfa,
                emissiveIntensity: 0,
              }),
            )
            const mesh = new THREE.Mesh(blackGeo, mat)
            mesh.position.set(0, 0, 0.26)
            mesh.userData = { action: "piano-key", note: bk.note, freq: bk.freq }
            pickMeshesByModel.piano.push(mesh)
            pivot.add(mesh)
            holder.add(pivot)
            pianoKeyPivots[bk.note] = pivot
            pianoKeyMats[bk.note] = mat
          })

          pianoGroup.visible = false
          rig.add(pianoGroup)
        }

        // =====================================================================
        // MODEL 4: ACOUSTIC GUITAR (Music — Warm Spruce Body, 6 Vibrating Strings)
        // =====================================================================
        const guitarGroup = new THREE.Group()
        const guitarStrings: Array<import("three").Mesh> = []
        const guitarHolder = new THREE.Group()
        {
          guitarHolder.position.set(0.08, -0.2, 0)
          guitarHolder.rotation.set(-0.1, 0.12, -0.32)
          guitarHolder.scale.setScalar(0.62)
          guitarGroup.add(guitarHolder)

          const spruceTopMat = trackMat(
            new THREE.MeshPhysicalMaterial({
              map: spruceWoodTex,
              roughness: 0.24,
              metalness: 0.04,
              clearcoat: 0.85,
              clearcoatRoughness: 0.12,
            }),
          )
          const mahoganyMat = trackMat(
            new THREE.MeshPhysicalMaterial({
              map: violinWoodTex,
              roughness: 0.26,
              clearcoat: 0.75,
            }),
          )
          const ebonyMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x151418,
              roughness: 0.35,
              metalness: 0.12,
            }),
          )
          const fretMetalMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xd8dce8,
              metalness: 0.94,
              roughness: 0.2,
            }),
          )
          const brassMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xd4ae68,
              metalness: 0.92,
              roughness: 0.22,
            }),
          )

          // Dreadnought acoustic body
          const bodyMesh = new THREE.Mesh(
            trackGeo(createGuitarBodyGeo(THREE)),
            spruceTopMat,
          )
          bodyMesh.position.set(0, -0.32, 0)
          bodyMesh.userData.action = "guitar"
          pickMeshesByModel.guitar.push(bodyMesh)
          guitarHolder.add(bodyMesh)

          // Dark recessed soundhole + pearl/gold rosette ring
          const hole = new THREE.Mesh(
            trackGeo(new THREE.CircleGeometry(0.36, 32)),
            trackMat(new THREE.MeshBasicMaterial({ color: 0x0b0807 })),
          )
          hole.position.set(0, 0.1, 0.252)
          guitarHolder.add(hole)

          const rosette = new THREE.Mesh(
            trackGeo(new THREE.RingGeometry(0.38, 0.44, 36)),
            brassMat,
          )
          rosette.position.set(0, 0.1, 0.254)
          guitarHolder.add(rosette)

          // Rosewood bridge & cream saddle
          const bridge = new THREE.Mesh(
            trackGeo(createRoundedSlabGeo(THREE, 0.62, 0.16, 0.055, 0.03, 0.008)),
            ebonyMat,
          )
          bridge.rotation.x = Math.PI / 2
          bridge.position.set(0, -0.82, 0.27)
          guitarHolder.add(bridge)

          const saddle = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.46, 0.025, 0.05)),
            trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.3 })),
          )
          saddle.position.set(0, -0.82, 0.305)
          guitarHolder.add(saddle)

          // Neck & Ebony Fretboard
          const neck = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.26, 2.05, 0.12)),
            mahoganyMat,
          )
          neck.position.set(0, 1.98, 0.12)
          neck.userData.action = "guitar"
          pickMeshesByModel.guitar.push(neck)
          guitarHolder.add(neck)

          const fretboard = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.28, 2.38, 0.045)),
            ebonyMat,
          )
          fretboard.position.set(0, 1.72, 0.23)
          fretboard.userData.action = "guitar"
          pickMeshesByModel.guitar.push(fretboard)
          guitarHolder.add(fretboard)

          // Metallic fret bars
          const fretGeo = trackGeo(new THREE.BoxGeometry(0.285, 0.014, 0.018))
          for (let f = 0; f < 14; f++) {
            const fret = new THREE.Mesh(fretGeo, fretMetalMat)
            fret.position.set(0, 0.68 + f * 0.16, 0.258)
            guitarHolder.add(fret)
          }

          // Headstock + 6 metallic tuning pegs
          const headstock = new THREE.Mesh(
            trackGeo(createRoundedSlabGeo(THREE, 0.42, 0.68, 0.075, 0.05, 0.012)),
            mahoganyMat,
          )
          headstock.rotation.x = Math.PI / 2 - 0.14
          headstock.position.set(0, 3.24, 0.12)
          guitarHolder.add(headstock)

          const pegGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 10))
          pegGeo.rotateZ(Math.PI / 2)
          for (let p = 0; p < 3; p++) {
            const py = 3.04 + p * 0.19
            ;[-0.26, 0.26].forEach((px) => {
              const peg = new THREE.Mesh(pegGeo, fretMetalMat)
              peg.position.set(px, py, 0.12)
              guitarHolder.add(peg)
            })
          }

          // 6 Taut Guitar Strings (E A D G B E)
          const gStrGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 3.74, 8))
          const gStrMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xe6d6b8,
              metalness: 0.92,
              roughness: 0.2,
              emissive: 0xa78bfa,
              emissiveIntensity: 0.12,
            }),
          )
          for (let i = 0; i < 6; i++) {
            const sx = -0.1 + i * 0.04
            const str = new THREE.Mesh(gStrGeo, gStrMat)
            str.position.set(sx, 1.06, 0.292)
            str.userData = { action: "guitar-string", index: i }
            pickMeshesByModel.guitar.push(str)
            guitarStrings.push(str)
            guitarHolder.add(str)
          }

          guitarGroup.visible = false
          rig.add(guitarGroup)
        }

        // =====================================================================
        // MODEL 5: BAMBOO / TRANSVERSE FLUTE ("Sáo" — Music)
        // =====================================================================
        const fluteGroup = new THREE.Group()
        const fluteWaveRings: Array<{
          mesh: import("three").Mesh
          mat: import("three").MeshBasicMaterial
          phase: number
        }> = []
        const fluteHolder = new THREE.Group()
        {
          fluteHolder.rotation.set(0.12, 0.08, 0.36)
          fluteGroup.add(fluteHolder)

          const bambooMat = trackMat(
            new THREE.MeshPhysicalMaterial({
              map: bambooWoodTex,
              roughness: 0.24,
              metalness: 0.04,
              clearcoat: 0.82,
              clearcoatRoughness: 0.12,
            }),
          )
          const darkBindingMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x1e1828,
              roughness: 0.45,
              metalness: 0.2,
            }),
          )
          const goldRingMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xd4ae68,
              metalness: 0.92,
              roughness: 0.2,
            }),
          )
          const holeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0b080a }))

          // Main cylindrical bamboo flute body (horizontal along X before tilt)
          const tubeGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.108, 3.6, 28))
          tubeGeo.rotateZ(Math.PI / 2)
          const tube = new THREE.Mesh(tubeGeo, bambooMat)
          tube.userData.action = "flute"
          pickMeshesByModel.flute.push(tube)
          fluteHolder.add(tube)

          // Hollow bore end caps (dark inside)
          const boreGeo = trackGeo(new THREE.CircleGeometry(0.085, 20))
          const boreRight = new THREE.Mesh(boreGeo, holeMat)
          boreRight.rotation.y = Math.PI / 2
          boreRight.position.set(1.802, 0, 0)
          fluteHolder.add(boreRight)

          // End rings + decorative binding nodes along the bamboo shaft
          const nodeGeo = trackGeo(new THREE.TorusGeometry(0.116, 0.014, 10, 28))
          nodeGeo.rotateY(Math.PI / 2)
          ;[-1.62, -0.58, 0.96, 1.62].forEach((nx, idx) => {
            const ring = new THREE.Mesh(
              nodeGeo,
              idx === 0 || idx === 3 ? goldRingMat : darkBindingMat,
            )
            ring.position.set(nx, 0, 0)
            fluteHolder.add(ring)
          })

          // Embouchure blowing hole (left) + 6 crisp finger tone holes
          const holeGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 16))
          const embouchure = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.05, 16)),
            holeMat,
          )
          embouchure.position.set(-1.14, 0.102, 0)
          fluteHolder.add(embouchure)

          ;[-0.24, -0.02, 0.2, 0.44, 0.66, 0.88].forEach((hx) => {
            const h = new THREE.Mesh(holeGeo, holeMat)
            h.position.set(hx, 0.1, 0)
            fluteHolder.add(h)
          })

          // Delicate purple silk tassel & bead hanging near the end
          const tasselAnchor = new THREE.Group()
          tasselAnchor.position.set(1.52, -0.1, 0)
          tasselAnchor.rotation.z = -0.36 // hangs vertically downward despite tilted flute!
          fluteHolder.add(tasselAnchor)

          const silkMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xa78bfa,
              emissive: 0x7c3aed,
              emissiveIntensity: 0.25,
              roughness: 0.55,
            }),
          )
          const cord = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 8)),
            silkMat,
          )
          cord.position.set(0, -0.14, 0)
          tasselAnchor.add(cord)

          const bead = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.045, 14, 14)),
            goldRingMat,
          )
          bead.position.set(0, -0.3, 0)
          tasselAnchor.add(bead)

          const tassel = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(0.065, 0.36, 14)),
            silkMat,
          )
          tassel.position.set(0, -0.5, 0)
          tasselAnchor.add(tassel)

          // 3 Expanding translucent acoustic soundwave rings around flute
          const waveGeo = trackGeo(new THREE.TorusGeometry(0.22, 0.009, 8, 36))
          for (let w = 0; w < 3; w++) {
            const mat = trackMat(
              new THREE.MeshBasicMaterial({
                color: 0xc4b5fd,
                transparent: true,
                opacity: 0,
              }),
            )
            const mesh = new THREE.Mesh(waveGeo, mat)
            mesh.rotation.y = Math.PI / 2
            mesh.position.set(-1.14 + w * 0.55, 0.14, 0)
            fluteHolder.add(mesh)
            fluteWaveRings.push({ mesh, mat, phase: w * 0.33 })
          }

          fluteGroup.visible = false
          rig.add(fluteGroup)
        }

        // =====================================================================
        // MODEL 6: SCULPTED ACOUSTIC VIOLIN & BOW (Music)
        // =====================================================================
        const violinGroup = new THREE.Group()
        const violinStrings: Array<import("three").Mesh> = []
        let bowGroup: import("three").Group
        {
          const holder = new THREE.Group()
          holder.position.set(0.04, -0.3, 0)
          holder.rotation.set(-0.14, 0.12, -0.28)
          holder.scale.setScalar(0.76)
          violinGroup.add(holder)

          const varnishWoodMat = trackMat(
            new THREE.MeshPhysicalMaterial({
              map: violinWoodTex,
              roughness: 0.18,
              metalness: 0.06,
              clearcoat: 1,
              clearcoatRoughness: 0.08,
            }),
          )
          const ebonyMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x141418,
              metalness: 0.18,
              roughness: 0.34,
            }),
          )
          const mapleMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xd9b382,
              roughness: 0.42,
              metalness: 0.05,
            }),
          )
          const stringMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xe5e9f4,
              metalness: 0.95,
              roughness: 0.16,
              emissive: 0xa78bfa,
              emissiveIntensity: 0.16,
            }),
          )

          const bodyMesh = new THREE.Mesh(
            trackGeo(createViolinBodyGeo(THREE)),
            varnishWoodMat,
          )
          bodyMesh.position.set(0, -0.22, 0)
          bodyMesh.userData.action = "violin"
          pickMeshesByModel.violin.push(bodyMesh)
          holder.add(bodyMesh)

          const fHoleGeo = trackGeo(new THREE.CapsuleGeometry(0.028, 0.36, 4, 8))
          ;[-0.31, 0.31].forEach((fx) => {
            const fh = new THREE.Mesh(fHoleGeo, ebonyMat)
            fh.position.set(fx, -0.34, 0.155)
            fh.rotation.z = fx < 0 ? -0.18 : 0.18
            holder.add(fh)
          })

          const neck = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.17, 1.05, 0.12)),
            mapleMat,
          )
          neck.position.set(0, 1.44, 0.02)
          holder.add(neck)

          const pegbox = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.14, 0.42, 0.14)),
            varnishWoodMat,
          )
          pegbox.position.set(0, 2.08, -0.02)
          holder.add(pegbox)

          const scroll = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(0.095, 0.045, 12, 24)),
            varnishWoodMat,
          )
          scroll.rotation.y = Math.PI / 2
          scroll.position.set(0, 2.34, -0.04)
          holder.add(scroll)

          const pegGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.018, 0.24, 10))
          pegGeo.rotateZ(Math.PI / 2)
          ;[
            [-0.14, 1.98],
            [0.14, 2.04],
            [-0.14, 2.12],
            [0.14, 2.18],
          ].forEach(([px, py]) => {
            const peg = new THREE.Mesh(pegGeo, ebonyMat)
            peg.position.set(px, py, -0.02)
            holder.add(peg)
          })

          const fingerboard = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.19, 1.54, 0.045)),
            ebonyMat,
          )
          fingerboard.position.set(0, 1.06, 0.14)
          fingerboard.userData.action = "violin"
          pickMeshesByModel.violin.push(fingerboard)
          holder.add(fingerboard)

          const bridge = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.32, 0.032, 0.15)),
            mapleMat,
          )
          bridge.position.set(0, -0.36, 0.21)
          holder.add(bridge)

          const tailpiece = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.18, 0.62, 0.05)),
            ebonyMat,
          )
          tailpiece.position.set(0, -1.04, 0.19)
          holder.add(tailpiece)

          const chinrest = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.28, 0.26, 0.05, 20)),
            ebonyMat,
          )
          chinrest.rotation.x = Math.PI / 2
          chinrest.scale.set(1.25, 0.82, 1)
          chinrest.position.set(-0.42, -1.16, 0.2)
          holder.add(chinrest)

          const strGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 2.86, 8))
          ;[-0.066, -0.022, 0.022, 0.066].forEach((sx, i) => {
            const str = new THREE.Mesh(strGeo, stringMat)
            str.position.set(sx, 0.56, 0.255)
            str.userData = { action: "violin-string", index: i }
            pickMeshesByModel.violin.push(str)
            violinStrings.push(str)
            holder.add(str)
          })

          bowGroup = new THREE.Group()
          bowGroup.position.set(0.08, -0.1, 0.34)
          bowGroup.rotation.z = 0.24
          const stick = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.018, 0.024, 3.1, 10)),
            varnishWoodMat,
          )
          stick.rotation.z = Math.PI / 2
          bowGroup.add(stick)

          const hair = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(2.96, 0.014, 0.02)),
            trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.5 })),
          )
          hair.position.set(0, -0.05, 0)
          bowGroup.add(hair)

          const frog = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.24, 0.075, 0.045)),
            ebonyMat,
          )
          frog.position.set(-1.32, -0.03, 0)
          bowGroup.add(frog)
          holder.add(bowGroup)

          violinGroup.visible = false
          rig.add(violinGroup)
        }

        // =====================================================================
        // MODEL 7: PRECISION RANGEFINDER / MIRRORLESS CAMERA (Photo — Green!)
        // =====================================================================
        const cameraGroup = new THREE.Group()
        let shutterBtnMesh: import("three").Mesh
        let focusRingMesh: import("three").Mesh
        let cameraFlashLight: import("three").PointLight
        let cameraFlashMat: import("three").MeshStandardMaterial
        {
          const leatherMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x14161a,
              roughness: 0.82,
              metalness: 0.08,
            }),
          )
          const gunmetalMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x2c303a,
              metalness: 0.9,
              roughness: 0.24,
            }),
          )
          const darkMetalMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x181a22,
              metalness: 0.85,
              roughness: 0.3,
            }),
          )
          const emeraldCoatMat = trackMat(
            new THREE.MeshPhysicalMaterial({
              color: 0x0f2e26,
              emissive: 0x34d399,
              emissiveIntensity: 0.24,
              metalness: 0.15,
              roughness: 0.05,
              transmission: 0.45,
              ior: 1.52,
              clearcoat: 1,
              clearcoatRoughness: 0.03,
            }),
          )
          const emeraldAccentMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x34d399,
              emissive: 0x34d399,
              emissiveIntensity: 0.85,
              metalness: 0.5,
              roughness: 0.2,
            }),
          )

          // Main leatherette camera body
          const mainBody = new THREE.Mesh(
            trackGeo(createRoundedSlabGeo(THREE, 2.46, 0.92, 1.05, 0.14, 0.024)),
            leatherMat,
          )
          mainBody.position.set(0, -0.08, -0.1)
          mainBody.userData.action = "camera"
          pickMeshesByModel.camera.push(mainBody)
          cameraGroup.add(mainBody)

          // Brushed gunmetal top plate & bottom plate
          const topPlate = new THREE.Mesh(
            trackGeo(createRoundedSlabGeo(THREE, 2.48, 0.94, 0.26, 0.14, 0.02)),
            gunmetalMat,
          )
          topPlate.position.set(0, 0.58, -0.1)
          topPlate.userData.action = "camera"
          pickMeshesByModel.camera.push(topPlate)
          cameraGroup.add(topPlate)

          const bottomPlate = new THREE.Mesh(
            trackGeo(createRoundedSlabGeo(THREE, 2.48, 0.94, 0.12, 0.14, 0.016)),
            gunmetalMat,
          )
          bottomPlate.position.set(0, -0.68, -0.1)
          cameraGroup.add(bottomPlate)

          // Subtle ergonomic right handgrip
          const grip = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 1.06, 20)),
            leatherMat,
          )
          grip.position.set(-0.98, -0.08, 0.28)
          cameraGroup.add(grip)

          // Optical rangefinder viewfinder window (top-right front)
          const vfFrame = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.42, 0.24, 0.06)),
            darkMetalMat,
          )
          vfFrame.position.set(0.76, 0.55, 0.37)
          cameraGroup.add(vfFrame)

          const vfGlass = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(0.34, 0.17)),
            emeraldCoatMat,
          )
          vfGlass.position.set(0.76, 0.55, 0.405)
          cameraGroup.add(vfGlass)

          // Built-in flash window (next to viewfinder)
          cameraFlashMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xe6f9f1,
              emissive: 0x6ee7b7,
              emissiveIntensity: 0.2,
              roughness: 0.12,
            }),
          )
          const flashWin = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.26, 0.14, 0.04)),
            cameraFlashMat,
          )
          flashWin.position.set(0.32, 0.56, 0.37)
          cameraGroup.add(flashWin)

          cameraFlashLight = new THREE.PointLight(0xd1fae5, 0, 9)
          cameraFlashLight.position.set(0.32, 0.62, 1.15)
          cameraGroup.add(cameraFlashLight)

          // Top plate dials + hot-shoe + emerald-ringed Shutter Button
          const hotShoe = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.42, 0.07, 0.42)),
            darkMetalMat,
          )
          hotShoe.position.set(0.06, 0.74, -0.1)
          cameraGroup.add(hotShoe)

          const speedDial = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 24)),
            darkMetalMat,
          )
          speedDial.position.set(-0.52, 0.77, -0.06)
          cameraGroup.add(speedDial)

          const isoDial = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.11, 20)),
            gunmetalMat,
          )
          isoDial.position.set(-0.96, 0.76, -0.18)
          cameraGroup.add(isoDial)

          // Shutter button with emerald accent collar (depresses on click!)
          const shutterCollar = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(0.115, 0.018, 10, 24)),
            emeraldAccentMat,
          )
          shutterCollar.rotation.x = Math.PI / 2
          shutterCollar.position.set(-0.88, 0.73, 0.14)
          cameraGroup.add(shutterCollar)

          shutterBtnMesh = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.1, 20)),
            gunmetalMat,
          )
          shutterBtnMesh.position.set(-0.88, 0.78, 0.14)
          shutterBtnMesh.userData.action = "camera"
          pickMeshesByModel.camera.push(shutterBtnMesh)
          cameraGroup.add(shutterBtnMesh)

          // Multi-stage Prime Lens Barrel + Knurled Focus Ring + Emerald Coated Glass
          const lensGroup = new THREE.Group()
          lensGroup.position.set(0.08, -0.08, 0.36)
          cameraGroup.add(lensGroup)

          const mountRing = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.68, 0.72, 0.16, 36)),
            gunmetalMat,
          )
          mountRing.rotation.x = Math.PI / 2
          mountRing.position.z = 0.08
          lensGroup.add(mountRing)

          const barrelBase = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.62, 0.65, 0.44, 36)),
            darkMetalMat,
          )
          barrelBase.rotation.x = Math.PI / 2
          barrelBase.position.z = 0.36
          barrelBase.userData.action = "camera"
          pickMeshesByModel.camera.push(barrelBase)
          lensGroup.add(barrelBase)

          // Rotating Focus Ring with emerald index stripe
          focusRingMesh = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.645, 0.645, 0.22, 32)),
            gunmetalMat,
          )
          focusRingMesh.rotation.x = Math.PI / 2
          focusRingMesh.position.z = 0.48
          focusRingMesh.userData.action = "camera"
          pickMeshesByModel.camera.push(focusRingMesh)
          lensGroup.add(focusRingMesh)

          const lensAccentBand = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(0.625, 0.014, 10, 48)),
            emeraldAccentMat,
          )
          lensAccentBand.position.z = 0.64
          lensGroup.add(lensAccentBand)

          const frontHoodRim = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(0.58, 0.05, 14, 48)),
            darkMetalMat,
          )
          frontHoodRim.position.z = 0.74
          lensGroup.add(frontHoodRim)

          // Inner deep black optical baffle + convex emerald multicoated glass element
          const baffle = new THREE.Mesh(
            trackGeo(new THREE.CircleGeometry(0.54, 32)),
            trackMat(new THREE.MeshBasicMaterial({ color: 0x050809 })),
          )
          baffle.position.z = 0.62
          lensGroup.add(baffle)

          const frontGlass = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.54, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.34)),
            emeraldCoatMat,
          )
          frontGlass.rotation.x = Math.PI / 2
          frontGlass.position.z = 0.3
          frontGlass.userData.action = "camera"
          pickMeshesByModel.camera.push(frontGlass)
          lensGroup.add(frontGlass)

          cameraGroup.visible = false
          rig.add(cameraGroup)
        }

        const modelGroups: Record<HeroModelId, import("three").Group> = {
          laptop: laptopGroup,
          audit: auditGroup,
          piano: pianoGroup,
          guitar: guitarGroup,
          flute: fluteGroup,
          violin: violinGroup,
          camera: cameraGroup,
        }

        // ─── Orbit & Raycast Interaction State ───────────────────────────────
        const raycaster = new THREE.Raycaster()
        const pointerNdc = new THREE.Vector2(99, 99)

        let shownModel: HeroModelId = engineRef.current.activeModel
        Object.entries(modelGroups).forEach(([id, grp]) => {
          grp.visible = id === shownModel
        })

        let transitionScale = 1
        let targetRotX = restRotation[shownModel].x
        let targetRotY = restRotation[shownModel].y
        let currentRotX = targetRotX
        let currentRotY = targetRotY
        let velX = 0
        let velY = 0
        let dragging = false
        let lastPointer = { x: 0, y: 0 }
        let pointerMoved = 0
        let parallaxX = 0
        let parallaxY = 0

        const updatePointerNdc = (clientX: number, clientY: number) => {
          const rect = renderer.domElement.getBoundingClientRect()
          if (rect.width === 0 || rect.height === 0) return
          pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1
          pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1
          parallaxX = pointerNdc.x
          parallaxY = pointerNdc.y
        }

        const onPointerDown = (e: PointerEvent) => {
          dragging = true
          setIsDragging(true)
          lastPointer = { x: e.clientX, y: e.clientY }
          pointerMoved = 0
          velX = 0
          velY = 0
          renderer.domElement.setPointerCapture?.(e.pointerId)
          updatePointerNdc(e.clientX, e.clientY)
        }

        const onPointerMove = (e: PointerEvent) => {
          updatePointerNdc(e.clientX, e.clientY)
          if (!dragging) return
          const dx = e.clientX - lastPointer.x
          const dy = e.clientY - lastPointer.y
          pointerMoved += Math.hypot(dx, dy)
          lastPointer = { x: e.clientX, y: e.clientY }

          targetRotY += dx * 0.0085
          targetRotX = Math.max(-0.42, Math.min(0.88, targetRotX + dy * 0.0065))
          velY = dx * 0.003
          velX = dy * 0.0018
        }

        const onPointerUp = (e: PointerEvent) => {
          if (!dragging) return
          dragging = false
          setIsDragging(false)
          renderer.domElement.releasePointerCapture?.(e.pointerId)

          if (pointerMoved < 8) {
            updatePointerNdc(e.clientX, e.clientY)
            raycaster.setFromCamera(pointerNdc, camera)
            const hits = raycaster.intersectObjects(
              pickMeshesByModel[shownModel],
              false,
            )
            if (hits.length > 0) {
              const data = hits[0].object.userData
              if (data.action === "piano-key" && data.note && data.freq) {
                playPianoFrequency(data.freq, 0.17, 1.45)
                engineRef.current.pianoKeyPress[data.note] = 1
                showBadge(`♪ ${data.note}`, 1500)
              } else if (data.action === "piano-body") {
                engineRef.current.triggerModelAction?.("piano")
              } else if (data.action === "guitar-string") {
                const idx = Number(data.index ?? 0)
                playGuitarString(idx, 0.14)
                engineRef.current.guitarStringVibe[idx] = 1
                engineRef.current.guitarStrumPulse = 0.65
                showBadge(`♪ ${GUITAR_STRING_NOTES[idx]}`, 1500)
              } else if (data.action === "guitar") {
                engineRef.current.triggerModelAction?.("guitar")
              } else if (data.action === "flute") {
                engineRef.current.triggerModelAction?.("flute")
              } else if (data.action === "violin-string") {
                const idx = Number(data.index ?? 0)
                playViolinString(idx, 0.14)
                engineRef.current.violinStringVibe[idx] = 1
                engineRef.current.violinPluckPulse = 0.75
                showBadge(`♪ ${["G3", "D4", "A4", "E5"][idx]}`, 1500)
              } else if (data.action === "violin") {
                engineRef.current.triggerModelAction?.("violin")
              } else if (data.action === "audit") {
                engineRef.current.triggerModelAction?.("audit")
              } else if (data.action === "laptop") {
                engineRef.current.triggerModelAction?.("laptop")
              } else if (data.action === "camera") {
                engineRef.current.triggerModelAction?.("camera")
              }
            } else {
              // Tapping anywhere near the object still triggers its interaction gracefully on mobile
              engineRef.current.triggerModelAction?.(shownModel)
            }
          }
        }

        const onPointerLeave = () => {
          if (!dragging) {
            parallaxX = 0
            parallaxY = 0
          }
        }

        renderer.domElement.addEventListener("pointerdown", onPointerDown)
        window.addEventListener("pointermove", onPointerMove, { passive: true })
        window.addEventListener("pointerup", onPointerUp)
        renderer.domElement.addEventListener("pointerleave", onPointerLeave)

        const resizeObserver = new ResizeObserver(() => {
          if (!container || disposed) return
          const w = Math.max(container.clientWidth, 220)
          const h = Math.max(container.clientHeight, 160)
          renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, isMobileViewport() ? 1.35 : 1.5),
          )
          renderer.setSize(w, h, false)
          updateCamera(w, h)
          renderer.render(scene, camera)
        })
        resizeObserver.observe(container)

        let inViewport = true
        let docHidden = document.hidden
        const io = new IntersectionObserver(
          (entries) => {
            inViewport = Boolean(entries[0]?.isIntersecting)
          },
          { threshold: 0.05 },
        )
        io.observe(container)
        const onVisibility = () => {
          docHidden = document.hidden
        }
        document.addEventListener("visibilitychange", onVisibility)

        let rafId = 0
        let lastTime = performance.now()
        let elapsed = 0
        let renderedStatic = false

        const animate = (now: number) => {
          if (disposed) return
          rafId = window.requestAnimationFrame(animate)

          const dt = Math.min((now - lastTime) / 1000, 0.05)
          lastTime = now

          const st = engineRef.current
          if (docHidden || (!inViewport && !st.isActiveSection)) return

          // Smoothly lerp studio rim & pointer lights to current mode color
          const modeColors = MODE_ACCENT_HEX[st.mode]
          targetRimColor.setHex(modeColors.accent)
          targetPointerColor.setHex(modeColors.light)
          const colorLerp = Math.min(1, dt * 5.5)
          rimLight.color.lerp(targetRimColor, colorLerp)
          pointerLight.color.lerp(targetPointerColor, colorLerp)

          // Swap visible model with spring entrance
          if (st.activeModel !== shownModel) {
            modelGroups[shownModel].visible = false
            shownModel = st.activeModel
            modelGroups[shownModel].visible = true
            transitionScale = 0.68
            targetRotX = restRotation[shownModel].x
            targetRotY = restRotation[shownModel].y
            velX = 0
            velY = 0
          }

          if (st.resetRequested) {
            targetRotX = restRotation[shownModel].x
            targetRotY = restRotation[shownModel].y
            velX = 0
            velY = 0
            st.resetRequested = false
          }

          const shouldAnimate = !st.paused && !st.reducedMotion
          if (shouldAnimate) elapsed += dt

          transitionScale += (1 - transitionScale) * Math.min(1, dt * 11)
          modelGroups[shownModel].scale.setScalar(transitionScale)

          let swayOffsetY = 0
          if (!dragging) {
            targetRotY += velY
            targetRotX = Math.max(-0.42, Math.min(0.88, targetRotX + velX))
            velY *= 0.91
            velX *= 0.91
            if (shouldAnimate) {
              swayOffsetY = Math.sin(elapsed * 0.65) * 0.22
            }
          }

          const lerp = Math.min(1, dt * 9)
          currentRotX += (targetRotX - parallaxY * 0.08 - currentRotX) * lerp
          currentRotY +=
            (targetRotY + swayOffsetY + parallaxX * 0.14 - currentRotY) * lerp

          rig.rotation.x = currentRotX
          rig.rotation.y = currentRotY
          rig.position.y = shouldAnimate ? Math.sin(elapsed * 1.15) * 0.04 : 0

          pointerLight.position.x +=
            (1.4 + parallaxX * 2.2 - pointerLight.position.x) * lerp
          pointerLight.position.y +=
            (2.0 + parallaxY * 1.5 - pointerLight.position.y) * lerp

          let activePulse =
            Math.abs(1 - transitionScale) +
            Math.abs(rimLight.color.r - targetRimColor.r) +
            Math.abs(rimLight.color.g - targetRimColor.g)

          // Per-model interactive animations
          if (shownModel === "laptop") {
            if (st.codeBuildPulse > 0.01) {
              st.codeBuildPulse = Math.max(0, st.codeBuildPulse - dt * 0.55)
              activePulse += st.codeBuildPulse
              codeScreenMat.map = codeTexBuild
              codeScreenGlow.intensity = 0.9 + st.codeBuildPulse * 1.4
            } else {
              codeScreenMat.map = codeTexDefault
              codeScreenGlow.intensity = 0.9
            }
          } else if (shownModel === "audit") {
            const boost = 1 + st.auditScanPulse * 5.5
            if (st.auditScanPulse > 0.005) {
              st.auditScanPulse = Math.max(0, st.auditScanPulse - dt * 0.75)
              activePulse += st.auditScanPulse
            }
            if (shouldAnimate || st.auditScanPulse > 0.005) {
              auditOuterRing.rotation.z += dt * 0.35 * boost
              auditInnerRing.rotation.y -= dt * 0.58 * boost
              auditCoreMesh.rotation.y += dt * 0.42 * boost
              auditScanRing.position.y = Math.sin(elapsed * 1.8 * boost) * 0.72
            }
          } else if (shownModel === "piano") {
            Object.keys(pianoKeyPivots).forEach((note) => {
              const press = st.pianoKeyPress[note] ?? 0
              if (press > 0.004) {
                const next = Math.max(0, press - dt * 3.2)
                st.pianoKeyPress[note] = next
                activePulse += next
                pianoKeyPivots[note].rotation.x = next * 0.095
                pianoKeyMats[note].emissiveIntensity = next * 0.95
              } else {
                pianoKeyPivots[note].rotation.x = 0
                pianoKeyMats[note].emissiveIntensity = 0
              }
            })
          } else if (shownModel === "guitar") {
            if (st.guitarStrumPulse > 0.005) {
              st.guitarStrumPulse = Math.max(0, st.guitarStrumPulse - dt * 1.4)
              activePulse += st.guitarStrumPulse
              guitarHolder.rotation.z =
                -0.34 + Math.sin(st.guitarStrumPulse * Math.PI * 3) * 0.035
            } else {
              guitarHolder.rotation.z += (-0.34 - guitarHolder.rotation.z) * lerp
            }
            guitarStrings.forEach((str, idx) => {
              const vibe = st.guitarStringVibe[idx] ?? 0
              const baseX = -0.1 + idx * 0.04
              if (vibe > 0.01) {
                st.guitarStringVibe[idx] = Math.max(0, vibe - dt * 1.4)
                activePulse += vibe
                str.position.x = baseX + Math.sin(now * 0.1 + idx) * 0.016 * vibe
              } else {
                str.position.x = baseX
              }
            })
          } else if (shownModel === "flute") {
            if (st.fluteBreathPulse > 0.005) {
              st.fluteBreathPulse = Math.max(0, st.fluteBreathPulse - dt * 0.65)
              activePulse += st.fluteBreathPulse
              fluteHolder.rotation.z =
                0.36 + Math.sin(st.fluteBreathPulse * Math.PI * 2) * 0.04
              fluteWaveRings.forEach((ring) => {
                const cycle = ((1 - st.fluteBreathPulse) + ring.phase) % 1
                const scale = 0.7 + cycle * 2.1
                ring.mesh.scale.setScalar(scale)
                ring.mat.opacity = Math.sin(cycle * Math.PI) * 0.65 * st.fluteBreathPulse
              })
            } else {
              fluteHolder.rotation.z += (0.36 - fluteHolder.rotation.z) * lerp
              fluteWaveRings.forEach((ring) => {
                ring.mat.opacity = 0
              })
            }
          } else if (shownModel === "violin") {
            if (st.violinPluckPulse > 0.005) {
              st.violinPluckPulse = Math.max(0, st.violinPluckPulse - dt * 1.2)
              activePulse += st.violinPluckPulse
              bowGroup.position.x =
                0.08 + Math.sin(st.violinPluckPulse * Math.PI * 2) * 0.36
            } else {
              bowGroup.position.x += (0.08 - bowGroup.position.x) * lerp
            }
            violinStrings.forEach((str, idx) => {
              const vibe = st.violinStringVibe[idx] ?? 0
              const baseX = [-0.066, -0.022, 0.022, 0.066][idx]
              if (vibe > 0.01) {
                st.violinStringVibe[idx] = Math.max(0, vibe - dt * 1.6)
                activePulse += vibe
                str.position.x = baseX + Math.sin(now * 0.09 + idx) * 0.014 * vibe
              } else {
                str.position.x = baseX
              }
            })
          } else if (shownModel === "camera") {
            if (st.cameraShutterPulse > 0.005) {
              st.cameraShutterPulse = Math.max(0, st.cameraShutterPulse - dt * 2.4)
              activePulse += st.cameraShutterPulse
              // Shutter button depresses, focus ring rotates, flash bursts!
              const pressAmt = Math.sin(st.cameraShutterPulse * Math.PI)
              shutterBtnMesh.position.y = 0.78 - pressAmt * 0.045
              focusRingMesh.rotation.y += dt * 4.5 * st.cameraShutterPulse
              const flashBurst = Math.pow(st.cameraShutterPulse, 3)
              cameraFlashLight.intensity = flashBurst * 8.5
              cameraFlashMat.emissiveIntensity = 0.2 + flashBurst * 4.5
            } else {
              shutterBtnMesh.position.y = 0.78
              cameraFlashLight.intensity = 0
              cameraFlashMat.emissiveIntensity = 0.2
            }
          }

          if (shouldAnimate || !renderedStatic || dragging || activePulse > 0.003) {
            renderer.render(scene, camera)
            renderedStatic = true
          }
        }

        renderer.render(scene, camera)
        setWebglReady(true)
        rafId = window.requestAnimationFrame(animate)

        cleanup = () => {
          window.cancelAnimationFrame(rafId)
          resizeObserver.disconnect()
          io.disconnect()
          document.removeEventListener("visibilitychange", onVisibility)
          renderer.domElement.removeEventListener("pointerdown", onPointerDown)
          window.removeEventListener("pointermove", onPointerMove)
          window.removeEventListener("pointerup", onPointerUp)
          renderer.domElement.removeEventListener("pointerleave", onPointerLeave)

          geometries.forEach((g) => g.dispose())
          materials.forEach((m) => m.dispose())
          textures.forEach((t) => t.dispose())
          envRT.dispose()
          pmrem.dispose()
          renderer.dispose()
          if (renderer.domElement.parentNode === container) {
            container.removeChild(renderer.domElement)
          }
        }
      } catch {
        if (!disposed) setWebglFailed(true)
      }
    }

    initThree()

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [showBadge])

  const hasMultipleModels = modeModels.length > 1
  const modeGlowRgba = MODE_ACCENT_HEX[mode].glowRgba

  return (
    <div className={cn("relative flex h-full w-full flex-col", className)}>
      <div className="relative min-h-0 flex-1">
        {/* Dynamic Studio Light Pool reacting smoothly to Mode accent color */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <div
            className="h-[78%] w-[78%] rounded-full transition-[background] duration-500 ease-out"
            style={{
              background: `radial-gradient(circle, ${modeGlowRgba} 0%, transparent 70%)`,
            }}
          />
        </div>

        {!webglFailed ? (
          <div
            ref={hostRef}
            role="img"
            aria-label={
              isVi
                ? `Mô hình 3D tương tác: ${activeModel}. Kéo để xoay hoặc chạm để tương tác.`
                : `Interactive 3D model: ${activeModel}. Drag to orbit or click to interact.`
            }
            className={cn(
              "relative z-10 h-full w-full select-none transition-opacity duration-400",
              webglReady ? "opacity-100" : "opacity-0",
              isDragging ? "cursor-grabbing" : "cursor-grab",
            )}
          />
        ) : (
          <div className="relative z-10 flex h-full w-full items-center justify-center text-xs text-muted-foreground">
            {isVi ? "Trình duyệt không hỗ trợ WebGL 3D." : "WebGL 3D unavailable."}
          </div>
        )}

        {/* Bottom-left subtle interaction feedback badge (only visible while interacting) */}
        {!webglFailed && feedbackBadge && (
          <div className="pointer-events-none absolute bottom-1 left-1 z-20 sm:bottom-2 sm:left-2">
            <span className="inline-flex items-center rounded-md border border-accent/40 bg-[#141418]/90 px-2 py-0.5 font-mono text-[10px] font-medium text-accent backdrop-blur-md sm:text-[11px]">
              {feedbackBadge}
            </span>
          </div>
        )}

        {/* Bottom-right ultra-compact controls: Next Model Arrow next to Pause & Reset */}
        {!webglFailed && (
          <div className="absolute bottom-1 right-1 z-20 flex items-center gap-1 sm:bottom-2 sm:right-2 sm:gap-1.5">
            {hasMultipleModels && (
              <button
                type="button"
                onClick={nextModel}
                aria-label={isVi ? "Chuyển sang mô hình tiếp theo" : "Next 3D model"}
                title={isVi ? "Mô hình tiếp theo" : "Next model"}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-accent/35 bg-[#141418]/88 text-accent backdrop-blur-md transition-colors hover:border-accent/65 hover:bg-accent/15 sm:h-8 sm:w-8"
              >
                <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2} />
              </button>
            )}

            {!prefersReducedMotion && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={
                  paused
                    ? isVi
                      ? "Tiếp tục xoay 3D"
                      : "Resume 3D motion"
                    : isVi
                      ? "Tạm dừng xoay 3D"
                      : "Pause 3D motion"
                }
                aria-pressed={paused}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#141418]/88 text-muted-foreground backdrop-blur-md transition-colors hover:border-white/20 hover:text-foreground sm:h-8 sm:w-8"
              >
                {paused ? (
                  <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                engineRef.current.resetRequested = true
              }}
              aria-label={isVi ? "Đặt lại góc nhìn 3D" : "Reset 3D view"}
              title={isVi ? "Đặt lại góc nhìn" : "Reset view"}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#141418]/88 text-muted-foreground backdrop-blur-md transition-colors hover:border-white/20 hover:text-foreground sm:h-8 sm:w-8"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
