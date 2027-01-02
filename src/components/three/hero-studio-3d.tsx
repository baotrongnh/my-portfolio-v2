"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ChevronRight, Pause, Play, RotateCcw } from "lucide-react"
import { useReducedMotion } from "motion/react"
import {
  HERO_3D_READY_EVENT,
  SPLASH_DRAW_COMPLETE_EVENT,
} from "@/components/layout/splash-screen"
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
  getInstrumentPlaybackState,
  GLOBAL_MUTE_EVENT,
  playCameraShutter,
  playInstrumentTrack,
  playSoftPulseTone,
  preloadInstrumentTrack,
  sampleInstrumentAudioLevels,
  stopInstrumentTrack,
  type InstrumentModelId,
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

const SONY_CREATIVE_LOOKS = [
  "SONY α7 IV · FL · 1/250s · f/1.8",
  "SONY α7 IV · IN · 1/125s · f/2.0",
  "SONY α7 IV · BW · 1/500s · f/1.4",
  "SONY α7 IV · S-Log3 · 4K 60p",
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

// Framerate-independent exponential smoothing (identical feel across 60Hz / 120Hz / 144Hz)
const expDamp = (lambda: number, dt: number) => 1 - Math.exp(-lambda * dt)

interface HeroStudio3DProps {
  locale: string
  isActiveSection?: boolean
  className?: string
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
  const [modelLoading, setModelLoading] = useState(true)
  const [webglFailed, setWebglFailed] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [feedbackBadge, setFeedbackBadge] = useState<string | null>(null)
  const [playingInstrument, setPlayingInstrument] =
    useState<InstrumentModelId | null>(null)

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
    reducedMotion: boolean
    resetRequested: boolean
    pulse: StudioPulseState
    triggerModelAction: ((model: HeroModelId) => void) | null
    requestModel: ((model: HeroModelId) => void) | null
  }>({
    mode: "tech",
    activeModel: "laptop",
    paused: false,
    isActiveSection: true,
    reducedMotion: Boolean(prefersReducedMotion),
    resetRequested: false,
    pulse: {
      codeBuildPulse: 0,
      auditScanPulse: 0,
      cameraShutterPulse: 0,
      playingInstrument: null,
      audioLevels: { overall: 0, bass: 0, mid: 0, treble: 0 },
      choreography: IDLE_CHOREOGRAPHY,
    },
    triggerModelAction: null,
    requestModel: null,
  })

  // Keep engine synced & stop instrument playback (resuming BGM) on mode change
  useEffect(() => {
    engineRef.current.mode = mode
    stopInstrumentTrack(true)
    engineRef.current.pulse.playingInstrument = null
    setPlayingInstrument(null)
  }, [mode])

  // Stop instrument playback (resuming BGM) whenever user switches to another model,
  // and pre-buffer + auto-trim the newly viewed musical instrument for instant click start.
  useEffect(() => {
    engineRef.current.activeModel = activeModel
    stopInstrumentTrack(true)
    engineRef.current.pulse.playingInstrument = null
    setPlayingInstrument(null)
    setFeedbackBadge(null)
    engineRef.current.requestModel?.(activeModel)
    if (isInstrumentModel(activeModel)) {
      preloadInstrumentTrack(activeModel)
    }
  }, [activeModel])

  useEffect(() => {
    engineRef.current.paused = paused
  }, [paused])

  // If user scrolls away from Hero while an instrument track is playing, stop it & resume BGM
  useEffect(() => {
    engineRef.current.isActiveSection = isActiveSection
    if (!isActiveSection && engineRef.current.pulse.playingInstrument) {
      stopInstrumentTrack(true)
      engineRef.current.pulse.playingInstrument = null
      setPlayingInstrument(null)
    }
  }, [isActiveSection])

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
        p.cameraShutterPulse = 1
        playCameraShutter(0.16)
        const look =
          SONY_CREATIVE_LOOKS[
            cameraProfileIdxRef.current % SONY_CREATIVE_LOOKS.length
          ]
        cameraProfileIdxRef.current += 1
        showBadge(look, 2200)
      }
    },
    [showBadge],
  )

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
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio || 1, isMobileViewport() ? 1.75 : 2),
        )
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

        const updateCamera = (w: number, h: number) => {
          const aspect = w / Math.max(h, 1)
          camera.aspect = aspect
          const vFovRad = THREE.MathUtils.degToRad(camera.fov)
          const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect)
          const limitingHalfFov = Math.min(vFovRad, hFovRad) / 2
          const requiredDist =
            (STAGE_BOUNDING_RADIUS / Math.sin(limitingHalfFov)) * 1.07
          const dist = Math.max(5.2, Math.min(requiredDist, 14.0))
          camera.position.set(0, dist * 0.14, dist)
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
          velX = 0
          velY = 0
          renderedStatic = false
          setModelLoading(false)
          renderer.render(scene, camera)
          window.dispatchEvent(new Event(HERO_3D_READY_EVENT))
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
        ensureModelLoaded(engineRef.current.activeModel)

        const raycaster = new THREE.Raycaster()
        const pointerNdc = new THREE.Vector2(99, 99)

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
          targetRotX = Math.max(-0.55, Math.min(0.95, targetRotX + dy * 0.0065))
          velY = dx * 0.16
          velX = dy * 0.1
        }

        const onPointerUp = (e: PointerEvent) => {
          if (!dragging) return
          dragging = false
          setIsDragging(false)
          renderer.domElement.releasePointerCapture?.(e.pointerId)

          if (
            pointerMoved < 8 &&
            shownModel &&
            shownModel === engineRef.current.activeModel
          ) {
            updatePointerNdc(e.clientX, e.clientY)
            const current = loadedModels.get(shownModel)
            if (current) {
              raycaster.setFromCamera(pointerNdc, camera)
              raycaster.intersectObjects(current.pickMeshes, false)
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
            Math.min(window.devicePixelRatio || 1, isMobileViewport() ? 1.75 : 2),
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

        const animate = (now: number) => {
          if (disposed) return
          rafId = window.requestAnimationFrame(animate)

          const dt = Math.min((now - lastTime) / 1000, 0.05)
          lastTime = now

          const st = engineRef.current
          if (docHidden || (!inViewport && !st.isActiveSection)) return

          const splashActive =
            document.documentElement.getAttribute("data-splash-active") === "true"
          if (splashActive && renderedStatic) return

          const modeColors = MODE_ACCENT_HEX[st.mode]
          targetRimColor.setHex(modeColors.accent)
          targetPointerColor.setHex(modeColors.light)
          const colorK = expDamp(6.0, dt)
          rimLight.color.lerp(targetRimColor, colorK)
          pointerLight.color.lerp(targetPointerColor, colorK)

          if (st.resetRequested && shownModel) {
            targetRotX = REST_ROTATION[shownModel].x
            targetRotY = REST_ROTATION[shownModel].y
            velX = 0
            velY = 0
            st.resetRequested = false
          }

          const shouldAnimate = !st.paused && !st.reducedMotion && !splashActive
          if (shouldAnimate) elapsed += dt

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
            if (shouldAnimate) {
              swayOffsetY = Math.sin(elapsed * 0.62) * 0.17
            }
          }

          const smoothK = expDamp(9.5, dt)
          currentRotX += (targetRotX - parallaxY * 0.075 - currentRotX) * smoothK
          currentRotY +=
            (targetRotY + swayOffsetY + parallaxX * 0.13 - currentRotY) * smoothK

          rig.rotation.x = currentRotX
          rig.rotation.y = currentRotY
          rig.position.y = shouldAnimate ? Math.sin(elapsed * 1.1) * 0.032 : 0

          pointerLight.position.x +=
            (1.4 + parallaxX * 2.2 - pointerLight.position.x) * smoothK
          pointerLight.position.y +=
            (2.0 + parallaxY * 1.5 - pointerLight.position.y) * smoothK

          let activePulse =
            Math.abs(1 - transitionScale) +
            Math.abs(transitionLift) +
            Math.abs(rimLight.color.r - targetRimColor.r) +
            Math.abs(rimLight.color.g - targetRimColor.g)

          const p = st.pulse
          p.codeBuildPulse = Math.max(0, p.codeBuildPulse - dt * 0.52)
          p.auditScanPulse = Math.max(0, p.auditScanPulse - dt * 0.72)
          p.cameraShutterPulse = Math.max(0, p.cameraShutterPulse - dt * 2.2)

          // Sample real-time FFT audio energy + exact currentTime musical choreography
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
            p.audioLevels = { overall: 0, bass: 0, mid: 0, treble: 0 }
            p.choreography = IDLE_CHOREOGRAPHY
          }

          if (activeEntry) {
            activePulse += activeEntry.update(dt, elapsed, now, shouldAnimate, p)
          }

          if (shouldAnimate || !renderedStatic || dragging || activePulse > 0.002) {
            renderer.render(scene, camera)
            renderedStatic = true
          }
        }

        renderer.render(scene, camera)
        setWebglReady(true)
        rafId = window.requestAnimationFrame(animate)

        cleanup = () => {
          engineRef.current.requestModel = null
          window.cancelAnimationFrame(rafId)
          resizeObserver.disconnect()
          io.disconnect()
          document.removeEventListener("visibilitychange", onVisibility)
          renderer.domElement.removeEventListener("pointerdown", onPointerDown)
          window.removeEventListener("pointermove", onPointerMove)
          window.removeEventListener("pointerup", onPointerUp)
          renderer.domElement.removeEventListener("pointerleave", onPointerLeave)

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

  return (
    <div className={cn("relative flex h-full w-full flex-col", className)}>
      <div className="relative min-h-0 flex-1">
        {/* Dynamic Studio Light Pool */}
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

        {/* Live playing indicator pill (click to stop) OR temporary interaction feedback badge */}
        {!webglFailed && playingInstrument ? (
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
        ) : !webglFailed && feedbackBadge ? (
          <div className="pointer-events-none absolute bottom-1 left-1 z-20 sm:bottom-2 sm:left-2">
            <span className="inline-flex items-center rounded-md border border-accent/40 bg-[#141418]/90 px-2 py-0.5 font-mono text-[10px] font-medium text-accent backdrop-blur-md sm:text-[11px]">
              {feedbackBadge}
            </span>
          </div>
        ) : null}

        {/* Bottom-right compact controls: Next Model Arrow next to Pause & Reset */}
        {!webglFailed && (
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
