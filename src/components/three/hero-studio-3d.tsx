"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  X,
} from "lucide-react"
import { useReducedMotion } from "motion/react"
import {
  SPLASH_DRAW_COMPLETE_EVENT,
} from "@/components/layout/splash-screen"
import {
  CAMERA_SNAP_EVENT,
  SECTION_IDS,
  useActiveSection,
} from "@/components/providers/active-section-provider"
import {
  MODE_ACCENT_HEX,
  useHeroMode,
  type HeroModeId,
  type HeroModelId,
} from "@/components/providers/hero-mode-provider"
import {
  IDLE_CHOREOGRAPHY,
  sampleChoreography,
} from "@/lib/instrument-choreography"
import {
  drawNextGalleryShot,
  drawPrevGalleryShot,
  warmPhotoGallery,
  type DecodedGalleryImage,
} from "@/lib/photo-gallery"
import {
  getInstrumentPlaybackState,
  GLOBAL_MUTE_EVENT,
  playCameraShutter,
  playInstrumentTrack,
  playSoftPulseTone,
  preloadInstrumentTrack,
  sampleInstrumentAudioLevels,
  stopInstrumentTrack,
  type InstrumentModelId,
  type LiveAudioLevels,
} from "@/lib/studio-audio"
import { cn } from "@/lib/utils"
import {
  createStudioModelLoader,
  prefetchHeroModel,
  type LoadedStudioModel,
  type StudioBuildContext,
  type StudioPulseState,
} from "./load-studio-model"
import { createContactShadowTexture } from "./studio-textures"

const SONY_EXPOSURE_LOOKS = [
  { shutter: "1/250", aperture: "F1.8", iso: "ISO 400" },
  { shutter: "1/500", aperture: "F1.4", iso: "ISO 200" },
  { shutter: "1/125", aperture: "F2.0", iso: "ISO 800" },
  { shutter: "1/1000", aperture: "F2.8", iso: "ISO 100" },
] as const

const INSTRUMENT_LABELS: Record<InstrumentModelId, { vi: string; en: string }> = {
  piano: { vi: "Đang phát Piano", en: "Playing Piano" },
  guitar: { vi: "Đang phát Guitar", en: "Playing Guitar" },
  flute: { vi: "Đang phát Sáo trúc", en: "Playing Flute" },
  violin: { vi: "Đang phát Violin", en: "Playing Violin" },
}

function isInstrumentModel(id: HeroModelId): id is InstrumentModelId {
  return id === "piano" || id === "guitar" || id === "flute" || id === "violin"
}

// Maximum tight vertex bounding-sphere radius across all 7 models
const STAGE_BOUNDING_RADIUS = 1.88

const REST_ROTATION: Record<HeroModelId, { x: number; y: number }> = {
  laptop: { x: 0.16, y: -0.34 },
  audit: { x: 0.16, y: -0.2 },
  piano: { x: 0.24, y: -0.48 },
  guitar: { x: 0.08, y: -0.24 },
  flute: { x: 0.18, y: -0.2 },
  violin: { x: 0.08, y: -0.24 },
  camera: { x: 0.14, y: -0.36 },
}

// Bespoke floating corner framing for every model when minimized to the bottom-right Back-to-Top companion
const CORNER_POSE: Record<
  HeroModelId,
  { x: number; y: number; z: number; scale: number }
> = {
  laptop: { x: 0.28, y: -0.42, z: 0.0, scale: 1.08 },
  audit: { x: 0.16, y: -0.32, z: 0.0, scale: 1.1 },
  piano: { x: 0.36, y: -0.58, z: 0.0, scale: 1.08 },
  guitar: { x: 0.08, y: -0.18, z: -0.28, scale: 1.16 },
  flute: { x: 0.14, y: -0.12, z: 0.46, scale: 1.24 },
  violin: { x: 0.08, y: -0.18, z: -0.28, scale: 1.16 },
  camera: { x: 0.16, y: -0.42, z: 0.0, scale: 1.14 },
}

// Frozen zero-allocation audio levels constant to avoid 60/120fps GC churn in animate()
const ZERO_AUDIO_LEVELS: LiveAudioLevels = Object.freeze({
  overall: 0,
  bass: 0,
  mid: 0,
  treble: 0,
})

// Framerate-independent exponential smoothing (identical feel across 60Hz / 120Hz / 144Hz)
const expDamp = (lambda: number, dt: number) => 1 - Math.exp(-lambda * dt)

const smoothstep = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

interface HeroSlotMetrics {
  cx: number
  cy: number
  width: number
  height: number
}

interface CornerAnchorMetrics {
  cx: number
  cy: number
  size: number
}

interface HeroStudio3DProps {
  locale: string
  className?: string
}

