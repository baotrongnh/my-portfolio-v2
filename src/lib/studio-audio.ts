// Audio engine for the 3D Hero Studio:
// - Real MP3 playback for the 4 musical instruments (/audio/{piano,guitar,flute,violin}.mp3)
//   with Web Audio AnalyserNode real-time frequency energy driving live 3D playing animations
//   and clean pause/resume coordination with BackgroundMusic.
// - Synthesized Web Audio SFX for MacBook build, IT Audit scan, and Sony camera shutter.

export type InstrumentModelId = "piano" | "guitar" | "flute" | "violin"

export const INSTRUMENT_AUDIO_SRC: Record<InstrumentModelId, string> = {
  piano: "/audio/piano.mp3",
  guitar: "/audio/guitar.mp3",
  flute: "/audio/flute.mp3",
  violin: "/audio/violin.mp3",
}

export const BGM_SUPPRESS_EVENT = "nhbt:bgm-suppress"
export const BGM_RELEASE_EVENT = "nhbt:bgm-release"
export const GLOBAL_MUTE_EVENT = "nhbt:global-mute"

export interface LiveAudioLevels {
  overall: number
  bass: number
  mid: number
  treble: number
}

const ZERO_LEVELS: LiveAudioLevels = { overall: 0, bass: 0, mid: 0, treble: 0 }

let sharedAudioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!Ctx) return null
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx()
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {})
  }
  return sharedAudioCtx
}

// ─── Real Instrument MP3 Player + Real-Time FFT Analyser ────────────────────
interface CachedTrack {
  audio: HTMLAudioElement
  analyser: AnalyserNode | null
  freqData: Uint8Array<ArrayBuffer> | null
}

const trackCache = new Map<InstrumentModelId, CachedTrack>()
let currentInstrument: InstrumentModelId | null = null
let currentOnEnd: (() => void) | null = null

function dispatchBgmEvent(name: string) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(name))
}

function getOrCreateTrack(id: InstrumentModelId): CachedTrack {
  const existing = trackCache.get(id)
  if (existing) return existing

  const audio = new Audio(INSTRUMENT_AUDIO_SRC[id])
  audio.preload = "none"
  audio.volume = 0.78

  let analyser: AnalyserNode | null = null
  let freqData: Uint8Array<ArrayBuffer> | null = null

  try {
    const ctx = getAudioContext()
    if (ctx) {
      const source = ctx.createMediaElementSource(audio)
      analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.76
      source.connect(analyser)
      analyser.connect(ctx.destination)
      freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount))
    }
  } catch {
    // Fallback cleanly to plain HTMLAudioElement playback if Web Audio node fails
    analyser = null
    freqData = null
  }

  const entry: CachedTrack = { audio, analyser, freqData }

  audio.addEventListener("ended", () => {
    if (currentInstrument !== id) return
    currentInstrument = null
    const cb = currentOnEnd
    currentOnEnd = null
    dispatchBgmEvent(BGM_RELEASE_EVENT)
    cb?.()
  })

  trackCache.set(id, entry)
  return entry
}

export function getPlayingInstrument(): InstrumentModelId | null {
  return currentInstrument
}

export function stopInstrumentTrack(resumeBgm = true) {
  if (!currentInstrument) return
  const id = currentInstrument
  currentInstrument = null
  const cb = currentOnEnd
  currentOnEnd = null

  const entry = trackCache.get(id)
  if (entry) {
    entry.audio.pause()
    entry.audio.currentTime = 0
  }

  if (resumeBgm) {
    dispatchBgmEvent(BGM_RELEASE_EVENT)
  }
  cb?.()
}

