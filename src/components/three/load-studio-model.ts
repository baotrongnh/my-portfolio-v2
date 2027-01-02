import type { HeroModelId } from "@/components/providers/hero-mode-provider"
import type { InstrumentModelId, LiveAudioLevels } from "@/lib/studio-audio"
import {
  createAuditCardTexture,
  createMacBookScreenTexture,
} from "./studio-textures"

export interface StudioBuildContext {
  THREE: typeof import("three")
  trackGeo: <T extends import("three").BufferGeometry>(g: T) => T
  trackMat: <T extends import("three").Material>(m: T) => T
  trackTex: <T extends import("three").Texture>(t: T) => T
}

export interface StudioPulseState {
  codeBuildPulse: number
  auditScanPulse: number
  cameraShutterPulse: number
  playingInstrument: InstrumentModelId | null
  audioLevels: LiveAudioLevels
}

export interface LoadedStudioModel {
  group: import("three").Group
  pickMeshes: Array<import("three").Object3D>
  shadowY: number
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
  const shadowY = Math.max(-1.72, finalBox.min.y - 0.14)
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
        ;(m as import("three").MeshStandardMaterial).envMapIntensity = envIntensity
      }
    })
  })
}

const expDamp = (lambda: number, dt: number) => 1 - Math.exp(-lambda * dt)