export function HeroStudio3D({
  locale,
  className,
}: HeroStudio3DProps) {
  const isVi = locale === "vi"
  const prefersReducedMotion = useReducedMotion()
  const { mode, activeModel, modeModels, nextModel } = useHeroMode()
  const { activeSection, scrollToSection } = useActiveSection()
  const isActiveSection = activeSection === "hero"

  const slotRef = useRef<HTMLDivElement>(null)
  const stageOverlayRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const heroHitRef = useRef<HTMLDivElement>(null)
  const cornerHitRef = useRef<HTMLButtonElement>(null)
  const [paused, setPaused] = useState(false)
  const [webglReady, setWebglReady] = useState(false)
  const [modelLoading, setModelLoading] = useState(true)
  const [webglFailed, setWebglFailed] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [feedbackBadge, setFeedbackBadge] = useState<string | null>(null)
  const [playingInstrument, setPlayingInstrument] =
    useState<InstrumentModelId | null>(null)
  const [cameraInspecting, setCameraInspecting] = useState(false)
  const [cameraFocusZoom, setCameraFocusZoom] = useState(false)
  const [activeShotMeta, setActiveShotMeta] = useState<{
    title: string
    seen: number
    total: number
  } | null>(null)

  const badgeTimerRef = useRef<number | null>(null)
  const cameraProfileIdxRef = useRef(0)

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

  const engineRef = useRef<{
    mode: HeroModeId
    activeModel: HeroModelId
    paused: boolean
    isActiveSection: boolean
    cornerHovered: boolean
    reducedMotion: boolean
    resetRequested: boolean
    cameraInspecting: boolean
    cameraFocusZoom: boolean
    cameraFlipRequested: boolean
    cameraCloseRequested: boolean
    closeCameraInspect: (() => void) | null
    updateSonyLcd:
      | ((
          shot: {
            image: DecodedGalleryImage
            seen: number
            total: number
            shutter?: string
            aperture?: string
            iso?: string
            focalLength?: string
            camera?: string
          } | null,
          vi: boolean,
        ) => void)
      | null
    pulse: StudioPulseState
    triggerModelAction: ((model: HeroModelId) => void) | null
    requestModel: ((model: HeroModelId) => void) | null
  }>({
    mode: "tech",
    activeModel: "laptop",
    paused: false,
    isActiveSection: true,
    cornerHovered: false,
    reducedMotion: Boolean(prefersReducedMotion),
    resetRequested: false,
    cameraInspecting: false,
    cameraFocusZoom: false,
    cameraFlipRequested: false,
    cameraCloseRequested: false,
    closeCameraInspect: null,
    updateSonyLcd: null,
    pulse: {
      codeBuildPulse: 0,
      auditScanPulse: 0,
      cameraShutterPulse: 0,
      lightScale: 1,
      playingInstrument: null,
      audioLevels: ZERO_AUDIO_LEVELS,
      choreography: IDLE_CHOREOGRAPHY,
    },
    triggerModelAction: null,
    requestModel: null,
  })

  const closeCameraInspect = useCallback(() => {
    engineRef.current.cameraInspecting = false
    engineRef.current.cameraFocusZoom = false
    engineRef.current.cameraCloseRequested = true
    setCameraFocusZoom(false)
    setCameraInspecting(false)
    setActiveShotMeta(null)
  }, [])

  const openCameraFocusZoom = useCallback(() => {
    engineRef.current.cameraInspecting = true
    engineRef.current.cameraFocusZoom = true
    engineRef.current.cameraFlipRequested = true
    setCameraInspecting(true)
    setCameraFocusZoom(true)
  }, [])

  useEffect(() => {
    engineRef.current.closeCameraInspect = closeCameraInspect
  }, [closeCameraInspect])

  useEffect(() => {
    if (isActiveSection) {
      engineRef.current.cornerHovered = false
    }
  }, [isActiveSection])

  // Lift Hero section stacking context only while focused photo zoom is open
  useEffect(() => {
    if (cameraFocusZoom) {
      document.documentElement.setAttribute("data-camera-focus", "true")
    } else {
      document.documentElement.removeAttribute("data-camera-focus")
    }
    return () => {
      document.documentElement.removeAttribute("data-camera-focus")
    }
  }, [cameraFocusZoom])

  // Keep engine synced & stop instrument playback / exit camera LCD inspect on mode change
  useEffect(() => {
    engineRef.current.mode = mode
    stopInstrumentTrack(true)
    engineRef.current.pulse.playingInstrument = null
    setPlayingInstrument(null)
    if (mode !== "photo" && engineRef.current.cameraInspecting) {
      closeCameraInspect()
    }
    if (mode === "photo") {
      warmPhotoGallery()
    }
  }, [mode, closeCameraInspect])

  // Stop instrument playback (resuming BGM) whenever user switches to another model,
  // and pre-buffer + auto-trim the newly viewed musical instrument after a brief settle delay
  // so cycling rapidly past Music mode to Photo never starts & aborts an unnecessary MP3 fetch.
  useEffect(() => {
    engineRef.current.activeModel = activeModel
    stopInstrumentTrack(true)
    engineRef.current.pulse.playingInstrument = null
    setPlayingInstrument(null)
    setFeedbackBadge(null)
    if (activeModel !== "camera" && engineRef.current.cameraInspecting) {
      closeCameraInspect()
    }
    engineRef.current.requestModel?.(activeModel)

    let preloadTimer: number | null = null
    if (isInstrumentModel(activeModel)) {
      preloadTimer = window.setTimeout(() => {
        if (engineRef.current.activeModel === activeModel) {
          preloadInstrumentTrack(activeModel)
        }
      }, 220)
    } else if (activeModel === "camera") {
      warmPhotoGallery()
    }

    return () => {
      if (preloadTimer !== null) {
        window.clearTimeout(preloadTimer)
      }
    }
  }, [activeModel, closeCameraInspect])

  useEffect(() => {
    engineRef.current.paused = paused
  }, [paused])

  // Keep 3D instrument music playing continuously across sections (until finished or model/mode switched);
  // only close camera LCD inspection when scrolling away from Hero.
  useEffect(() => {
    engineRef.current.isActiveSection = isActiveSection
    if (!isActiveSection && engineRef.current.cameraInspecting) {
      closeCameraInspect()
    }
  }, [isActiveSection, closeCameraInspect])

  const stepCameraShot = useCallback(
    (direction: "next" | "prev" = "next", keepFocus = false) => {
      const p = engineRef.current.pulse
      p.cameraShutterPulse = 1
      playCameraShutter(0.16)
      const fallbackExp =
        SONY_EXPOSURE_LOOKS[
          cameraProfileIdxRef.current % SONY_EXPOSURE_LOOKS.length
        ]
      cameraProfileIdxRef.current += 1
      setFeedbackBadge(null)

      // Spin Sony 180° to back LCD (only request flip when not already focused straight-on)
      engineRef.current.cameraInspecting = true
      if (!keepFocus) {
        engineRef.current.cameraFlipRequested = true
      }
      setCameraInspecting(true)

      const drawFn = direction === "prev" ? drawPrevGalleryShot : drawNextGalleryShot
      void drawFn().then((shot) => {
        if (engineRef.current.activeModel !== "camera") return
        if (shot) {
          const realExif = shot.photo.exif
          engineRef.current.updateSonyLcd?.(
            {
              image: shot.image,
              seen: shot.seen,
              total: shot.total,
              shutter: realExif?.shutter ?? fallbackExp.shutter,
              aperture: realExif?.aperture ?? fallbackExp.aperture,
              iso: realExif?.iso ?? fallbackExp.iso,
              focalLength: realExif?.focalLength,
              camera: realExif?.camera,
            },
            isVi,
          )
          setActiveShotMeta({
            title: shot.photo.title,
            seen: shot.seen,
            total: shot.total,
          })
        } else {
          engineRef.current.updateSonyLcd?.(null, isVi)
          setActiveShotMeta(null)
        }
      })
    },
    [isVi],
  )

  // Keyboard shortcuts while inspecting the 3D Sony LCD:
  // Escape exits cleanly; Left/Right arrows step cleanly through photos while in "View photo" zoom
  useEffect(() => {
    if (!cameraInspecting) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        closeCameraInspect()
      } else if (cameraFocusZoom && e.key === "ArrowRight") {
        e.preventDefault()
        stepCameraShot("next", true)
      } else if (cameraFocusZoom && e.key === "ArrowLeft") {
        e.preventDefault()
        stepCameraShot("prev", true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [cameraInspecting, cameraFocusZoom, closeCameraInspect, stepCameraShot])

  useEffect(() => {
    engineRef.current.reducedMotion = Boolean(prefersReducedMotion)
  }, [prefersReducedMotion])

  // Sync UI if user clicks global Mute button while an instrument is playing
  useEffect(() => {
    const onGlobalMute = () => {
      engineRef.current.pulse.playingInstrument = null
      setPlayingInstrument(null)
    }
    window.addEventListener(GLOBAL_MUTE_EVENT, onGlobalMute)
    return () => {
      window.removeEventListener(GLOBAL_MUTE_EVENT, onGlobalMute)
    }
  }, [])

  const triggerModelAction = useCallback(
    (modelId: HeroModelId) => {
      const p = engineRef.current.pulse
      if (modelId === "laptop") {
        p.codeBuildPulse = 1
        playSoftPulseTone(523.25, 0.065)
        showBadge("Build ✓ 1.4s")
      } else if (modelId === "audit") {
        p.auditScanPulse = 1
        playSoftPulseTone(659.25, 0.065)
        showBadge("ITGC · PASS")
      } else if (isInstrumentModel(modelId)) {
        const started = playInstrumentTrack(modelId, () => {
          if (engineRef.current.pulse.playingInstrument === modelId) {
            engineRef.current.pulse.playingInstrument = null
            setPlayingInstrument(null)
          }
        })
        if (started) {
          p.playingInstrument = modelId
          setPlayingInstrument(modelId)
          setFeedbackBadge(null)
        } else {
          p.playingInstrument = null
          setPlayingInstrument(null)
        }
      } else if (modelId === "camera") {
        stepCameraShot("next", engineRef.current.cameraFocusZoom)
      }
    },
    [showBadge, stepCameraShot],
  )

  // Allow Hero "View Shots" button or Command Palette to trigger the exact same 3D Sony flip + LCD preview
  useEffect(() => {
    const onCameraSnap = () => {
      // Wait 1 frame if mode just switched to photo so camera model request starts cleanly
      window.setTimeout(() => {
        if (engineRef.current.activeModel === "camera") {
          engineRef.current.triggerModelAction?.("camera")
        }
      }, 60)
    }
    window.addEventListener(CAMERA_SNAP_EVENT, onCameraSnap)
    return () => window.removeEventListener(CAMERA_SNAP_EVENT, onCameraSnap)
  }, [])

  useEffect(() => {
    engineRef.current.triggerModelAction = triggerModelAction
    return () => {
      if (badgeTimerRef.current !== null) {
        window.clearTimeout(badgeTimerRef.current)
      }
    }
  }, [triggerModelAction])

  // Ensure any playing instrument stops & restores BGM on unmount
  useEffect(() => {
    return () => {
      stopInstrumentTrack(true)
    }
  }, [])

  // Schedule idle predictive prefetch of the next model in the current mode so `>` clicks feel instant
  useEffect(() => {
    if (modeModels.length <= 1) return
    const idx = modeModels.indexOf(activeModel)
    const nextInMode = modeModels[(idx + 1) % modeModels.length]
    if (!nextInMode || nextInMode === activeModel) return

    let idleId: number | null = null
    let timerId: number | null = null
    const run = () => {
      if (document.documentElement.getAttribute("data-splash-phase") === "drawing") {
        return
      }
      prefetchHeroModel(nextInMode)
      // Also gently warm tiny sony.glb + pre-decode gallery photos on idle so Photo mode is instant!
      if (activeModel === "laptop") {
        prefetchHeroModel("camera")
        warmPhotoGallery()
      }
    }

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(run, { timeout: 2800 })
    } else {
      timerId = window.setTimeout(run, 1400)
    }

    return () => {
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId)
      }
      if (timerId !== null) window.clearTimeout(timerId)
    }
  }, [activeModel, modeModels])

  useEffect(() => {
    const container = hostRef.current
    if (!container) return

    let disposed = false
    let cleanup: (() => void) | undefined

    const yieldFrame = () =>
      new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()))

    const waitForSplashDrawComplete = () => {
      if (document.documentElement.getAttribute("data-splash-phase") !== "drawing") {
        return Promise.resolve()
      }
      return new Promise<void>((resolve) => {
        const done = () => {
          window.removeEventListener(SPLASH_DRAW_COMPLETE_EVENT, done)
          window.clearTimeout(safetyTimer)
          resolve()
        }
        const safetyTimer = window.setTimeout(done, 1950)
        window.addEventListener(SPLASH_DRAW_COMPLETE_EVENT, done, { once: true })
      })
    }

    async function initThree() {
      try {
        // Phase 0 (runs during "hello" calligraphy draw):
        // Pure network prefetch only — zero WebGL/PMREM main-thread work so "hello" stays locked 60/120 FPS!
        prefetchHeroModel(engineRef.current.activeModel)
        const modulesPromise = Promise.all([
          import("three"),
          import("three/examples/jsm/environments/RoomEnvironment.js"),
          import("three/examples/jsm/loaders/GLTFLoader.js"),
          import("three/examples/jsm/libs/meshopt_decoder.module.js"),
        ])

        await waitForSplashDrawComplete()
        if (disposed || !container) return

        const [THREE, { RoomEnvironment }, { GLTFLoader }, { MeshoptDecoder }] =
          await modulesPromise
        if (disposed || !container) return

        const isMobileViewport = () => window.innerWidth < 768
        const width = Math.max(container.clientWidth, 240)
        const height = Math.max(container.clientHeight, 180)

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.setSize(width, height, false)
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.22
        renderer.outputColorSpace = THREE.SRGBColorSpace
        renderer.domElement.style.width = "100%"
        renderer.domElement.style.height = "100%"
        renderer.domElement.style.display = "block"
        renderer.domElement.style.touchAction = "pan-y"

        container.innerHTML = ""
        container.appendChild(renderer.domElement)

        // Yield 1 frame between WebGL context creation and PMREM shader compilation
        await yieldFrame()
        if (disposed || !container) {
          renderer.dispose()
          return
        }

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60)

        let baseCamDist = 6.2
        let currentCamZoom = 1.0
        let currentOffsetX = 0
        let currentOffsetY = 0
        let currentRigScale = 1.0
        let currentTheaterMix = 0
        let currentCornerHover = 0
        let initializedPose = false
        let viewportW = width
        let viewportH = height
        let targetScrollProgress = 0
        let currentScrollProgress = 0

        const heroSlotMetrics: HeroSlotMetrics = {
          cx: width * (width >= 1024 ? 0.72 : 0.5),
          cy: height * (width >= 1024 ? 0.48 : 0.3),
          width: Math.min(width * 0.8, 560),
          height: Math.min(height * 0.5, 595),
        }

        const cornerMetrics: CornerAnchorMetrics = {
          cx: width - (width >= 768 ? 62 : 42),
          cy: height - (width >= 768 ? 58 : 38),
          size: width >= 768 ? 84 : 60,
        }

        const deckEl = document.getElementById("top")
        const sectionEls = SECTION_IDS.map((id) => document.getElementById(id)).filter(
          (el): el is HTMLElement => el !== null,
        )

        const measureTargets = () => {
          // 1. Measure Hero anchor slot (compensated for deck scrollTop so resize while scrolled stays exact)
          const slotEl = slotRef.current
          if (slotEl) {
            const r = slotEl.getBoundingClientRect()
            if (r.width >= 40 && r.height >= 40) {
              const scrollOffset = deckEl ? deckEl.scrollTop : 0
              heroSlotMetrics.cx = r.left + r.width * 0.5
              heroSlotMetrics.cy = r.top + scrollOffset + r.height * 0.5
              heroSlotMetrics.width = r.width
              heroSlotMetrics.height = r.height
            }
          }

          // 2. Measure the borderless bottom-right corner Back-to-Top hit region
          const hitEl = cornerHitRef.current
          if (hitEl) {
            const r = hitEl.getBoundingClientRect()
            if (r.width >= 30 && r.height >= 30) {
              cornerMetrics.cx = r.left + r.width * 0.5
              cornerMetrics.cy = r.top + r.height * 0.5
              cornerMetrics.size = Math.min(r.width, r.height)
              return
            }
          }
          const isDesktop = window.innerWidth >= 768
          cornerMetrics.size = isDesktop ? 84 : 60
          cornerMetrics.cx = window.innerWidth - (isDesktop ? 62 : 42)
          cornerMetrics.cy = window.innerHeight - (isDesktop ? 58 : 38)
        }

        const readScrollProgress = (): number => {
          if (!deckEl) return 0
          const stTop = deckEl.scrollTop
          if (sectionEls.length >= 2) {
            for (let i = 0; i < sectionEls.length - 1; i++) {
              const topA = sectionEls[i].offsetTop
              const topB = sectionEls[i + 1].offsetTop
              if (stTop <= topB || i === sectionEls.length - 2) {
                const span = Math.max(1, topB - topA)
                const local = Math.max(0, Math.min(1, (stTop - topA) / span))
                return i + local
              }
            }
          }
          return Math.max(
            0,
            Math.min(5, stTop / Math.max(1, deckEl.clientHeight)),
          )
        }

        measureTargets()
        targetScrollProgress = readScrollProgress()
        currentScrollProgress = targetScrollProgress

        const onDeckScroll = () => {
          targetScrollProgress = readScrollProgress()
        }
        deckEl?.addEventListener("scroll", onDeckScroll, { passive: true })

        const updateCamera = (w: number, h: number) => {
          viewportW = w
          viewportH = h
          const aspect = w / Math.max(h, 1)
          camera.aspect = aspect
          const vFovRad = THREE.MathUtils.degToRad(camera.fov)
          const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect)
          const limitingHalfFov = Math.min(vFovRad, hFovRad) / 2
          const requiredDist =
            (STAGE_BOUNDING_RADIUS / Math.sin(limitingHalfFov)) * 1.07
          baseCamDist = Math.max(5.2, Math.min(requiredDist, 14.0))
          const activeDist = baseCamDist / currentCamZoom
          const camY =
            activeDist * 0.14 * Math.max(0.12, 1 - (currentCamZoom - 1) * 1.4)
          camera.position.set(0, camY, activeDist)
          camera.lookAt(0, 0, 0)
          camera.updateProjectionMatrix()
        }
        updateCamera(width, height)

        const pmrem = new THREE.PMREMGenerator(renderer)
        const envScene = new RoomEnvironment()
        const envRT = pmrem.fromScene(envScene, 0.035)
        scene.environment = envRT.texture
        scene.environmentIntensity = 0.94
        envScene.dispose()

        await yieldFrame()
        if (disposed || !container) {
          envRT.dispose()
          pmrem.dispose()
          renderer.dispose()
          return
        }

        const keyLight = new THREE.DirectionalLight(0xf8faff, 2.2)
        keyLight.position.set(-4.2, 6.4, 5.8)
        scene.add(keyLight)

        const rimLight = new THREE.DirectionalLight(0x6796f5, 2.25)
        rimLight.position.set(5.4, 3.2, -4.4)
        scene.add(rimLight)

        const warmFill = new THREE.DirectionalLight(0xffeadd, 0.85)
        warmFill.position.set(2.8, -1.5, 4.6)
        scene.add(warmFill)

        const pointerLight = new THREE.PointLight(0x93c5fd, 1.4, 12, 1.5)
        pointerLight.position.set(1.4, 2.0, 3.2)
        scene.add(pointerLight)

        const targetRimColor = new THREE.Color(MODE_ACCENT_HEX.tech.accent)
        const targetPointerColor = new THREE.Color(MODE_ACCENT_HEX.tech.light)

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

        const buildCtx: StudioBuildContext = {
          THREE,
          maxAnisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
          trackGeo,
          trackMat,
          trackTex,
        }

        const gltfLoader = new GLTFLoader()
        gltfLoader.setMeshoptDecoder(MeshoptDecoder)
        const loadStudioModel = createStudioModelLoader(buildCtx, gltfLoader)

        const rig = new THREE.Group()
        scene.add(rig)

        const shadowPlane = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(4.2, 4.2)),
          trackMat(
            new THREE.MeshBasicMaterial({
              map: trackTex(createContactShadowTexture(THREE)),
              transparent: true,
              opacity: 0.78,
              depthWrite: false,
            }),
          ),
        )
        shadowPlane.rotation.x = -Math.PI / 2
        shadowPlane.position.y = -1.35
        shadowPlane.renderOrder = -1
        rig.add(shadowPlane)

        const loadedModels = new Map<HeroModelId, LoadedStudioModel>()
        const pendingLoads = new Map<HeroModelId, Promise<LoadedStudioModel>>()

        let shownModel: HeroModelId | null = null
        let transitionScale = 1
        let transitionLift = 0
        let targetRotX = REST_ROTATION[engineRef.current.activeModel].x
        let targetRotY = REST_ROTATION[engineRef.current.activeModel].y
        let currentRotX = targetRotX
        let currentRotY = targetRotY
        let currentRotZ = 0
        let velX = 0
        let velY = 0
        let dragging = false
        let lastPointer = { x: 0, y: 0 }
        let pointerMoved = 0
        let parallaxX = 0
        let parallaxY = 0
        let renderedStatic = false

        const activateModel = async (
          id: HeroModelId,
          entry: LoadedStudioModel,
        ) => {
          if (disposed || engineRef.current.activeModel !== id) return
          if (shownModel && shownModel !== id) {
            const prev = loadedModels.get(shownModel)
            if (prev) prev.group.visible = false
          }

          entry.group.visible = true
          if (typeof renderer.compileAsync === "function") {
            await renderer.compileAsync(scene, camera)
            if (disposed || engineRef.current.activeModel !== id) {
              entry.group.visible = false
              return
            }
          }

          shownModel = id
          shadowPlane.position.y = entry.shadowY
          transitionScale = 0.86
          transitionLift = -0.14
          entry.group.scale.setScalar(transitionScale)
          entry.group.position.y = transitionLift
          targetRotX = REST_ROTATION[id].x
          targetRotY = REST_ROTATION[id].y
          currentRotX = targetRotX
          currentRotY = targetRotY
          parallaxX = 0
          parallaxY = 0
          velX = 0
          velY = 0
          renderedStatic = false
          setModelLoading(false)
          renderer.render(scene, camera)
        }

        const ensureModelLoaded = (id: HeroModelId) => {
          const cached = loadedModels.get(id)
          if (cached) {
            void activateModel(id, cached)
            return
          }
          if (shownModel) {
            const prev = loadedModels.get(shownModel)
            if (prev) prev.group.visible = false
            shownModel = null
          }
          setModelLoading(true)

          let promise = pendingLoads.get(id)
          if (!promise) {
            promise = loadStudioModel(id).then((loaded) => {
              pendingLoads.delete(id)
              if (disposed) return loaded
              loaded.group.visible = false
              rig.add(loaded.group)
              loadedModels.set(id, loaded)
              return loaded
            })
            pendingLoads.set(id, promise)
          }

          promise
            .then((loaded) => {
              void activateModel(id, loaded)
            })
            .catch(() => {
              pendingLoads.delete(id)
              if (!disposed) setModelLoading(false)
            })
        }

        engineRef.current.requestModel = ensureModelLoaded
        engineRef.current.updateSonyLcd = (shot, vi) => {
          const camEntry = loadedModels.get("camera")
          if (!camEntry?.sonyLcd) return
          if (shot) {
            camEntry.sonyLcd.drawPhoto(shot.image, {
              seen: shot.seen,
              total: shot.total,
              shutter: shot.shutter,
              aperture: shot.aperture,
              iso: shot.iso,
              focalLength: shot.focalLength,
              camera: shot.camera,
            })
          } else {
            camEntry.sonyLcd.drawStandby(vi)
          }
          renderedStatic = false
        }
        ensureModelLoaded(engineRef.current.activeModel)

        const raycaster = new THREE.Raycaster()
        const pointerNdc = new THREE.Vector2(99, 99)
        let cachedRect = renderer.domElement.getBoundingClientRect()
        const refreshCanvasRect = () => {
          cachedRect = renderer.domElement.getBoundingClientRect()
        }

        const updatePointerNdc = (clientX: number, clientY: number) => {
          if (cachedRect.width === 0 || cachedRect.height === 0) {
            refreshCanvasRect()
          }
          const rect = cachedRect
          if (rect.width === 0 || rect.height === 0) return
          const nx = ((clientX - rect.left) / rect.width) * 2 - 1
          const ny = -((clientY - rect.top) / rect.height) * 2 + 1
          pointerNdc.x = nx
          pointerNdc.y = ny
          // Clamp parallax strictly to [-1, 1] and ignore cursor when outside stage bounds
          if (Math.abs(nx) <= 1.35 && Math.abs(ny) <= 1.35) {
            parallaxX = Math.max(-1, Math.min(1, nx))
            parallaxY = Math.max(-1, Math.min(1, ny))
          } else if (!dragging) {
            parallaxX = 0
            parallaxY = 0
          }
        }

        const onPointerDown = (e: PointerEvent) => {
          if (e.button !== 0 && e.pointerType === "mouse") return
          refreshCanvasRect()
          dragging = true
          setIsDragging(true)
          lastPointer = { x: e.clientX, y: e.clientY }
          pointerMoved = 0
          velX = 0
          velY = 0
          ;(e.currentTarget as HTMLElement | null)?.setPointerCapture?.(e.pointerId)
          updatePointerNdc(e.clientX, e.clientY)
        }

        const onPointerMove = (e: PointerEvent) => {
          if (
            docHidden ||
            (!dragging && !engineRef.current.isActiveSection && !engineRef.current.cameraFocusZoom)
          ) {
            return
          }
          updatePointerNdc(e.clientX, e.clientY)
          if (!dragging) return
          const dx = e.clientX - lastPointer.x
          const dy = e.clientY - lastPointer.y
          pointerMoved += Math.hypot(dx, dy)
          lastPointer = { x: e.clientX, y: e.clientY }

          targetRotY += dx * 0.0085
          targetRotX = Math.max(-0.55, Math.min(0.95, targetRotX + dy * 0.0065))
          velY = dx * 0.16
          velX = dy * 0.1
        }

        const onPointerUp = (e: PointerEvent) => {
          if (!dragging) return
          dragging = false
          setIsDragging(false)
          renderer.domElement.releasePointerCapture?.(e.pointerId)
          heroHitRef.current?.releasePointerCapture?.(e.pointerId)

          if (
            pointerMoved < 8 &&
            shownModel &&
            shownModel === engineRef.current.activeModel
          ) {
            updatePointerNdc(e.clientX, e.clientY)
            const current = loadedModels.get(shownModel)
            if (current) {
              raycaster.setFromCamera(pointerNdc, camera)
              const hits = raycaster.intersectObjects(current.pickMeshes, false)
              if (engineRef.current.cameraFocusZoom && hits.length === 0) {
                engineRef.current.closeCameraInspect?.()
                return
              }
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

        const onWindowResize = () => {
          refreshCanvasRect()
          measureTargets()
          targetScrollProgress = readScrollProgress()
        }

        const heroHitEl = heroHitRef.current
        renderer.domElement.addEventListener("pointerdown", onPointerDown)
        heroHitEl?.addEventListener("pointerdown", onPointerDown)
        window.addEventListener("pointermove", onPointerMove, { passive: true })
        window.addEventListener("pointerup", onPointerUp)
        window.addEventListener("resize", onWindowResize, { passive: true })
        renderer.domElement.addEventListener("pointerleave", onPointerLeave)
        heroHitEl?.addEventListener("pointerleave", onPointerLeave)

        const resizeObserver = new ResizeObserver(() => {
          if (!container || disposed) return
          const w = Math.max(container.clientWidth, 220)
          const h = Math.max(container.clientHeight, 160)
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
          renderer.setSize(w, h, false)
          refreshCanvasRect()
          measureTargets()
          updateCamera(w, h)
          renderer.render(scene, camera)
          renderedStatic = true
        })
        resizeObserver.observe(container)
        if (slotRef.current) {
          resizeObserver.observe(slotRef.current)
        }

        let docHidden = document.hidden
        const onVisibility = () => {
          docHidden = document.hidden
        }
        document.addEventListener("visibilitychange", onVisibility)

        let rafId = 0
        let lastTime = performance.now()
        let lastDockedRender = 0
        let elapsed = 0

        const animate = (now: number) => {
          if (disposed) return
          rafId = window.requestAnimationFrame(animate)

          const dt = Math.min((now - lastTime) / 1000, 0.05)
          lastTime = now

          const st = engineRef.current
          if (docHidden) return

          const splashActive =
            document.documentElement.getAttribute("data-splash-active") === "true"
          if (splashActive && renderedStatic) return

          const modeColors = MODE_ACCENT_HEX[st.mode]
          targetRimColor.setHex(modeColors.accent)
          targetPointerColor.setHex(modeColors.light)
          const colorK = expDamp(6.0, dt)
          rimLight.color.lerp(targetRimColor, colorK)
          pointerLight.color.lerp(targetPointerColor, colorK)

          if (st.cameraFlipRequested && shownModel === "camera") {
            const backTargetY =
              Math.abs(Math.PI - currentRotY) <= Math.abs(-Math.PI - currentRotY)
                ? Math.PI
                : -Math.PI
            targetRotY = backTargetY
            targetRotX = 0.02
            velX = 0
            velY = 0
            st.cameraFlipRequested = false
          }

          if (st.cameraCloseRequested && shownModel === "camera") {
            const restY = REST_ROTATION.camera.y
            const twoPi = Math.PI * 2
            const delta = ((((restY - currentRotY) + Math.PI) % twoPi) + twoPi) % twoPi - Math.PI
            targetRotY = currentRotY + delta
            targetRotX = REST_ROTATION.camera.x
            velX = 0
            velY = 0
            st.cameraCloseRequested = false
          }

          if (st.resetRequested && shownModel) {
            if (st.cameraInspecting && shownModel === "camera") {
              targetRotX = 0.02
              targetRotY = Math.PI
            } else {
              targetRotX = REST_ROTATION[shownModel].x
              targetRotY = REST_ROTATION[shownModel].y
            }
            velX = 0
            velY = 0
            st.resetRequested = false
          }

          const isInspectingLcd = st.cameraInspecting && shownModel === "camera"
          const isFocusZoom = isInspectingLcd && st.cameraFocusZoom
          const shouldAnimate = !st.paused && !st.reducedMotion && !splashActive
          if (shouldAnimate) elapsed += dt

          // Smooth scroll progress + Theater Focus blend + Dock hover lift
          const scrollK = expDamp(10.0, dt)
          const scrollDiff = Math.abs(targetScrollProgress - currentScrollProgress)
          if (scrollDiff > 0.0002) {
            currentScrollProgress += (targetScrollProgress - currentScrollProgress) * scrollK
          } else {
            currentScrollProgress = targetScrollProgress
          }

          const targetTheater = isFocusZoom ? 1 : 0
          const theaterDiff = Math.abs(targetTheater - currentTheaterMix)
          if (theaterDiff > 0.0005) {
            currentTheaterMix += (targetTheater - currentTheaterMix) * expDamp(8.5, dt)
          } else {
            currentTheaterMix = targetTheater
          }

          // Smooth curved glide from Hero (0.0) into the borderless floating bottom-right corner miniature (1.0)
          const dockRaw = Math.max(0, Math.min(1, currentScrollProgress / 0.82))
          const dockMix = smoothstep(dockRaw)
          const scaleMix = 1 - Math.pow(1 - dockMix, isMobileViewport() ? 2.4 : 2.15)
          const flightArc = Math.sin(dockMix * Math.PI)

          const targetCornerHover = !isFocusZoom && dockMix > 0.65 && st.cornerHovered ? 1 : 0
          const cornerHoverDiff = Math.abs(targetCornerHover - currentCornerHover)
          if (cornerHoverDiff > 0.0005) {
            currentCornerHover += (targetCornerHover - currentCornerHover) * expDamp(11.5, dt)
          } else {
            currentCornerHover = targetCornerHover
          }

          // Keep model behind Hero/About content while exiting; lift cleanly above corner space once shrunk
          if (stageOverlayRef.current) {
            const desiredZ = isFocusZoom
              ? "105"
              : dockMix > 0.32
                ? "88"
                : "2"
            if (stageOverlayRef.current.style.zIndex !== desiredZ) {
              stageOverlayRef.current.style.zIndex = desiredZ
            }
          }

          // Balanced deep-contrast studio lighting when shrunk to corner (zero blown-out specular glare!)
          scene.environmentIntensity = lerp(0.94, 0.84, dockMix)
          keyLight.intensity = lerp(2.2, 1.9, dockMix)
          rimLight.intensity = lerp(2.25, 1.7, dockMix)
          pointerLight.intensity = lerp(1.4, 0.15, dockMix)
          renderer.toneMappingExposure = lerp(1.22, 1.06, dockMix)

          const targetZoom = isFocusZoom
            ? isMobileViewport()
              ? 1.5
              : 1.46
            : isInspectingLcd
              ? isMobileViewport()
                ? 1.1
                : 1.08
              : 1.0

          const vFovRad = THREE.MathUtils.degToRad(camera.fov)
          const camZ = baseCamDist / currentCamZoom
          const visH = 2 * camZ * Math.tan(vFovRad / 2)
          const visW = visH * (viewportW / Math.max(viewportH, 1))
          const pxPerUnit = viewportH / Math.max(visH, 0.001)

          const activePose = CORNER_POSE[shownModel ?? st.activeModel]

          const slotMin = Math.max(
            210,
            Math.min(heroSlotMetrics.width, heroSlotMetrics.height),
          )
          const heroScale = Math.max(
            0.38,
            Math.min(1.25, slotMin / (2 * STAGE_BOUNDING_RADIUS * 1.07) / pxPerUnit),
          )
          const cornerTargetPx =
            cornerMetrics.size * 0.9 * activePose.scale * (1 + currentCornerHover * 0.12)
          const cornerScale = Math.max(
            0.05,
            cornerTargetPx / (2 * STAGE_BOUNDING_RADIUS) / pxPerUnit,
          )

          // Graceful outward Bézier sweep cleanly down the open right margin into the bottom-right corner
          const p0x = heroSlotMetrics.cx
          const p0y = heroSlotMetrics.cy
          const p2x = cornerMetrics.cx
          const p2y = cornerMetrics.cy
          const p1x = Math.min(viewportW - 28, Math.max(p0x, p2x) + (isMobileViewport() ? 18 : 26))
          const p1y = lerp(p0y, p2y, 0.62)
          const u = 1 - dockMix
          const targetPx = u * u * p0x + 2 * u * dockMix * p1x + dockMix * dockMix * p2x
          const targetPy = u * u * p0y + 2 * u * dockMix * p1y + dockMix * dockMix * p2y

          const glideWorldX = ((targetPx / Math.max(viewportW, 1)) * 2 - 1) * (visW * 0.5)
          const glideWorldY = (1 - (targetPy / Math.max(viewportH, 1)) * 2) * (visH * 0.5)
          const glideScale = lerp(heroScale, cornerScale, scaleMix)

          const theaterOffX = isMobileViewport() ? 0 : 0.02
          const theaterOffY = isMobileViewport() ? 0.02 : 0.03
          const heroInspectOffX = isInspectingLcd && !isFocusZoom ? 0.03 : 0
          const heroInspectOffY = isInspectingLcd && !isFocusZoom ? 0.08 : 0

          const targetOffX = lerp(glideWorldX + heroInspectOffX, theaterOffX, currentTheaterMix)
          const targetOffY = lerp(glideWorldY + heroInspectOffY, theaterOffY, currentTheaterMix)
          const targetRigScale = lerp(glideScale, 1.0, currentTheaterMix)
          const targetShadowOp = lerp(0.78 * (1 - scaleMix), 0, currentTheaterMix)

          // Snap immediately on first frame so the model starts cleanly inside Hero's slot with zero slide-in drift
          if (!initializedPose) {
            initializedPose = true
            currentOffsetX = targetOffX
            currentOffsetY = targetOffY
            currentRigScale = targetRigScale
          }

          const zoomK = expDamp(10.5, dt)
          const zoomDiff =
            Math.abs(targetZoom - currentCamZoom) +
            Math.abs(targetOffX - currentOffsetX) +
            Math.abs(targetOffY - currentOffsetY) +
            Math.abs(targetRigScale - currentRigScale)

          if (zoomDiff > 0.0004) {
            currentCamZoom += (targetZoom - currentCamZoom) * zoomK
            currentOffsetX += (targetOffX - currentOffsetX) * zoomK
            currentOffsetY += (targetOffY - currentOffsetY) * zoomK
            currentRigScale += (targetRigScale - currentRigScale) * zoomK
            const activeDist = baseCamDist / currentCamZoom
            const camY =
              currentTheaterMix < 0.02
                ? activeDist * 0.06 * (1 - dockMix)
                : activeDist * 0.14 * Math.max(0.12, 1 - (currentCamZoom - 1) * 1.4)
            camera.position.set(0, camY, activeDist)
            camera.lookAt(0, 0, 0)
          }

          ;(shadowPlane.material as import("three").MeshBasicMaterial).opacity = targetShadowOp

          const activeEntry = shownModel ? loadedModels.get(shownModel) : undefined
          if (activeEntry) {
            const settleK = expDamp(10.5, dt)
            transitionScale += (1 - transitionScale) * settleK
            transitionLift += (0 - transitionLift) * settleK
            activeEntry.group.scale.setScalar(transitionScale)
            activeEntry.group.position.y = transitionLift
          }

          let swayOffsetY = 0
          if (!dragging) {
            const inertiaDecay = Math.exp(-5.4 * dt)
            targetRotY += velY * dt
            targetRotX = Math.max(-0.55, Math.min(0.95, targetRotX + velX * dt))
            velY *= inertiaDecay
            velX *= inertiaDecay
            if (shouldAnimate && !isInspectingLcd) {
              swayOffsetY =
                dockMix > 0.5
                  ? Math.sin(elapsed * 0.85) * 0.28
                  : Math.sin(elapsed * 0.62) * 0.17
            }
          }

          // Smoothly blend Hero's interactive rotation into the clean floating corner pose on landing
          const smoothK = expDamp(isInspectingLcd ? 11.5 : 9.5, dt)
          const pScale =
            isFocusZoom || dockMix > 0.25
              ? 0
              : isInspectingLcd
                ? 0.25
                : 1
          const flightYaw = lerp(
            flightArc * (st.reducedMotion ? 0.12 : 0.68),
            0,
            currentTheaterMix,
          )
          const flightBank = lerp(
            flightArc * (st.reducedMotion ? 0 : -0.12),
            0,
            currentTheaterMix,
          )

          // Cancel off-axis corner perspective skew so the floating miniature reads square-on and razor-sharp
          const cornerCompYaw = Math.atan2(currentOffsetX, Math.max(camZ, 0.5)) * dockMix
          const cornerCompPitch =
            Math.atan2(currentOffsetY - camera.position.y, Math.max(camZ, 0.5)) * dockMix

          const baseGoalX = lerp(targetRotX, activePose.x - currentCornerHover * 0.08, dockMix)
          const baseGoalY = lerp(targetRotY, activePose.y + currentCornerHover * 0.26, dockMix)
          const baseGoalZ = lerp(0, activePose.z, dockMix)

          const goalRotX = baseGoalX + cornerCompPitch - parallaxY * 0.075 * pScale
          const goalRotY =
            baseGoalY - cornerCompYaw + flightYaw + swayOffsetY + parallaxX * 0.13 * pScale
          const goalRotZ = baseGoalZ + flightBank

          currentRotX += (goalRotX - currentRotX) * smoothK
          currentRotY += (goalRotY - currentRotY) * smoothK
          currentRotZ += (goalRotZ - currentRotZ) * smoothK

          rig.rotation.x = currentRotX
          rig.rotation.y = currentRotY
          rig.rotation.z = currentRotZ
          rig.scale.setScalar(currentRigScale)
          rig.position.x = currentOffsetX
          rig.position.y =
            currentOffsetY +
            (shouldAnimate && !isInspectingLcd
              ? Math.sin(elapsed * 1.25) * lerp(0.032, 0.012, dockMix)
              : 0)

          pointerLight.position.x +=
            (1.4 + parallaxX * 2.2 - pointerLight.position.x) * smoothK
          pointerLight.position.y +=
            (2.0 + parallaxY * 1.5 - pointerLight.position.y) * smoothK

          let activePulse =
            Math.abs(1 - transitionScale) +
            Math.abs(transitionLift) +
            zoomDiff +
            scrollDiff +
            theaterDiff +
            cornerHoverDiff +
            Math.abs(goalRotY - currentRotY) +
            Math.abs(goalRotX - currentRotX) +
            Math.abs(goalRotZ - currentRotZ) +
            Math.abs(velX) +
            Math.abs(velY) +
            Math.abs(rimLight.color.r - targetRimColor.r) +
            Math.abs(rimLight.color.g - targetRimColor.g)

          const p = st.pulse
          p.codeBuildPulse = Math.max(0, p.codeBuildPulse - dt * 0.52)
          p.auditScanPulse = Math.max(0, p.auditScanPulse - dt * 0.72)
          p.cameraShutterPulse = Math.max(0, p.cameraShutterPulse - dt * 2.2)
          // Physically scale local PointLights by rigScale^2 so shrinking 8x never causes 64x inverse-square glare
          p.lightScale = Math.min(1, currentRigScale * currentRigScale)

          if (p.playingInstrument) {
            p.audioLevels = sampleInstrumentAudioLevels(p.playingInstrument)
            const pb = getInstrumentPlaybackState(p.playingInstrument)
            p.choreography = pb.playing
              ? sampleChoreography(
                  p.playingInstrument,
                  pb.currentTime,
                  pb.duration,
                  p.audioLevels,
                )
              : IDLE_CHOREOGRAPHY
            activePulse += 1
          } else {
            p.audioLevels = ZERO_AUDIO_LEVELS
            p.choreography = IDLE_CHOREOGRAPHY
          }

          if (activeEntry) {
            activePulse += activeEntry.update(dt, elapsed, now, shouldAnimate, p)
          }

          // Full 60/120 FPS at Hero, during scroll glides, hover, live instrument playback, or Theater Focus;
          // gentle ~30 FPS battery-saving cadence while resting quietly in the bottom-right corner.
          const isQuietlyDocked =
            dockMix > 0.98 &&
            !isInspectingLcd &&
            cornerHoverDiff < 0.0005 &&
            scrollDiff < 0.0005 &&
            zoomDiff < 0.0005 &&
            !dragging
          const continuousAmbientMotion = shouldAnimate && !isInspectingLcd
          if (isQuietlyDocked && renderedStatic && activePulse <= 0.02) {
            if (now - lastDockedRender >= 32) {
              renderer.render(scene, camera)
              lastDockedRender = now
            }
          } else if (
            continuousAmbientMotion ||
            !renderedStatic ||
            dragging ||
            activePulse > 0.0008
          ) {
            renderer.render(scene, camera)
            renderedStatic = true
            lastDockedRender = now
          }
        }

        renderer.render(scene, camera)
        setWebglReady(true)
        rafId = window.requestAnimationFrame(animate)

        cleanup = () => {
          engineRef.current.requestModel = null
          engineRef.current.updateSonyLcd = null
          window.cancelAnimationFrame(rafId)
          resizeObserver.disconnect()
          document.removeEventListener("visibilitychange", onVisibility)
          renderer.domElement.removeEventListener("pointerdown", onPointerDown)
          heroHitEl?.removeEventListener("pointerdown", onPointerDown)
          window.removeEventListener("pointermove", onPointerMove)
          window.removeEventListener("pointerup", onPointerUp)
          window.removeEventListener("resize", onWindowResize)
          deckEl?.removeEventListener("scroll", onDeckScroll)
          renderer.domElement.removeEventListener("pointerleave", onPointerLeave)
          heroHitEl?.removeEventListener("pointerleave", onPointerLeave)

          loadedModels.forEach(({ group }) => {
            group.traverse((obj) => {
              const mesh = obj as import("three").Mesh
              if (!mesh.isMesh) return
              mesh.geometry?.dispose()
              const mats = Array.isArray(mesh.material)
                ? mesh.material
                : [mesh.material]
              mats.forEach((m) => {
                if (!m) return
                const std = m as import("three").MeshStandardMaterial
                std.map?.dispose()
                std.normalMap?.dispose()
                std.roughnessMap?.dispose()
                std.metalnessMap?.dispose()
                std.emissiveMap?.dispose()
                m.dispose()
              })
            })
          })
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
        if (!disposed) {
          setModelLoading(false)
          setWebglFailed(true)
        }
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

  const isTheaterFocus = cameraFocusZoom && activeModel === "camera"
  const isCornerFloating = activeSection !== "hero" && !isTheaterFocus && !webglFailed

  return (
    <div className={cn("relative flex h-full w-full flex-col", className)}>
      {/* Soft blurred dark backdrop behind the zoomed 3D Sony during "View photo" focus */}
      {isTheaterFocus && (
        <div
          aria-hidden="true"
          onClick={closeCameraInspect}
          className="fixed inset-0 z-[104] bg-[#08080c]/74 backdrop-blur-md transition-opacity duration-300"
        />
      )}

      {/* Hero Stage Anchor Slot (always stays in Hero layout flow!) */}
      <div ref={slotRef} className="relative min-h-0 flex-1">
        {/* Dynamic Studio Light Pool inside Hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <div
            className="h-full w-full transition-[background] duration-500 ease-out"
            style={{
              background: `radial-gradient(closest-side, ${modeGlowRgba} 0%, transparent 100%)`,
            }}
          />
        </div>

        {/* Subtle loading indicator while an on-demand GLB model streams in */}
        {!webglFailed && modelLoading && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
          >
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-accent/20 border-t-accent" />
          </div>
        )}

        {/* Hero-only interactive drag/click hit area (keeps all Hero buttons & touch vertical scroll 100% responsive) */}
        <div
          ref={heroHitRef}
          aria-hidden="true"
          style={{ touchAction: "pan-y" }}
          className={cn(
            "absolute inset-0 z-10 select-none",
            !isTheaterFocus && !webglFailed ? "block" : "hidden",
            isDragging ? "cursor-grabbing" : "cursor-grab",
          )}
        />

        {/* Single Persistent Full-Viewport WebGL Stage (Desktop + Mobile):
            - Hero: z-[2] (behind Hero buttons & chrome)
            - Scrolled down: z-[88] pointer-events-none (borderless miniature 3D model floating cleanly in bottom-right corner)
            - Theater Focus ("View photo"): z-[105] pointer-events-auto above blur backdrop */}
        <div
          ref={stageOverlayRef}
          className={cn(
            "fixed inset-0",
            isTheaterFocus
              ? "z-[105] flex items-center justify-center"
              : "pointer-events-none z-[2]",
          )}
        >
          {!webglFailed ? (
            <div
              ref={hostRef}
              role="img"
              aria-label={
                isVi
                  ? `Mô hình 3D tương tác: ${activeModel}`
                  : `Interactive 3D model: ${activeModel}`
              }
              className={cn(
                "h-full w-full select-none transition-opacity duration-400",
                webglReady ? "opacity-100" : "opacity-0",
                isTheaterFocus && (isDragging ? "cursor-grabbing" : "cursor-grab"),
              )}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
              {isVi ? "Trình duyệt không hỗ trợ WebGL 3D." : "WebGL 3D unavailable."}
            </div>
          )}
        </div>

        {/* Borderless, transparent Back-to-Top hit region aligned directly over the bottom-right floating 3D miniature */}
        {!webglFailed && !isTheaterFocus && (
          <button
            ref={cornerHitRef}
            type="button"
            onClick={() => {
              engineRef.current.cornerHovered = false
              scrollToSection("hero")
            }}
            onMouseEnter={() => {
              engineRef.current.cornerHovered = true
            }}
            onMouseLeave={() => {
              engineRef.current.cornerHovered = false
            }}
            onFocus={() => {
              engineRef.current.cornerHovered = true
            }}
            onBlur={() => {
              engineRef.current.cornerHovered = false
            }}
            aria-label={isVi ? "Lên đầu trang" : "Back to top"}
            title={isVi ? "Lên đầu trang" : "Back to top"}
            tabIndex={isCornerFloating ? 0 : -1}
            className={cn(
              "group fixed right-3 bottom-2 z-[89] h-[60px] w-[60px] cursor-pointer rounded-full border-0 bg-transparent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60 md:right-5 md:bottom-4 md:h-[84px] md:w-[84px]",
              isCornerFloating ? "pointer-events-auto" : "pointer-events-none",
            )}
          >
            <span className="pointer-events-none absolute -top-7 right-0 hidden items-center gap-1 rounded-md border border-white/10 bg-[#18181d]/95 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-foreground opacity-0 backdrop-blur-md transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 md:inline-flex">
              <ArrowUp className="h-3 w-3 text-accent" strokeWidth={2.2} aria-hidden="true" />
              <span>{isVi ? "Lên đầu trang" : "Back to top"}</span>
            </span>
          </button>
        )}

        {/* Top-right X Close button & clean photo switcher while in Theater Focus zoom */}
        {isTheaterFocus && (
          <>
            <button
              type="button"
              onClick={closeCameraInspect}
              aria-label={isVi ? "Đóng chế độ xem ảnh" : "Exit photo view"}
              title={isVi ? "Đóng (Esc)" : "Close (Esc)"}
              className="fixed top-5 right-5 z-[106] flex h-10 w-10 items-center justify-center rounded-full border border-white/18 bg-[#141418]/92 text-foreground/90 backdrop-blur-xl transition-colors hover:border-white/35 hover:bg-white/15 hover:text-foreground"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>

            {activeShotMeta && (
              <div className="fixed bottom-5 left-1/2 z-[106] flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/14 bg-[#141418]/92 p-1 shadow-[0_12px_36px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:bottom-6">
                {activeShotMeta.total > 1 && (
                  <button
                    type="button"
                    onClick={() => stepCameraShot("prev", true)}
                    aria-label={isVi ? "Ảnh trước" : "Previous photo"}
                    title={isVi ? "Ảnh trước (←)" : "Previous (←)"}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-foreground/75 transition-colors hover:bg-white/10 hover:text-accent active:scale-95"
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={2} />
                  </button>
                )}

                <div className="flex items-center gap-2 px-2.5">
                  <span className="max-w-[52vw] truncate text-xs font-medium text-foreground sm:max-w-[260px]">
                    {activeShotMeta.title}
                  </span>
                  <span className="font-mono text-[11px] text-accent tabular-nums">
                    {activeShotMeta.seen}/{activeShotMeta.total}
                  </span>
                </div>

                {activeShotMeta.total > 1 && (
                  <button
                    type="button"
                    onClick={() => stepCameraShot("next", true)}
                    aria-label={isVi ? "Ảnh tiếp theo" : "Next photo"}
                    title={isVi ? "Ảnh tiếp theo (→)" : "Next (→)"}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-foreground/75 transition-colors hover:bg-white/10 hover:text-accent active:scale-95"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={2} />
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {/* Compact 3D Sony LCD Control ("View photo" + "X") OR Live Playing Instrument Pill OR Feedback Badge */}
        {!webglFailed &&
        !isTheaterFocus &&
        cameraInspecting &&
        activeModel === "camera" ? (
          <div className="absolute bottom-1 left-1 z-20 flex items-center gap-1.5 sm:bottom-2 sm:left-2">
            <button
              type="button"
              onClick={openCameraFocusZoom}
              aria-label={isVi ? "Phóng to xem rõ ảnh trên máy ảnh 3D" : "Zoom in to view photo"}
              className="inline-flex h-7 items-center gap-1.5 rounded-full border border-accent/45 bg-[#141418]/92 px-3 text-[11px] font-medium text-foreground backdrop-blur-md transition-colors hover:border-accent/80 hover:bg-accent/15 sm:h-8 sm:text-xs"
            >
              <Maximize2 className="h-3.5 w-3.5 text-accent" strokeWidth={1.85} />
              <span>{isVi ? "Xem ảnh" : "View photo"}</span>
              {activeShotMeta && (
                <span className="font-mono text-[10px] text-accent tabular-nums">
                  {activeShotMeta.seen}/{activeShotMeta.total}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={closeCameraInspect}
              aria-label={isVi ? "Quay lại mặt trước máy ảnh" : "Close preview"}
              title={isVi ? "Đóng (Esc)" : "Close (Esc)"}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-[#141418]/92 text-muted-foreground backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/10 hover:text-foreground sm:h-8 sm:w-8"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>
        ) : !webglFailed && !isTheaterFocus && playingInstrument ? (
          <div className="absolute bottom-1 left-1 z-20 sm:bottom-2 sm:left-2">
            <button
              type="button"
              onClick={() => triggerModelAction(playingInstrument)}
              aria-label={isVi ? "Dừng phát nhạc cụ" : "Stop instrument audio"}
              className="inline-flex items-center gap-1.5 rounded-md border border-accent/45 bg-[#141418]/92 px-2.5 py-1 font-mono text-[10px] font-medium text-accent backdrop-blur-md transition-colors hover:border-accent/75 hover:bg-accent/15 sm:text-[11px]"
            >
              <span className="inline-flex h-2.5 items-end gap-[2px]" aria-hidden="true">
                <span className="w-[2px] animate-pulse rounded-full bg-accent h-2.5" />
                <span className="w-[2px] animate-pulse rounded-full bg-accent h-1.5 [animation-delay:150ms]" />
                <span className="w-[2px] animate-pulse rounded-full bg-accent h-2 [animation-delay:300ms]" />
              </span>
              <span>
                {isVi
                  ? INSTRUMENT_LABELS[playingInstrument].vi
                  : INSTRUMENT_LABELS[playingInstrument].en}
              </span>
            </button>
          </div>
        ) : !webglFailed && !isTheaterFocus && feedbackBadge ? (
          <div className="pointer-events-none absolute bottom-1 left-1 z-20 sm:bottom-2 sm:left-2">
            <span className="inline-flex items-center rounded-md border border-accent/40 bg-[#141418]/90 px-2 py-0.5 font-mono text-[10px] font-medium text-accent backdrop-blur-md sm:text-[11px]">
              {feedbackBadge}
            </span>
          </div>
        ) : null}

        {/* Bottom-right compact controls: hidden during Theater Focus so the zoomed 3D camera stays spotless */}
        {!webglFailed && !isTheaterFocus && (
          <div className="absolute bottom-1 right-1 z-20 flex items-center gap-1 sm:bottom-2 sm:right-2 sm:gap-1.5">
            {hasMultipleModels && (
              <button
                type="button"
                onMouseEnter={() => {
                  const idx = modeModels.indexOf(activeModel)
                  const upcoming = modeModels[(idx + 1) % modeModels.length]
                  if (upcoming) prefetchHeroModel(upcoming)
                }}
                onFocus={() => {
                  const idx = modeModels.indexOf(activeModel)
                  const upcoming = modeModels[(idx + 1) % modeModels.length]
                  if (upcoming) prefetchHeroModel(upcoming)
                }}
                onClick={() => {
                  stopInstrumentTrack(true)
                  engineRef.current.pulse.playingInstrument = null
                  setPlayingInstrument(null)
                  nextModel()
                }}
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