export function playInstrumentTrack(
  id: InstrumentModelId,
  onStoppedOrEnded?: () => void,
): boolean {
  // Clicking the same playing instrument toggles playback off and resumes BGM
  if (currentInstrument === id) {
    stopInstrumentTrack(true)
    return false
  }

  // Stop any previously playing instrument without briefly resuming BGM in between
  if (currentInstrument) {
    stopInstrumentTrack(false)
  }

  // Synchronously suppress BGM BEFORE playback starts (prevents first-click race!)
  dispatchBgmEvent(BGM_SUPPRESS_EVENT)

  const ctx = getAudioContext()
  if (ctx?.state === "suspended") {
    ctx.resume().catch(() => {})
  }

  const entry = getOrCreateTrack(id)
  entry.audio.currentTime = 0
  currentInstrument = id
  currentOnEnd = onStoppedOrEnded ?? null

  entry.audio.play().catch(() => {
    if (currentInstrument === id) {
      currentInstrument = null
      const cb = currentOnEnd
      currentOnEnd = null
      dispatchBgmEvent(BGM_RELEASE_EVENT)
      cb?.()
    }
  })

  return true
}

/**
 * Samples live normalized audio energy [0..1] across bass, mid, and treble bands
 * from the currently playing instrument track to drive lifelike 3D motion.
 */
export function sampleInstrumentAudioLevels(
  id: InstrumentModelId,
): LiveAudioLevels {
  if (currentInstrument !== id) return ZERO_LEVELS
  const entry = trackCache.get(id)
  if (!entry || entry.audio.paused || entry.audio.ended) return ZERO_LEVELS

  if (!entry.analyser || !entry.freqData) {
    // Graceful rhythmic fallback if AnalyserNode is unavailable
    const t = entry.audio.currentTime
    const wave = 0.45 + 0.35 * Math.sin(t * 6.2) * Math.sin(t * 2.1)
    return { overall: wave, bass: wave, mid: wave, treble: wave }
  }

  entry.analyser.getByteFrequencyData(entry.freqData)
  const bins = entry.freqData
  const n = bins.length // 128 bins (~0Hz to 22kHz)

  let bassSum = 0
  let midSum = 0
  let trebleSum = 0
  for (let i = 1; i < 10 && i < n; i++) bassSum += bins[i]
  for (let i = 10; i < 38 && i < n; i++) midSum += bins[i]
  for (let i = 38; i < 86 && i < n; i++) trebleSum += bins[i]

  const bass = Math.min(1, bassSum / (9 * 210))
  const mid = Math.min(1, midSum / (28 * 190))
  const treble = Math.min(1, trebleSum / (48 * 150))
  const overall = Math.min(1, bass * 0.35 + mid * 0.45 + treble * 0.2)

  return { overall, bass, mid, treble }
}

// ─── Mechanical Camera Shutter Click (Sony α7 IV) ───────────────────────────
export function playCameraShutter(volume = 0.16) {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime

  const makeSnap = (
    offset: number,
    centerFreq: number,
    dur: number,
    gainPeak: number,
  ) => {
    const len = Math.floor(ctx.sampleRate * dur)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < len; i++) {
      const decay = Math.exp(-i / (len * 0.22))
      ch[i] = (Math.random() * 2 - 1) * decay
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    const bp = ctx.createBiquadFilter()
    bp.type = "bandpass"
    bp.frequency.setValueAtTime(centerFreq, now + offset)
    bp.Q.setValueAtTime(1.1, now + offset)
    const g = ctx.createGain()
    g.gain.setValueAtTime(gainPeak, now + offset)
    src.connect(bp)
    bp.connect(g)
    g.connect(ctx.destination)
    src.start(now + offset)
  }

  makeSnap(0, 2600, 0.032, volume)
  makeSnap(0.042, 1650, 0.045, volume * 0.72)
}

// ─── Subtle UI Pulse for Code Build & IT Audit Scan ─────────────────────────
export function playSoftPulseTone(freq = 587.33, volume = 0.07) {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const env = ctx.createGain()
  osc.type = "sine"
  osc.frequency.setValueAtTime(freq, now)
  osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.14)

  env.gain.setValueAtTime(0.0001, now)
  env.gain.linearRampToValueAtTime(volume, now + 0.015)
  env.gain.exponentialRampToValueAtTime(0.0001, now + 0.24)

  osc.connect(env)
  env.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.26)
}