export function createStudioModelLoader(
  ctx: StudioBuildContext,
  gltfLoader: import("three/examples/jsm/loaders/GLTFLoader.js").GLTFLoader,
) {
  const { THREE, trackGeo, trackMat, trackTex } = ctx

  const loadGlb = (url: string) =>
    new Promise<import("three/examples/jsm/loaders/GLTFLoader.js").GLTF>(
      (resolve, reject) => {
        gltfLoader.load(url, resolve, undefined, reject)
      },
    )

  return async function loadStudioModel(
    modelId: HeroModelId,
  ): Promise<LoadedStudioModel> {
    // ─── 1. Space Black MacBook Pro M3 16" ───
    if (modelId === "laptop") {
      const gltf = await loadGlb("/models/macbook.glb")
      const scene = gltf.scene
      enhanceGlbMaterials(scene, 0.95)

      const screenTexDefault = trackTex(createMacBookScreenTexture(THREE, false))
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
          if (p > 0.01) {
            if (!screenTexBuild) {
              screenTexBuild = trackTex(createMacBookScreenTexture(THREE, true))
            }
            if (screenMat.map !== screenTexBuild) {
              screenMat.map = screenTexBuild
              screenMat.needsUpdate = true
            }
            screenGlow.intensity = 0.85 + p * 1.5
            if (lidPivot) {
              lidPivot.rotation.x = Math.sin(p * Math.PI) * 0.055
            }
            return p
          }
          if (screenMat.map !== screenTexDefault) {
            screenMat.map = screenTexDefault
            screenMat.needsUpdate = true
          }
          screenGlow.intensity = 0.85
          if (lidPivot) {
            lidPivot.rotation.x += (0 - lidPivot.rotation.x) * expDamp(10, dt)
          }
          return 0
        },
      }
    }

    // ─── 2. Enterprise Security Server Rack + ITGC/ERP Scan ───
    if (modelId === "audit") {
      const gltf = await loadGlb("/models/audit.glb")
      const scene = gltf.scene
      enhanceGlbMaterials(scene, 1.25)

      const { wrapper: normServer } = normalizeModelToStage(THREE, scene, 1.56)

      const stageGroup = new THREE.Group()
      stageGroup.add(normServer)

      const scanMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x6796f5,
          transparent: true,
          opacity: 0.55,
        }),
      )
      const scanRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.95, 0.016, 12, 64)),
        scanMat,
      )
      scanRing.rotation.x = Math.PI / 2
      stageGroup.add(scanRing)

      const cardTex1 = trackTex(
        createAuditCardTexture(THREE, "ITGC · ACCESS", [
          { label: "Role-Based Access", status: "PASS ✓" },
          { label: "MFA Enforcement", status: "PASS ✓" },
          { label: "Privilege Review", status: "PASS ✓" },
        ]),
      )
      const cardTex2 = trackTex(
        createAuditCardTexture(THREE, "ERP · INTEGRITY", [
          { label: "Change Management", status: "PASS ✓" },
          { label: "Audit Trail Logs", status: "PASS ✓" },
          { label: "Data Backup SLA", status: "PASS ✓" },
        ]),
      )
      const cardGeo = trackGeo(new THREE.PlaneGeometry(1.12, 0.7))
      const card1 = new THREE.Mesh(
        cardGeo,
        trackMat(
          new THREE.MeshBasicMaterial({
            map: cardTex1,
            transparent: true,
            side: THREE.DoubleSide,
          }),
        ),
      )
      card1.position.set(-1.28, 0.44, 0.58)
      card1.rotation.y = 0.34
      stageGroup.add(card1)

      const card2 = new THREE.Mesh(
        cardGeo,
        trackMat(
          new THREE.MeshBasicMaterial({
            map: cardTex2,
            transparent: true,
            side: THREE.DoubleSide,
          }),
        ),
      )
      card2.position.set(1.28, -0.34, 0.58)
      card2.rotation.y = -0.34
      stageGroup.add(card2)

      const scanLight = new THREE.PointLight(0x6796f5, 0.9, 5.0)
      scanLight.position.set(0, 0.3, 1.2)
      stageGroup.add(scanLight)

      const { wrapper, shadowY } = normalizeModelToStage(THREE, stageGroup, 1.84)
      const pickMeshes = collectPickMeshes(wrapper, "audit")

      let scanPhase = 0
      return {
        group: wrapper,
        pickMeshes,
        shadowY,
        update(dt, _elapsed, _now, shouldAnimate, pulse) {
          const p = pulse.auditScanPulse
          if (shouldAnimate || p > 0.005) {
            scanPhase += dt * (1.45 + p * 6.5)
            scanRing.position.y = Math.sin(scanPhase) * 1.1
            scanMat.opacity = 0.42 + p * 0.55
            scanLight.intensity = 0.9 + p * 2.4
            scanLight.position.y = scanRing.position.y
          }
          return p
        },
      }
    }

    // ─── 3. Concert Grand Piano (live audio-reactive key glow, harmonic rings & sway) ───
    if (modelId === "piano") {
      const gltf = await loadGlb("/models/piano.glb")
      const scene = gltf.scene
      enhanceGlbMaterials(scene, 1.25)

      const { wrapper: normPiano, shadowY } = normalizeModelToStage(
        THREE,
        scene,
        1.82,
      )

      const root = new THREE.Group()
      const perfGroup = new THREE.Group()
      perfGroup.add(normPiano)
      root.add(perfGroup)

      // 10 delicate luminous key-glow pads resting right on top of the 88-key keyboard
      const keyBarGeo = trackGeo(new THREE.BoxGeometry(0.068, 0.022, 0.14))
      const keyBars = Array.from({ length: 10 }, (_, idx) => {
        const mat = trackMat(
          new THREE.MeshBasicMaterial({
            color: idx % 2 === 0 ? 0xc4b5fd : 0xfde68a,
            transparent: true,
            opacity: 0,
          }),
        )
        const mesh = new THREE.Mesh(keyBarGeo, mat)
        const t = idx / 9 - 0.5
        // Spans symmetrically across bass -> treble keys right along the front keybed
        mesh.position.set(t * 1.16, -0.14, 0.62)
        perfGroup.add(mesh)
        return { mesh, mat, offset: idx * 0.72 }
      })

      // Rising concert acoustic shimmer orbs floating gracefully upward from open harp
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

      // Gliding concert key spotlight ("virtual pianist hands")
      const harmonicLight = new THREE.PointLight(0xa78bfa, 0, 5.5)
      harmonicLight.position.set(0, 0.35, 0.92)
      perfGroup.add(harmonicLight)

      const pickMeshes = collectPickMeshes(root, "piano")

      let playClock = 0
      return {
        group: root,
        pickMeshes,
        shadowY,
        update(dt, _elapsed, _now, _shouldAnimate, pulse) {
          const isPlaying = pulse.playingInstrument === "piano"
          const k = expDamp(8.5, dt)

          if (isPlaying) {
            const { overall, bass, mid, treble } = pulse.audioLevels
            const energy = 0.26 + overall * 0.95
            playClock += dt * (1.25 + energy * 1.45)

            // Expressive concert phrasing sway & subtle resonance lift
            const targetRotZ = Math.sin(playClock * 1.35) * 0.026 * energy
            const targetRotX = Math.sin(playClock * 2.2) * 0.02 * energy
            const targetY = Math.sin(playClock * 2.7) * 0.026 * energy
            perfGroup.rotation.z += (targetRotZ - perfGroup.rotation.z) * k
            perfGroup.rotation.x += (targetRotX - perfGroup.rotation.x) * k
            perfGroup.position.y += (targetY - perfGroup.position.y) * k

            // Gliding spotlight across bass <-> treble keys
            harmonicLight.intensity += (1.1 + overall * 2.8 - harmonicLight.intensity) * k
            harmonicLight.position.x =
              Math.sin(playClock * 1.9) * 0.55 + (treble - bass) * 0.45

            // Virtual key-press depression & luminous shimmer along full keyboard
            keyBars.forEach((bar, i) => {
              const band = i < 3 ? bass : i < 7 ? mid : treble
              const wave = Math.max(
                0,
                Math.sin(playClock * 5.6 + bar.offset) * 0.5 + 0.5,
              )
              const pressed = wave * (0.35 + band * 0.9)
              bar.mesh.position.y +=
                (-0.14 - pressed * 0.032 - bar.mesh.position.y) * expDamp(16, dt)
              bar.mat.opacity +=
                (Math.min(0.9, 0.14 + pressed * 0.78) - bar.mat.opacity) *
                expDamp(14, dt)
            })

            // Delicate concert orbs drifting gently upward from soundboard
            concertOrbs.forEach((orb) => {
              const cycle = (playClock * 0.36 + orb.phase) % 1
              orb.mesh.position.y = 0.08 + cycle * 0.92
              orb.mesh.position.x =
                orb.baseX + Math.sin(cycle * Math.PI * 2 + orb.phase * 6) * 0.08
              const s = 0.55 + Math.sin(cycle * Math.PI) * (0.65 + overall * 0.65)
              orb.mesh.scale.setScalar(s)
              orb.mat.opacity =
                Math.sin(cycle * Math.PI) * Math.min(0.85, 0.3 + overall * 0.6)
            })

            return 1
          }

          // Smoothly settle back to stillness when music stops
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

    // ─── 4. Sculpted Acoustic Guitar (live strumming rhythm & soundhole resonance) ───
    if (modelId === "guitar") {
      const gltf = await loadGlb("/models/guitar.glb")
      const scene = gltf.scene
      enhanceGlbMaterials(scene, 0.92)

      scene.rotation.x = Math.PI / 2

      const posed = new THREE.Group()
      posed.add(scene)
      posed.rotation.set(0.05, 0.14, -0.22)

      const { wrapper: normGuitar, shadowY } = normalizeModelToStage(
        THREE,
        posed,
        1.82,
      )

      const root = new THREE.Group()
      const perfGroup = new THREE.Group()
      perfGroup.add(normGuitar)
      root.add(perfGroup)

      // Soundhole acoustic pulse rings centered bullseye over the rosette soundhole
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
        mesh.position.set(0.06, -0.42, 0.24)
        mesh.rotation.set(0.05, 0.14, -0.22)
        perfGroup.add(mesh)
        return { mesh, mat, phase: i / 3 }
      })

      const strumLight = new THREE.PointLight(0xc4b5fd, 0, 4.8)
      strumLight.position.set(-0.05, -0.22, 0.85)
      perfGroup.add(strumLight)

      const pickMeshes = collectPickMeshes(root, "guitar")

      let playClock = 0
      let prevMid = 0
      let strumImpulse = 0

      return {
        group: root,
        pickMeshes,
        shadowY,
        update(dt, _elapsed, now, _shouldAnimate, pulse) {
          const isPlaying = pulse.playingInstrument === "guitar"
          const k = expDamp(9, dt)

          if (isPlaying) {
            const { overall, bass, mid, treble } = pulse.audioLevels
            const attack = Math.max(0, mid + treble * 0.5 - prevMid)
            prevMid = mid + treble * 0.5
            if (attack > 0.09) {
              strumImpulse = Math.min(1, strumImpulse + attack * 2.8)
            }
            strumImpulse = Math.max(0, strumImpulse - dt * 3.2)

            const energy = 0.25 + overall * 0.95
            playClock += dt * (1.5 + energy * 1.4)

            // Natural strumming body bounce + string vibration micro-shimmer
            const strumRockZ =
              Math.sin(playClock * 2.4) * 0.055 * energy +
              strumImpulse * 0.045 * Math.sin(now * 0.04)
            const strumTiltX = Math.sin(playClock * 1.7) * 0.042 * energy
            const strumShiftX = Math.sin(now * 0.065) * 0.014 * (bass + strumImpulse)

            perfGroup.rotation.z += (strumRockZ - perfGroup.rotation.z) * k
            perfGroup.rotation.x += (strumTiltX - perfGroup.rotation.x) * k
            perfGroup.position.x += (strumShiftX - perfGroup.position.x) * k
            perfGroup.position.y +=
              (Math.sin(playClock * 2.4) * 0.032 * energy - perfGroup.position.y) * k

            strumLight.intensity +=
              (0.8 + overall * 2.2 + strumImpulse * 1.6 - strumLight.intensity) *
              expDamp(14, dt)

            strumRings.forEach((ring) => {
              const cycle = (playClock * 0.42 + ring.phase) % 1
              ring.mesh.scale.setScalar(0.65 + cycle * 2.35)
              ring.mesh.position.z = 0.26 + cycle * 0.52
              ring.mat.opacity =
                Math.sin(cycle * Math.PI) *
                Math.min(0.75, 0.25 + overall * 0.55 + strumImpulse * 0.25)
            })

            return 1
          }

          prevMid = 0
          strumImpulse = 0
          perfGroup.rotation.z += (0 - perfGroup.rotation.z) * k
          perfGroup.rotation.x += (0 - perfGroup.rotation.x) * k
          perfGroup.position.x += (0 - perfGroup.position.x) * k
          perfGroup.position.y += (0 - perfGroup.position.y) * k
          strumLight.intensity += (0 - strumLight.intensity) * k

          let residual =
            Math.abs(perfGroup.rotation.z) +
            Math.abs(perfGroup.rotation.x) +
            Math.abs(perfGroup.position.x) +
            Math.abs(perfGroup.position.y) +
            strumLight.intensity

          strumRings.forEach((ring) => {
            ring.mat.opacity += (0 - ring.mat.opacity) * k
            residual += ring.mat.opacity
          })
          return residual > 0.004 ? residual : 0
        },
      }
    }

    // ─── 5. Organic Bamboo Flute (live breath phrasing sway & flowing soundwaves) ───
    if (modelId === "flute") {
      const gltf = await loadGlb("/models/flute.glb")
      const scene = gltf.scene
      enhanceGlbMaterials(scene, 1.05)

      const { wrapper: normFlute } = normalizeModelToStage(THREE, scene, 1.78)

      const stageGroup = new THREE.Group()
      const perfGroup = new THREE.Group()
      perfGroup.add(normFlute)
      stageGroup.add(perfGroup)

      const waveGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.011, 10, 44))
      const waveRings = [0, 1, 2, 3].map((w) => {
        const mat = trackMat(
          new THREE.MeshBasicMaterial({
            color: w % 2 === 0 ? 0xc4b5fd : 0xe9d5ff,
            transparent: true,
            opacity: 0,
          }),
        )
        const mesh = new THREE.Mesh(waveGeo, mat)
        mesh.rotation.set(0.2, Math.PI / 2 - 0.55, 0.35)
        mesh.position.set(-0.6 + w * 0.42, -0.3 + w * 0.21, 0.08)
        perfGroup.add(mesh)
        return { mesh, mat, phase: w / 4 }
      })

      const breathLight = new THREE.PointLight(0xc4b5fd, 0, 4.5)
      breathLight.position.set(-0.35, -0.1, 0.75)
      perfGroup.add(breathLight)

      const { wrapper, shadowY } = normalizeModelToStage(THREE, stageGroup, 1.82)
      const pickMeshes = collectPickMeshes(wrapper, "flute")

      let playClock = 0
      return {
        group: wrapper,
        pickMeshes,
        shadowY,
        update(dt, _elapsed, _now, _shouldAnimate, pulse) {
          const isPlaying = pulse.playingInstrument === "flute"
          const k = expDamp(8.5, dt)

          if (isPlaying) {
            const { overall, mid, treble } = pulse.audioLevels
            const energy = 0.25 + overall * 0.95
            playClock += dt * (1.25 + energy * 1.15)

            // Graceful breath phrasing figure-8 sway as if played live
            const swayZ = Math.sin(playClock * 1.55) * 0.068 * energy
            const swayY = Math.sin(playClock * 0.95) * 0.085 * energy
            const liftY = Math.sin(playClock * 1.9) * 0.042 * energy

            perfGroup.rotation.z += (swayZ - perfGroup.rotation.z) * k
            perfGroup.rotation.y += (swayY - perfGroup.rotation.y) * k
            perfGroup.position.y += (liftY - perfGroup.position.y) * k

            breathLight.intensity +=
              (0.75 + (mid + treble) * 1.65 - breathLight.intensity) * k

            waveRings.forEach((ring) => {
              const cycle = (playClock * 0.48 + ring.phase) % 1
              ring.mesh.scale.setScalar(0.68 + cycle * (1.85 + treble * 1.1))
              ring.mat.opacity =
                Math.sin(cycle * Math.PI) * Math.min(0.78, 0.28 + overall * 0.58)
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

          waveRings.forEach((r) => {
            r.mat.opacity += (0 - r.mat.opacity) * k
            residual += r.mat.opacity
          })
          return residual > 0.004 ? residual : 0
        },
      }
    }

    // ─── 6. Cremona Violin + Live Bowing Performance Animation ───
    if (modelId === "violin") {
      const gltf = await loadGlb("/models/violin.glb")
      const scene = gltf.scene
      enhanceGlbMaterials(scene, 1.05)

      const { wrapper: normViolin } = normalizeModelToStage(THREE, scene, 1.68)

      const stageGroup = new THREE.Group()
      const posed = new THREE.Group()
      posed.add(normViolin)
      posed.rotation.set(-0.08, 0.18, -0.24)
      stageGroup.add(posed)

      // Pernambuco Bow hovering across the bridge — continuously bows during playback!
      const bowGroup = new THREE.Group()
      bowGroup.position.set(0.04, -0.22, 0.4)
      bowGroup.rotation.z = 0.24

      const woodMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x5c2414,
          roughness: 0.22,
          clearcoat: 0.85,
        }),
      )
      const ebonyMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x131318, roughness: 0.3 }),
      )
      const silverMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe2e6f0,
          metalness: 0.94,
          roughness: 0.18,
        }),
      )
      const stick = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.013, 0.019, 2.46, 10)),
        woodMat,
      )
      stick.rotation.z = Math.PI / 2
      bowGroup.add(stick)

      const hair = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.3, 0.012, 0.016)),
        trackMat(
          new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.5 }),
        ),
      )
      hair.position.set(0.02, -0.042, 0)
      bowGroup.add(hair)

      const frog = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.19, 0.06, 0.036)),
        ebonyMat,
      )
      frog.position.set(-1.04, -0.026, 0)
      bowGroup.add(frog)

      const lapping = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 10)),
        silverMat,
      )
      lapping.rotation.z = Math.PI / 2
      lapping.position.set(-0.8, 0, 0)
      bowGroup.add(lapping)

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
        trackGeo(new THREE.TorusGeometry(0.32, 0.01, 10, 44)),
        violinRingMat,
      )
      violinRing.position.set(0, -0.22, 0.34)
      posed.add(violinRing)

      const bowLight = new THREE.PointLight(0xc4b5fd, 0, 4.6)
      bowLight.position.set(0.04, -0.2, 0.85)
      posed.add(bowLight)

      const { wrapper, shadowY } = normalizeModelToStage(THREE, stageGroup, 1.78)
      const pickMeshes = collectPickMeshes(wrapper, "violin")

      let bowPhase = 0
      return {
        group: wrapper,
        pickMeshes,
        shadowY,
        update(dt, _elapsed, _now, _shouldAnimate, pulse) {
          const isPlaying = pulse.playingInstrument === "violin"
          const k = expDamp(9.5, dt)

          if (isPlaying) {
            const { overall, bass, treble } = pulse.audioLevels
            const energy = 0.3 + overall * 0.95
            // Dynamic bowing speed: expressive legato on soft notes, brisk strokes on intense passages
            bowPhase += dt * (2.6 + energy * 2.8)

            // Realistic down-bow & up-bow stroke across the strings + subtle string-crossing tilt (G-D-A-E)
            const strokeX = 0.04 + Math.sin(bowPhase) * (0.34 + energy * 0.24)
            const stringCrossAngle =
              0.24 + Math.sin(bowPhase * 0.52) * 0.14 + (treble - bass) * 0.1
            const bowY = -0.22 + Math.cos(bowPhase * 0.52) * 0.035

            bowGroup.position.x += (strokeX - bowGroup.position.x) * expDamp(15, dt)
            bowGroup.position.y += (bowY - bowGroup.position.y) * k
            bowGroup.rotation.z += (stringCrossAngle - bowGroup.rotation.z) * k

            // Soloist expressive body sway synced with bowing
            posed.rotation.z +=
              (-0.24 + Math.sin(bowPhase * 0.5) * 0.055 * energy - posed.rotation.z) *
              k
            posed.rotation.x +=
              (-0.08 + Math.cos(bowPhase * 0.5) * 0.04 * energy - posed.rotation.x) *
              k

            bowLight.intensity += (0.85 + overall * 2.2 - bowLight.intensity) * k
            const pulseCycle = (bowPhase * 0.18) % 1
            violinRing.scale.setScalar(0.72 + pulseCycle * 1.65)
            violinRingMat.opacity =
              Math.sin(pulseCycle * Math.PI) * Math.min(0.65, 0.22 + overall * 0.5)

            return 1
          }

          // Glide bow & violin smoothly back to rest pose when music ends
          bowGroup.position.x += (0.04 - bowGroup.position.x) * k
          bowGroup.position.y += (-0.22 - bowGroup.position.y) * k
          bowGroup.rotation.z += (0.24 - bowGroup.rotation.z) * k
          posed.rotation.z += (-0.24 - posed.rotation.z) * k
          posed.rotation.x += (-0.08 - posed.rotation.x) * k
          bowLight.intensity += (0 - bowLight.intensity) * k
          violinRingMat.opacity += (0 - violinRingMat.opacity) * k

          const residual =
            Math.abs(bowGroup.position.x - 0.04) +
            Math.abs(bowGroup.rotation.z - 0.24) +
            Math.abs(posed.rotation.z + 0.24) +
            bowLight.intensity +
            violinRingMat.opacity
          return residual > 0.004 ? residual : 0
        },
      }
    }

    // ─── 7. Sony Alpha A7 IV Mirrorless Camera ───
    const gltf = await loadGlb("/models/sony.glb")
    const scene = gltf.scene
    enhanceGlbMaterials(scene, 1.28)

    const { wrapper, shadowY } = normalizeModelToStage(THREE, scene, 1.82)
    const pickMeshes = collectPickMeshes(wrapper, "camera")

    const flashLight = new THREE.PointLight(0xd1fae5, 0, 12)
    flashLight.position.set(0.35, 0.65, 1.65)
    wrapper.add(flashLight)

    return {
      group: wrapper,
      pickMeshes,
      shadowY,
      update(dt, _elapsed, _now, _shouldAnimate, pulse) {
        const p = pulse.cameraShutterPulse
        const k = expDamp(12, dt)
        if (p > 0.005) {
          const flashBurst = Math.pow(p, 2.8)
          flashLight.intensity = flashBurst * 12
          wrapper.position.z = -Math.sin(p * Math.PI) * 0.08
          wrapper.rotation.x = -Math.sin(p * Math.PI) * 0.04
          return p
        }
        flashLight.intensity = 0
        wrapper.position.z += (0 - wrapper.position.z) * k
        wrapper.rotation.x += (0 - wrapper.rotation.x) * k
        return 0
      },
    }
  }
}
