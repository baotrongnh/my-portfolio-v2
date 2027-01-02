import type { HeroModelId } from "@/components/providers/hero-mode-provider"
import {
  preloadChoreography,
  type ChoreographyFrame,
} from "@/lib/instrument-choreography"
import type { InstrumentModelId, LiveAudioLevels } from "@/lib/studio-audio"
import {
  createMacBookScreenTexture,
  createSonyLcdController,
  createThinkPadExcelTexture,
  type SonyLcdController,
} from "./studio-textures"

const MODEL_GLB_URLS: Record<HeroModelId, readonly string[]> = {
  laptop: ["/models/macbook.glb"],
  audit: ["/models/thinkpad.glb?v=2"],
  piano: ["/models/piano.glb"],
  guitar: ["/models/guitar.glb"],
  flute: ["/models/flute.glb"],
  violin: ["/models/violin.glb", "/models/violin-bow.glb"],
  camera: ["/models/sony.glb?v=3"],
}

// Deduplicated in-memory GLB ArrayBuffer cache so each asset downloads at most once
const glbBufferCache = new Map<string, Promise<ArrayBuffer>>()

/**
 * Prefetches a GLB file over the network thread into RAM without touching WebGL or the main thread.
 * Safe to invoke during the splash animation, on idle, or on hover/focus of mode/model switches.
 */
function prefetchGlb(url: string): Promise<ArrayBuffer> {
  const cached = glbBufferCache.get(url)
  if (cached) return cached

  const promise = fetch(url, { credentials: "same-origin" })
    .then((res) => {
      if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`)
      return res.arrayBuffer()
    })
    .catch((err) => {
      glbBufferCache.delete(url)
      throw err
    })

  glbBufferCache.set(url, promise)
  return promise
}

/**
 * Predictively warms the network/RAM cache for a hero 3D model (and music choreography when applicable).
 */
export function prefetchHeroModel(modelId: HeroModelId): void {
  if (typeof window === "undefined") return
  MODEL_GLB_URLS[modelId].forEach((url) => {
    void prefetchGlb(url).catch(() => {})
  })
  if (
    modelId === "piano" ||
    modelId === "guitar" ||
    modelId === "flute" ||
    modelId === "violin"
  ) {
    preloadChoreography()
  }
}

export interface StudioBuildContext {
  THREE: typeof import("three")
  maxAnisotropy: number
  trackGeo: <T extends import("three").BufferGeometry>(g: T) => T
  trackMat: <T extends import("three").Material>(m: T) => T
  trackTex: <T extends import("three").Texture>(t: T) => T
}

export interface StudioPulseState {
  codeBuildPulse: number
  auditScanPulse: number
  cameraShutterPulse: number
  lightScale: number
  playingInstrument: InstrumentModelId | null
  audioLevels: LiveAudioLevels
  choreography: ChoreographyFrame
}

export interface LoadedStudioModel {
  group: import("three").Group
  pickMeshes: Array<import("three").Object3D>
  shadowY: number
  sonyLcd?: SonyLcdController
  update: (
    dt: number,
    elapsed: number,
    now: number,
    shouldAnimate: boolean,
    pulse: StudioPulseState,
  ) => number
}

/**
 * Centers any 3D object at (0, 0, 0) and scales it uniformly using a fast
 * sampled tight vertex bounding sphere (< 0.4ms even on 130k-tri meshes),
 * ensuring generous framing without edge clipping on 360-degree orbits.
 */
function normalizeModelToStage(
  THREE: typeof import("three"),
  content: import("three").Object3D,
  targetRadius: number,
): { wrapper: import("three").Group; shadowY: number } {
  const wrapper = new THREE.Group()
  wrapper.add(content)
  wrapper.updateMatrixWorld(true)

  const box = new THREE.Box3().setFromObject(content)
  const center = box.getCenter(new THREE.Vector3())

  let maxDistSq = 0
  const v = new THREE.Vector3()
  content.traverse((obj) => {
    const mesh = obj as import("three").Mesh
    if (!mesh.isMesh || !mesh.geometry) return
    const pos = mesh.geometry.getAttribute("position")
    if (!pos) return
    const stride = Math.max(1, Math.floor(pos.count / 2400))
    for (let i = 0; i < pos.count; i += stride) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      const dSq = v.distanceToSquared(center)
      if (dSq > maxDistSq) maxDistSq = dSq
    }
  })

  const fallbackRadius = box.getBoundingSphere(new THREE.Sphere()).radius
  const radius = Math.max(
    maxDistSq > 0 ? Math.sqrt(maxDistSq) : fallbackRadius,
    0.001,
  )
  const scale = targetRadius / radius

  content.position.sub(center)
  const inner = new THREE.Group()
  inner.add(content)
  inner.scale.setScalar(scale)

  wrapper.clear()
  wrapper.add(inner)
  wrapper.updateMatrixWorld(true)

  const finalBox = new THREE.Box3().setFromObject(wrapper)
  // Always keep floor shadow strictly below the model's lowest vertex (even for tall upright instruments)
  const shadowY = finalBox.min.y - 0.22
  return { wrapper, shadowY }
}

function collectPickMeshes(
  root: import("three").Object3D,
  action: string,
): Array<import("three").Object3D> {
  const list: Array<import("three").Object3D> = []
  root.traverse((obj) => {
    const mesh = obj as import("three").Mesh
    if (mesh.isMesh) {
      mesh.userData.action = action
      list.push(mesh)
    }
  })
  return list
}

function enhanceGlbMaterials(
  scene: import("three").Object3D,
  envIntensity = 1.0,
  maxAnisotropy = 4,
) {
  const seen = new Set<import("three").Material>()
  scene.traverse((obj) => {
    const mesh = obj as import("three").Mesh
    if (!mesh.isMesh) return
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    mats.forEach((m) => {
      if (!m || seen.has(m)) return
      seen.add(m)
      if ("envMapIntensity" in m) {
        const std = m as import("three").MeshStandardMaterial
        std.envMapIntensity = envIntensity
        const maps = [
          std.map,
          std.normalMap,
          std.roughnessMap,
          std.metalnessMap,
          std.emissiveMap,
        ]
        maps.forEach((tex) => {
          if (tex) {
            tex.anisotropy = Math.max(tex.anisotropy || 1, maxAnisotropy)
          }
        })
      }
    })
  })
}

const expDamp = (lambda: number, dt: number) => 1 - Math.exp(-lambda * dt)

export function createStudioModelLoader(
  ctx: StudioBuildContext,
  gltfLoader: import("three/examples/jsm/loaders/GLTFLoader.js").GLTFLoader,
) {
  const { THREE, maxAnisotropy, trackGeo, trackMat, trackTex } = ctx

  const loadGlb = async (url: string) => {
    const buffer = await prefetchGlb(url)
    return new Promise<import("three/examples/jsm/loaders/GLTFLoader.js").GLTF>(
      (resolve, reject) => {
        gltfLoader.parse(buffer, "", resolve, reject)
      },
    )
  }

  return async function loadStudioModel(
    modelId: HeroModelId,
  ): Promise<LoadedStudioModel> {
    // ─── 1. Space Black MacBook Pro M3 16" ───
    if (modelId === "laptop") {
      const gltf = await loadGlb("/models/macbook.glb")
      const scene = gltf.scene
      enhanceGlbMaterials(scene, 0.95, maxAnisotropy)

      const screenTexDefault = trackTex(createMacBookScreenTexture(THREE, false))
      screenTexDefault.anisotropy = maxAnisotropy
      let screenTexBuild: import("three").CanvasTexture | null = null

      const screenMesh = scene.getObjectByName("Screen") as
        | import("three").Mesh
        | undefined
      const lidPivot = scene.getObjectByName("LidPivot")

      const screenMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: screenTexDefault,
          toneMapped: false,
        }),
      )
      if (screenMesh?.isMesh) {
        screenMesh.material = screenMat
      }

      if (lidPivot) {
        lidPivot.rotation.x = 0
      }

      const screenGlow = new THREE.PointLight(0x6796f5, 0.85, 4.8)
      screenGlow.position.set(0, 0.5, 0.72)

      const { wrapper, shadowY } = normalizeModelToStage(THREE, scene, 1.88)
      wrapper.add(screenGlow)
      const pickMeshes = collectPickMeshes(wrapper, "laptop")

      return {
        group: wrapper,
        pickMeshes,
        shadowY,
        update(dt, _elapsed, _now, _shouldAnimate, pulse) {
          const p = pulse.codeBuildPulse
          const ls = pulse.lightScale
          if (p > 0.01) {
            if (!screenTexBuild) {
              screenTexBuild = trackTex(createMacBookScreenTexture(THREE, true))
              screenTexBuild.anisotropy = maxAnisotropy
            }
            if (screenMat.map !== screenTexBuild) {
              screenMat.map = screenTexBuild
              screenMat.needsUpdate = true
            }
            screenGlow.intensity = (0.85 + p * 1.5) * ls
            if (lidPivot) {
              lidPivot.rotation.x = Math.sin(p * Math.PI) * 0.055
            }
            return p
          }
          if (screenMat.map !== screenTexDefault) {
            screenMat.map = screenTexDefault
            screenMat.needsUpdate = true
          }
          screenGlow.intensity = 0.85 * ls
          if (lidPivot) {
            lidPivot.rotation.x += (0 - lidPivot.rotation.x) * expDamp(10, dt)
          }
          return 0
        },
      }
    }

    // ─── 2. Lenovo ThinkPad Laptop + Live Microsoft Excel IT Audit Workpaper ───
    if (modelId === "audit") {
      const gltf = await loadGlb("/models/thinkpad.glb?v=2")
      const scene = gltf.scene
      enhanceGlbMaterials(scene, 0.9, maxAnisotropy)

      // Tune ThinkPad PBR response against the bright RoomEnvironment so the chassis reads true
      // deep matte carbon-black instead of washed-out silver-grey, while red TrackPoint & chrome logos pop.
      scene.traverse((obj) => {
        const mesh = obj as import("three").Mesh
        if (!mesh.isMesh) return
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((m) => {
          const std = m as import("three").MeshStandardMaterial
          if (!std || !std.isMeshStandardMaterial) return
          if (std.name === "Material.006") {
            std.color.setHex(0x131519)
            std.roughness = 0.78
            std.metalness = 0.05
            std.envMapIntensity = 0.22
          } else if (std.name === "Material.002") {
            std.color.setHex(0x1e2128)
            std.roughness = 0.56
            std.metalness = 0.2
            std.envMapIntensity = 0.34
          } else if (
            std.name === "Material.007" ||
            std.name === "Material.008" ||
            std.name === "Material.009"
          ) {
            std.color.setHex(0xdc1428)
            std.emissive.setHex(0x4a050d)
            std.roughness = 0.42
            std.metalness = 0.05
            std.envMapIntensity = 0.45
          } else if (std.name === "material_0") {
            std.color.setHex(0xf1f5f9)
            std.roughness = 0.55
            std.metalness = 0.0
            std.envMapIntensity = 0.4
          } else if (std.name === "Material.014" || std.name === "Material.011") {
            std.color.setHex(0xcbd5e1)
            std.roughness = 0.26
            std.metalness = 0.85
            std.envMapIntensity = 1.15
          }
          std.needsUpdate = true
        })
      })

      const excelTexDefault = trackTex(createThinkPadExcelTexture(THREE, false))
      excelTexDefault.anisotropy = maxAnisotropy
      let excelTexVerified: import("three").CanvasTexture | null = null

      const screenMesh = scene.getObjectByName("ThinkPadScreen") as
        | import("three").Mesh
        | undefined

      const screenMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: excelTexDefault,
          toneMapped: false,
        }),
      )
      if (screenMesh?.isMesh) {
        screenMesh.material = screenMat
      }

      const screenGlow = new THREE.PointLight(0x34d399, 0.35, 3.8)
      screenGlow.position.set(0, 0.55, 0.65)

      const { wrapper, shadowY } = normalizeModelToStage(THREE, scene, 1.88)
      wrapper.add(screenGlow)
      const pickMeshes = collectPickMeshes(wrapper, "audit")

      return {
        group: wrapper,
        pickMeshes,
        shadowY,
        update(dt, _elapsed, _now, _shouldAnimate, pulse) {
          const p = pulse.auditScanPulse
          const ls = pulse.lightScale
          if (p > 0.01) {
            if (!excelTexVerified) {
              excelTexVerified = trackTex(createThinkPadExcelTexture(THREE, true))
              excelTexVerified.anisotropy = maxAnisotropy
            }
            if (screenMat.map !== excelTexVerified) {
              screenMat.map = excelTexVerified
              screenMat.needsUpdate = true
            }
            screenGlow.intensity = (0.55 + p * 1.1) * ls
            wrapper.rotation.x = Math.sin(p * Math.PI) * -0.045
            return p
          }
          if (screenMat.map !== excelTexDefault) {
            screenMat.map = excelTexDefault
            screenMat.needsUpdate = true
          }
          screenGlow.intensity = 0.55 * ls
          wrapper.rotation.x += (0 - wrapper.rotation.x) * expDamp(10, dt)
          return 0
        },
      }
    }

    // ─── 3. Concert Grand Piano (12-Zone Pitch-Mapped Keys + Onset Orbs Synced to piano.mp3) ───
    if (modelId === "piano") {
      const gltf = await loadGlb("/models/piano.glb")
      const scene = gltf.scene
      enhanceGlbMaterials(scene, 1.25, maxAnisotropy)

      const { wrapper: normPiano, shadowY } = normalizeModelToStage(
        THREE,
        scene,
        1.82,
      )

      const root = new THREE.Group()
      const perfGroup = new THREE.Group()
      perfGroup.add(normPiano)
      root.add(perfGroup)

      // 12 pitch-mapped luminous key pads spanning bass (left) -> treble (right) along the 88 keys
      const keyBarGeo = trackGeo(new THREE.BoxGeometry(0.062, 0.022, 0.14))
      const keyBars = Array.from({ length: 12 }, (_, idx) => {
        const mat = trackMat(
          new THREE.MeshBasicMaterial({
            color: idx < 4 ? 0xa78bfa : idx < 8 ? 0xc4b5fd : 0xfde68a,
            transparent: true,
            opacity: 0,
          }),
        )
        const mesh = new THREE.Mesh(keyBarGeo, mat)
        const normPos = idx / 11 // 0 (bass) -> 1 (treble)
        mesh.position.set((normPos - 0.5) * 1.2, -0.14, 0.62)
        perfGroup.add(mesh)
        return { mesh, mat, normPos }
      })

      // Rising concert shimmer orbs spawned in proportion to actual note energy
      const orbGeo = trackGeo(new THREE.SphereGeometry(0.036, 12, 12))
      const concertOrbs = Array.from({ length: 7 }, (_, i) => {
        const mat = trackMat(
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xc4b5fd : 0xfde68a,
            transparent: true,
            opacity: 0,
          }),
        )
        const mesh = new THREE.Mesh(orbGeo, mat)
        const baseX = (i / 6 - 0.5) * 0.96
        const baseZ = 0.22 - (i % 3) * 0.26
        mesh.position.set(baseX, 0.15, baseZ)
        perfGroup.add(mesh)
        return { mesh, mat, baseX, baseZ, phase: i / 7 }
      })

      // Gliding concert key spotlight following the live pitch center across the keyboard
      const harmonicLight = new THREE.PointLight(0xa78bfa, 0, 5.5)
      harmonicLight.position.set(0, 0.35, 0.92)
      perfGroup.add(harmonicLight)

      const pickMeshes = collectPickMeshes(root, "piano")

      let orbClock = 0
      return {
        group: root,
        pickMeshes,
        shadowY,
        update(dt, _elapsed, _now, _shouldAnimate, pulse) {
          const isPlaying = pulse.playingInstrument === "piano"
          const k = expDamp(9.5, dt)

          if (isPlaying) {
            const c = pulse.choreography
            const { bass, mid, treble } = pulse.audioLevels
            const active = c.isSounding ? 1 : 0
            orbClock += dt * (0.4 + c.energy * 1.35 * active)

            // Expressive phrasing lean following melody register (low leans slightly left, high right)
            const targetRotZ = active * (0.5 - c.pitch) * 0.045 * (0.4 + c.energy)
            const targetRotX = active * c.onsetImpulse * 0.022 * c.energy
            const targetY = active * c.onsetImpulse * 0.018 * c.energy
            perfGroup.rotation.z += (targetRotZ - perfGroup.rotation.z) * k
            perfGroup.rotation.x += (targetRotX - perfGroup.rotation.x) * k
            perfGroup.position.y += (targetY - perfGroup.position.y) * k

            // Spotlight glides accurately to where the pianist's hands are playing
            const handX = (c.pitch - 0.5) * 1.15
            harmonicLight.position.x += (handX - harmonicLight.position.x) * expDamp(10, dt)
            harmonicLight.intensity +=
              (active * (0.85 + c.energy * 2.4 + c.onsetImpulse * 1.1) * pulse.lightScale -
                harmonicLight.intensity) *
              expDamp(12, dt)

            // Pitch-mapped 12-zone key press depression & illumination
            const chordWidth = 0.14 + c.spread * 0.24
            keyBars.forEach((bar) => {
              const distPitch = Math.abs(bar.normPos - c.pitch)
              const melodyHit = Math.exp(
                -(distPitch * distPitch) / (2 * chordWidth * chordWidth),
              )
              // Left-hand bass accompaniment lights low keys when bass energy is present
              const bassHit = bar.normPos < 0.34 ? bass * (1 - bar.normPos * 2.4) : 0
              const midTrebleBoost = bar.normPos > 0.62 ? treble * 0.45 : mid * 0.28
              const pressAmt =
                active *
                Math.min(
                  1,
                  melodyHit * (0.45 + c.energy * 0.75 + c.onsetImpulse * 0.55) +
                    bassHit * 0.72 +
                    midTrebleBoost * melodyHit,
                )

              const targetYKey = -0.14 - pressAmt * 0.036
              bar.mesh.position.y += (targetYKey - bar.mesh.position.y) * expDamp(20, dt)
              bar.mat.opacity += (pressAmt * 0.92 - bar.mat.opacity) * expDamp(16, dt)
            })

            // Rising acoustic shimmer orbs pause cleanly during silent rests
            concertOrbs.forEach((orb) => {
              const cycle = (orbClock * 0.42 + orb.phase) % 1
              orb.mesh.position.y = 0.08 + cycle * 0.9
              orb.mesh.position.x =
                orb.baseX * 0.65 +
                handX * 0.35 +
                Math.sin(cycle * Math.PI * 2 + orb.phase * 6) * 0.07
              const s = 0.5 + Math.sin(cycle * Math.PI) * (0.55 + c.energy * 0.75)
              orb.mesh.scale.setScalar(s)
              const targetOp =
                active *
                Math.sin(cycle * Math.PI) *
                Math.min(0.85, 0.25 + c.energy * 0.65)
              orb.mat.opacity += (targetOp - orb.mat.opacity) * expDamp(10, dt)
            })

            return 1
          }

          perfGroup.rotation.z += (0 - perfGroup.rotation.z) * k
          perfGroup.rotation.x += (0 - perfGroup.rotation.x) * k
          perfGroup.position.y += (0 - perfGroup.position.y) * k
          harmonicLight.intensity += (0 - harmonicLight.intensity) * k

          let residual =
            Math.abs(perfGroup.rotation.z) +
            Math.abs(perfGroup.rotation.x) +
            Math.abs(perfGroup.position.y) +
            harmonicLight.intensity

          keyBars.forEach((bar) => {
            bar.mat.opacity += (0 - bar.mat.opacity) * k
            bar.mesh.position.y += (-0.14 - bar.mesh.position.y) * k
            residual += bar.mat.opacity
          })
          concertOrbs.forEach((orb) => {
            orb.mat.opacity += (0 - orb.mat.opacity) * k
            residual += orb.mat.opacity
          })
          return residual > 0.004 ? residual : 0
        },
      }
    }

    // ─── 4. Sculpted Acoustic Guitar (Exact Onset Strum vs Fingerpick Synced to guitar.mp3) ───
    if (modelId === "guitar") {
      const gltf = await loadGlb("/models/guitar.glb")
      const scene = gltf.scene
      enhanceGlbMaterials(scene, 1.05, maxAnisotropy)

      scene.rotation.x = Math.PI / 2

      const posed = new THREE.Group()
      posed.add(scene)
      posed.rotation.set(0.04, 0.16, -0.2)

      const { wrapper: normGuitar, shadowY } = normalizeModelToStage(
        THREE,
        posed,
        1.74,
      )

      const root = new THREE.Group()
      const perfGroup = new THREE.Group()
      perfGroup.add(normGuitar)
      root.add(perfGroup)

      // Luminous strum/fingerpick shimmer bar sweeping across the 6 strings on every onset!
      const strumSweepMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfde68a,
          transparent: true,
          opacity: 0,
        }),
      )
      const strumSweep = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.32, 0.022, 0.022)),
        strumSweepMat,
      )
      strumSweep.position.set(0.05, -0.34, 0.27)
      strumSweep.rotation.set(0.04, 0.16, -0.2)
      perfGroup.add(strumSweep)

      // Soundhole acoustic pulse rings triggered by real musical onsets
      const ringGeo = trackGeo(new THREE.TorusGeometry(0.22, 0.011, 10, 44))
      const strumRings = [0, 1, 2].map((i) => {
        const mat = trackMat(
          new THREE.MeshBasicMaterial({
            color: i === 0 ? 0xfde68a : 0xc4b5fd,
            transparent: true,
            opacity: 0,
          }),
        )
        const mesh = new THREE.Mesh(ringGeo, mat)
        mesh.position.set(0.05, -0.34, 0.24)
        mesh.rotation.set(0.04, 0.16, -0.2)
        perfGroup.add(mesh)
        return { mesh, mat, age: 1 }
      })

      const strumLight = new THREE.PointLight(0xc4b5fd, 0, 4.8)
      strumLight.position.set(0.05, -0.34, 0.85)
      perfGroup.add(strumLight)

      const pickMeshes = collectPickMeshes(root, "guitar")

      let lastNoteIndex = -1
      let nextRingSlot = 0

      return {
        group: root,
        pickMeshes,
        shadowY,
        update(dt, _elapsed, now, _shouldAnimate, pulse) {
          const isPlaying = pulse.playingInstrument === "guitar"
          const k = expDamp(10, dt)

          if (isPlaying) {
            const c = pulse.choreography
            const active = c.isSounding ? 1 : 0

            // Trigger a fresh soundhole ripple ring cleanly on every real musical onset
            if (c.isSounding && c.noteIndex !== lastNoteIndex) {
              lastNoteIndex = c.noteIndex
              strumRings[nextRingSlot].age = 0
              nextRingSlot = (nextRingSlot + 1) % strumRings.length
            }

            // Distinguish full chord strum (wide spread) vs delicate fingerpicking (narrow spread)
            const isChordStrum = c.spread > 0.36
            const strumDir = c.noteIndex % 2 === 0 ? 1 : -1

            if (isChordStrum) {
              // Sweep luminous plectrum across all 6 strings on down-strum / up-strum
              const sweepT = Math.min(1, c.noteProgress * 3.2)
              const offset = (sweepT - 0.5) * 0.28 * strumDir
              strumSweep.scale.set(1.0, 1, 1)
              strumSweep.position.set(0.05 + offset * 0.96, -0.34 - offset * 0.2, 0.28)
              strumSweepMat.opacity +=
                (active * c.onsetImpulse * 0.88 - strumSweepMat.opacity) * expDamp(22, dt)
            } else {
              // Focused fingerpick sparkle on the exact string register (bass left -> treble right)
              const strOffset = (c.pitch - 0.5) * 0.2
              strumSweep.scale.set(0.32, 1.35, 1)
              strumSweep.position.set(
                0.05 + strOffset * 0.96,
                -0.34 - strOffset * 0.2,
                0.28,
              )
              strumSweepMat.opacity +=
                (active * (c.onsetImpulse * 0.85) - strumSweepMat.opacity) * expDamp(20, dt)
            }

            // Rhythmic guitar body recoil on each strum + string-resonance micro vibration
            const strumRockZ =
              active *
              (strumDir * c.onsetImpulse * (isChordStrum ? 0.055 : 0.028) * (0.45 + c.energy))
            const strumTiltX = active * c.onsetImpulse * 0.032 * c.energy
            const vibX =
              active * Math.sin(now * 0.085) * 0.011 * c.onsetImpulse * c.energy

            perfGroup.rotation.z += (strumRockZ - perfGroup.rotation.z) * expDamp(14, dt)
            perfGroup.rotation.x += (strumTiltX - perfGroup.rotation.x) * k
            perfGroup.position.x += (vibX - perfGroup.position.x) * expDamp(22, dt)
            perfGroup.position.y +=
              (active * c.onsetImpulse * 0.024 * c.energy - perfGroup.position.y) * k

            strumLight.intensity +=
              (active * (0.65 + c.energy * 1.9 + c.onsetImpulse * 2.1) * pulse.lightScale -
                strumLight.intensity) *
              expDamp(16, dt)

            strumRings.forEach((ring) => {
              if (ring.age < 1) {
                ring.age = Math.min(1, ring.age + dt * 1.25)
                ring.mesh.scale.setScalar(0.62 + ring.age * 2.35)
                ring.mesh.position.z = 0.24 + ring.age * 0.48
                ring.mat.opacity =
                  Math.sin(ring.age * Math.PI) *
                  Math.min(0.78, 0.28 + c.energy * 0.55)
              } else {
                ring.mat.opacity = 0
              }
            })

            return 1
          }

          lastNoteIndex = -1
          perfGroup.rotation.z += (0 - perfGroup.rotation.z) * k
          perfGroup.rotation.x += (0 - perfGroup.rotation.x) * k
          perfGroup.position.x += (0 - perfGroup.position.x) * k
          perfGroup.position.y += (0 - perfGroup.position.y) * k
          strumLight.intensity += (0 - strumLight.intensity) * k
          strumSweepMat.opacity += (0 - strumSweepMat.opacity) * k

          let residual =
            Math.abs(perfGroup.rotation.z) +
            Math.abs(perfGroup.rotation.x) +
            Math.abs(perfGroup.position.x) +
            Math.abs(perfGroup.position.y) +
            strumLight.intensity +
            strumSweepMat.opacity

          strumRings.forEach((ring) => {
            ring.age = 1
            ring.mat.opacity += (0 - ring.mat.opacity) * k
            residual += ring.mat.opacity
          })
          return residual > 0.004 ? residual : 0
        },
      }
    }

    // ─── 5. Transverse Wooden Flute (6-Hole Pitch Fingering + Breath Rests Synced to flute.mp3) ───
    if (modelId === "flute") {
      const gltf = await loadGlb("/models/flute.glb")
      const scene = gltf.scene
      enhanceGlbMaterials(scene, 1.15, maxAnisotropy)

      // Normalize along native X-axis (length = 3.76, wood tube radius ≈ 0.081, carved holes face +Y)
      const { wrapper: normFlute } = normalizeModelToStage(THREE, scene, 1.88)

      const stageGroup = new THREE.Group()
      const perfGroup = new THREE.Group()

      // Flute rig shares exact local X-axis with normFlute so all 6 collars & wave rings lock onto the 6 carved holes!
      const fluteRig = new THREE.Group()
      fluteRig.add(normFlute)
      // Rotate +Y finger holes toward camera (+Z) with a subtle 10deg highlight angle, then tilt diagonally
      fluteRig.rotation.order = "ZXY"
      fluteRig.rotation.set(Math.PI / 2 - 0.2, 0, 0.62)
      perfGroup.add(fluteRig)
      stageGroup.add(perfGroup)

      // 6 concentric luminous violet collar halos at exact 3+3 carved finger-hole coordinates along X!
      const holeFracs = [0.525, 0.585, 0.648, 0.75, 0.8, 0.852]
      const holeCollarGeo = trackGeo(new THREE.TorusGeometry(0.118, 0.011, 10, 32))
      const fingerHalos = holeFracs.map((frac, idx) => {
        const mat = trackMat(
          new THREE.MeshBasicMaterial({
            color: idx % 2 === 0 ? 0xa855f7 : 0xc084fc,
            transparent: true,
            opacity: 0,
          }),
        )
        const mesh = new THREE.Mesh(holeCollarGeo, mat)
        mesh.position.set((frac - 0.5) * 3.76, 0, 0)
        mesh.rotation.y = Math.PI / 2
        fluteRig.add(mesh)
        return { mesh, mat, holeIdx: idx }
      })

      const waveGeo = trackGeo(new THREE.TorusGeometry(0.18, 0.01, 10, 44))
      const waveRings = [0, 1, 2, 3].map((w) => {
        const mat = trackMat(
          new THREE.MeshBasicMaterial({
            color: w % 2 === 0 ? 0xc4b5fd : 0xe9d5ff,
            transparent: true,
            opacity: 0,
          }),
        )
        const mesh = new THREE.Mesh(waveGeo, mat)
        mesh.position.set(-1.0 + w * 0.78, 0, 0)
        mesh.rotation.y = Math.PI / 2
        fluteRig.add(mesh)
        return { mesh, mat, phase: w / 4 }
      })

      const breathLight = new THREE.PointLight(0xc4b5fd, 0, 4.8)
      breathLight.position.set(-0.2, 0.1, 0.85)
      perfGroup.add(breathLight)

      const { wrapper, shadowY } = normalizeModelToStage(THREE, stageGroup, 1.88)
      const pickMeshes = collectPickMeshes(wrapper, "flute")

      let breathClock = 0
      return {
        group: wrapper,
        pickMeshes,
        shadowY,
        update(dt, _elapsed, _now, _shouldAnimate, pulse) {
          const isPlaying = pulse.playingInstrument === "flute"
          const k = expDamp(9, dt)

          if (isPlaying) {
            const c = pulse.choreography
            const active = c.isSounding ? 1 : 0
            breathClock += dt * (0.35 + c.energy * 1.4 * active)

            // Melodic pitch-contour phrasing: lifts smoothly on high notes, lowers on low notes
            const targetRotZ = active * (c.pitch - 0.45) * 0.14 * (0.45 + c.energy)
            const targetRotY = active * Math.sin(breathClock * 1.15) * 0.085 * c.energy
            const targetLiftY = active * ((c.pitch - 0.5) * 0.06 + c.energy * 0.03)

            perfGroup.rotation.z += (targetRotZ - perfGroup.rotation.z) * k
            perfGroup.rotation.y += (targetRotY - perfGroup.rotation.y) * k
            perfGroup.position.y += (targetLiftY - perfGroup.position.y) * k

            breathLight.intensity +=
              (active * (0.65 + c.energy * 2.1 + c.onsetImpulse * 0.8) * pulse.lightScale -
                breathLight.intensity) *
              expDamp(12, dt)

            // Authentic progressive 6-hole flute fingering: higher pitch opens more holes along the shaft
            const openCount = Math.max(1, c.pitch * 6)
            fingerHalos.forEach((h) => {
              // Lower holes (higher idx toward tail) open first as pitch climbs!
              const holeRank = 5 - h.holeIdx
              const isHoleOpen = holeRank < openCount
              const targetOp = active * (isHoleOpen ? Math.min(0.95, 0.42 + c.energy * 0.55) : 0.0)
              h.mat.opacity += (targetOp - h.mat.opacity) * expDamp(18, dt)
              const targetScale = isHoleOpen ? 1.03 + c.onsetImpulse * 0.24 : 0.86
              const nextScale =
                h.mesh.scale.x + (targetScale - h.mesh.scale.x) * expDamp(18, dt)
              h.mesh.scale.setScalar(nextScale)
            })

            // Acoustic breath waves stream ONLY while actually blowing (fade out during breath rests!)
            waveRings.forEach((ring) => {
              const cycle = (breathClock * 0.52 + ring.phase) % 1
              ring.mesh.scale.setScalar(0.68 + cycle * (1.75 + c.pitch * 0.9))
              const targetOp =
                active *
                Math.sin(cycle * Math.PI) *
                Math.min(0.76, 0.24 + c.energy * 0.56)
              ring.mat.opacity += (targetOp - ring.mat.opacity) * expDamp(10, dt)
            })
            return 1
          }

          perfGroup.rotation.z += (0 - perfGroup.rotation.z) * k
          perfGroup.rotation.y += (0 - perfGroup.rotation.y) * k
          perfGroup.position.y += (0 - perfGroup.position.y) * k
          breathLight.intensity += (0 - breathLight.intensity) * k

          let residual =
            Math.abs(perfGroup.rotation.z) +
            Math.abs(perfGroup.rotation.y) +
            Math.abs(perfGroup.position.y) +
            breathLight.intensity

          fingerHalos.forEach((h) => {
            h.mat.opacity += (0 - h.mat.opacity) * k
            residual += h.mat.opacity
          })
          waveRings.forEach((r) => {
            r.mat.opacity += (0 - r.mat.opacity) * k
            residual += r.mat.opacity
          })
          return residual > 0.004 ? residual : 0
        },
      }
    }

    // ─── 6. Cremona Violin + Real Sculpted Bow (Down/Up Bowing, 4-String Crossing & Rests Synced to violin.mp3) ───
    if (modelId === "violin") {
      const [violinGltf, bowGltf] = await Promise.all([
        loadGlb("/models/violin.glb"),
        loadGlb("/models/violin-bow.glb"),
      ])
      const scene = violinGltf.scene
      enhanceGlbMaterials(scene, 1.15, maxAnisotropy)
      // Stand violin upright (scroll at +Y, body at -Y, bridge & strings facing +Z camera)
      scene.rotation.x = Math.PI / 2

      const { wrapper: normViolin } = normalizeModelToStage(THREE, scene, 1.72)

      const stageGroup = new THREE.Group()
      const posed = new THREE.Group()
      posed.add(normViolin)
      posed.rotation.set(-0.06, 0.16, -0.22)
      stageGroup.add(posed)

      // Real 3D sculpted Violin Bow (frog left -X, tip right +X, horsehair kissing the 4 strings along -Z)
      const bowScene = bowGltf.scene
      enhanceGlbMaterials(bowScene, 1.1, maxAnisotropy)
      const bowOrient = new THREE.Group()
      bowScene.rotation.y = -Math.PI / 2 // Z length -> X horizontal (frog at -X, tip at +X)
      bowOrient.add(bowScene)
      bowOrient.rotation.x = Math.PI / 2 - 0.35 // tilt horsehair inward (-Z) onto strings, stick facing viewer
      const { wrapper: normBow } = normalizeModelToStage(THREE, bowOrient, 1.32)

      const bowGroup = new THREE.Group()
      bowGroup.add(normBow)
      const REST_BOW_Y = -0.34
      const CONTACT_BOW_Z = 0.31
      const LIFT_BOW_Z = 0.4
      bowGroup.position.set(0.04, REST_BOW_Y, CONTACT_BOW_Z)
      bowGroup.rotation.z = 0.22
      posed.add(bowGroup)

      // Subtle glowing acoustic resonance ring over the f-holes while bowing
      const violinRingMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xc4b5fd,
          transparent: true,
          opacity: 0,
        }),
      )
      const violinRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.28, 0.01, 10, 44)),
        violinRingMat,
      )
      violinRing.position.set(0, REST_BOW_Y, 0.28)
      posed.add(violinRing)

      const bowLight = new THREE.PointLight(0xc4b5fd, 0, 4.8)
      bowLight.position.set(0.04, REST_BOW_Y, 0.85)
      posed.add(bowLight)

      const { wrapper, shadowY } = normalizeModelToStage(THREE, stageGroup, 1.8)
      const pickMeshes = collectPickMeshes(wrapper, "violin")

      // Continuous physical bow-arm state: ZERO snapping/reversing mid-note!
      let currentBowX = 0.04
      let wasPlayingViolin = false
      let lastStrokeIdx = -1
      let strokeStartX = -0.38
      let strokeEndX = 0.44
      let strokeDir = 1 // +1 = down-bow (frog -> tip), -1 = up-bow (tip -> frog)

      return {
        group: wrapper,
        pickMeshes,
        shadowY,
        update(dt, _elapsed, now, _shouldAnimate, pulse) {
          const isPlaying = pulse.playingInstrument === "violin"
          const k = expDamp(9, dt)

          if (isPlaying) {
            const c = pulse.choreography
            const active = c.isSounding ? 1 : 0

            // On fresh play start or genuine new musical bow-change event (YIN pitch / phrase attack):
            // Start strictly from currentBowX (zero teleport/backward snap) and plan ONE continuous stroke!
            if (!wasPlayingViolin || c.noteIndex !== lastStrokeIdx) {
              if (!wasPlayingViolin) {
                wasPlayingViolin = true
                // Start cleanly near the frog for a natural opening down-bow
                currentBowX = -0.36
                strokeDir = 1
              } else {
                strokeDir = -strokeDir
              }
              lastStrokeIdx = c.noteIndex
              strokeStartX = currentBowX

              // Longer & fuller notes draw a wider bow (up to full frog<->tip span +-0.54);
              // shorter phrases use an authentic mid-bow travel without overshooting!
              const travel = Math.min(
                0.96,
                0.34 + Math.min(0.46, c.noteDuration * 0.28) + c.energy * 0.16,
              )
              const rawEnd = strokeStartX + strokeDir * travel
              // Keep bow hair cleanly on the strings between frog (-0.54) and tip (+0.58)
              strokeEndX = Math.max(-0.54, Math.min(0.58, rawEnd))
              // Guarantee graceful visible sweep if starting near the same edge
              if (Math.abs(strokeEndX - strokeStartX) < 0.22) {
                strokeDir = strokeStartX > 0.04 ? -1 : 1
                strokeEndX = Math.max(
                  -0.54,
                  Math.min(0.58, strokeStartX + strokeDir * travel),
                )
              }
            }

            // 1. Silky continuous single-stroke bow draw (smooth start/end turnaround, steady mid-note glide)
            const t = c.noteProgress
            const smoothT = t * t * (3 - 2 * t)
            // Blend smooth-step with linear so sustained held notes glide at steady expressive bow speed
            const bowT = smoothT * 0.6 + t * 0.4
            const targetBowX = c.isSounding
              ? strokeStartX + (strokeEndX - strokeStartX) * bowT
              : currentBowX // Freeze smoothly in place during breath rests!

            // 2. True 4-String Crossing angle driven by real YIN F0 pitch (G3=+0.38 -> D4 -> A4 -> E5=+0.06)
            const targetBowAngle = 0.38 - c.pitch * 0.32
            // 3. Bow contact on strings while sounding vs gentle lift off strings on musical rests
            const targetBowZ = c.isSounding ? CONTACT_BOW_Z : LIFT_BOW_Z
            const targetBowY =
              REST_BOW_Y + (c.pitch - 0.5) * 0.048 + active * c.onsetImpulse * 0.01

            currentBowX += (targetBowX - currentBowX) * expDamp(11, dt)
            bowGroup.position.x = currentBowX
            bowGroup.position.y += (targetBowY - bowGroup.position.y) * k
            bowGroup.position.z += (targetBowZ - bowGroup.position.z) * expDamp(9, dt)
            bowGroup.rotation.z += (targetBowAngle - bowGroup.rotation.z) * expDamp(8, dt)

            // 4. Expressive soloist sway + authentic 5.5Hz left-hand vibrato on sustained notes
            const vibrato =
              c.isSounding && c.noteDuration > 0.75 && c.energy > 0.25
                ? Math.sin(now * 0.035) * 0.007 * c.energy
                : 0
            const soloistZ =
              -0.22 +
              active * (strokeDir * (bowT - 0.5) * 0.055 * (0.4 + c.energy)) +
              vibrato
            const soloistX =
              -0.06 + active * ((c.pitch - 0.5) * 0.055 + c.onsetImpulse * 0.015)

            posed.rotation.z += (soloistZ - posed.rotation.z) * k
            posed.rotation.x += (soloistX - posed.rotation.x) * k

            bowLight.intensity +=
              (active * (0.75 + c.energy * 2.1 + c.onsetImpulse * 0.7) * pulse.lightScale -
                bowLight.intensity) *
              expDamp(10, dt)
            violinRing.scale.setScalar(0.74 + bowT * 1.4)
            const ringTargetOp =
              active *
              Math.sin(bowT * Math.PI) *
              Math.min(0.65, 0.2 + c.energy * 0.5)
            violinRingMat.opacity += (ringTargetOp - violinRingMat.opacity) * expDamp(10, dt)

            return 1
          }

          wasPlayingViolin = false
          lastStrokeIdx = -1
          // Glide bow & violin smoothly back to calm rest pose when music ends
          currentBowX += (0.04 - currentBowX) * k
          bowGroup.position.x = currentBowX
          bowGroup.position.y += (REST_BOW_Y - bowGroup.position.y) * k
          bowGroup.position.z += (CONTACT_BOW_Z - bowGroup.position.z) * k
          bowGroup.rotation.z += (0.22 - bowGroup.rotation.z) * k
          posed.rotation.z += (-0.22 - posed.rotation.z) * k
          posed.rotation.x += (-0.06 - posed.rotation.x) * k
          bowLight.intensity += (0 - bowLight.intensity) * k
          violinRingMat.opacity += (0 - violinRingMat.opacity) * k

          const residual =
            Math.abs(bowGroup.position.x - 0.04) +
            Math.abs(bowGroup.position.z - CONTACT_BOW_Z) +
            Math.abs(bowGroup.rotation.z - 0.22) +
            Math.abs(posed.rotation.z + 0.22) +
            bowLight.intensity +
            violinRingMat.opacity
          return residual > 0.004 ? residual : 0
        },
      }
    }

    // ─── 7. Sony Alpha 3 Mirrorless Camera + Live Back LCD Screen ───
    const gltf = await loadGlb("/models/sony.glb?v=3")
    const scene = gltf.scene
    enhanceGlbMaterials(scene, 1.05, maxAnisotropy)

    // 1.66 stage radius keeps full 360° sideways orbits cleanly unclipped inside the Hero column
    const { wrapper, shadowY } = normalizeModelToStage(THREE, scene, 1.66)

    // Mount flush 3:2 Sony Alpha LCD display centered inside the measured rear screen frame
    // (raw rear LCD plane z=-15.2, X[-2.36..+10.57], Y[1.53..11.61])
    const sonyLcd = createSonyLcdController(THREE, false)
    trackTex(sonyLcd.texture)

    const lcdGroup = new THREE.Group()
    lcdGroup.position.set(0.318, -0.232, -1.268)
    lcdGroup.rotation.y = Math.PI // faces -Z cleanly (unmirrored when camera rotates 180°!)

    // Thin matte-black Sony articulating LCD bezel frame matching the rear recess
    const bezelMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.115, 0.77)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x090a0e,
          roughness: 0.34,
          metalness: 0.2,
        }),
      ),
    )
    bezelMesh.position.z = -0.003
    lcdGroup.add(bezelMesh)

    // Live crisp 3:2 LCD photo screen (toneMapped: false preserves true photo colors!)
    const lcdScreenMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: sonyLcd.texture,
        toneMapped: false,
      }),
    )
    const lcdScreen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.065, 0.71)),
      lcdScreenMat,
    )
    lcdScreen.position.z = 0.002
    lcdGroup.add(lcdScreen)

    // Subtle shutter blink overlay on LCD when snapping a new shot
    const lcdBlinkMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    )
    const lcdBlink = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.065, 0.71)),
      lcdBlinkMat,
    )
    lcdBlink.position.z = 0.005
    lcdGroup.add(lcdBlink)

    wrapper.add(lcdGroup)

    const pickMeshes = collectPickMeshes(wrapper, "camera")

    const flashLight = new THREE.PointLight(0xd1fae5, 0, 12)
    flashLight.position.set(0.35, 0.65, 1.65)
    wrapper.add(flashLight)

    return {
      group: wrapper,
      pickMeshes,
      shadowY,
      sonyLcd,
      update(dt, _elapsed, _now, _shouldAnimate, pulse) {
        const p = pulse.cameraShutterPulse
        const k = expDamp(12, dt)
        if (p > 0.005) {
          const flashBurst = Math.pow(p, 2.8)
          flashLight.intensity = flashBurst * 12 * pulse.lightScale
          lcdBlinkMat.opacity = flashBurst * 0.42
          wrapper.position.z = -Math.sin(p * Math.PI) * 0.06
          wrapper.rotation.x = -Math.sin(p * Math.PI) * 0.03
          return p
        }
        flashLight.intensity = 0
        lcdBlinkMat.opacity = 0
        wrapper.position.z += (0 - wrapper.position.z) * k
        wrapper.rotation.x += (0 - wrapper.rotation.x) * k
        return 0
      },
    }
  }
}
