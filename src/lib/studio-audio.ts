// Audio engine for the 3D Hero Studio:
// - Real MP3 playback for the 4 musical instruments (/audio/{piano,guitar,flute,violin}.mp3)
//   with automatic leading-silence detection + pre-buffering right at the first audible note
//   (instant zero-silence start on click), Web Audio AnalyserNode FFT energy for live 3D
//   playing animations, and smooth pause/resume handoff with BackgroundMusic.
// - Synthesized Web Audio SFX for MacBook build, IT Audit scan, and Sony camera shutter.

import { preloadChoreography } from "./instrument-choreography"

export type InstrumentModelId = "piano" | "guitar" | "flute" | "violin"

const INSTRUMENT_AUDIO_SRC: Record<InstrumentModelId, string> = {
  piano: "/audio/piano.mp3",
  guitar: "/audio/guitar.mp3",
  flute: "/audio/flute.mp3",
  violin: "/audio/violin.mp3",
}

// Verified exact onset / non-silent end bounds (seconds) for the bundled tracks.
// Dynamic PCM leading-silence probing also runs automatically on the first 256KB
// so any replaced MP3 file automatically skips its own leading silence too.
const DEFAULT_TRACK_TRIM: Record<
  InstrumentModelId,
  { start: number; end: number | null; expectedDuration: number }
> = {
  piano: { start: 2.45, end: 208.1, expectedDuration: 215.6 },
  guitar: { start: 0.85, end: null, expectedDuration: 27.19 },
  flute: { start: 1.3, end: 69.5, expectedDuration: 72.54 },
  violin: { start: 0.09, end: 117.4, expectedDuration: 118.0 },
}

export const BGM_SUPPRESS_EVENT = "nhbt:bgm-suppress"
export const BGM_RELEASE_EVENT = "nhbt:bgm-release"
export const GLOBAL_MUTE_EVENT = "nhbt:global-mute"
export const INSTRUMENT_PLAY_CHANGE_EVENT = "nhbt:instrument-play-change"

function dispatchInstrumentChange(id: InstrumentModelId | null) {
  if (typeof window === "undefined") return
  window.dispatchEvent(
    new CustomEvent<InstrumentModelId | null>(INSTRUMENT_PLAY_CHANGE_EVENT, {
      detail: id,
    }),
  )
}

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

// ─── Real Instrument MP3 Player + Auto-Silence Trim + Real-Time FFT ────────
interface CachedTrack {
  audio: HTMLAudioElement
  analyser: AnalyserNode | null
  freqData: Uint8Array<ArrayBuffer> | null
  sourceConnected: boolean
  trimStart: number
  trimEnd: number | null
  probedSilence: boolean
}

const trackCache = new Map<InstrumentModelId, CachedTrack>()
let currentInstrument: InstrumentModelId | null = null
let currentOnEnd: (() => void) | null = null

function dispatchBgmEvent(name: string) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(name))
}

function connectAnalyserIfReady(entry: CachedTrack) {
  if (entry.sourceConnected) return
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    const source = ctx.createMediaElementSource(entry.audio)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.76
    source.connect(analyser)
    analyser.connect(ctx.destination)
    entry.analyser = analyser
    entry.freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount))
    entry.sourceConnected = true
  } catch {
    // Fallback cleanly to plain HTMLAudioElement playback
    entry.sourceConnected = true
  }
}

/**
 * Probes the first 256 KB (~8-12s) of any instrument MP3 via OfflineAudioContext
 * to automatically find the exact first audible note (peak > 0.016, backed off 15ms).
 * Runs without requiring a user gesture and works automatically even if MP3s are replaced.
 */
async function probeLeadingSilence(id: InstrumentModelId, entry: CachedTrack) {
  if (entry.probedSilence || typeof window === "undefined") return
  entry.probedSilence = true

  try {
    const OfflineCtx =
      window.OfflineAudioContext ||
      (window as unknown as {
        webkitOfflineAudioContext?: typeof OfflineAudioContext
      }).webkitOfflineAudioContext
    if (!OfflineCtx) return

    const res = await fetch(INSTRUMENT_AUDIO_SRC[id], {
      headers: { Range: "bytes=0-262143" },
    })
    if (!res.ok) return
    const buf = await res.arrayBuffer()
    const offline = new OfflineCtx(1, 1, 44100)
    const decoded = await offline.decodeAudioData(buf)

    const left = decoded.getChannelData(0)
    const right = decoded.numberOfChannels > 1 ? decoded.getChannelData(1) : left
    const threshold = 0.016
    let firstSample = -1
    for (let i = 0; i < left.length; i++) {
      if (Math.abs(left[i]) > threshold || Math.abs(right[i]) > threshold) {
        firstSample = i
        break
      }
    }

    if (firstSample >= 0) {
      const detectedStart = Math.max(0, firstSample / decoded.sampleRate - 0.015)
      entry.trimStart = detectedStart
      // Pre-park the idle audio head right at the first audible note
      if (
        currentInstrument !== id &&
        entry.audio.paused &&
        entry.audio.readyState >= 1
      ) {
        try {
          entry.audio.currentTime = detectedStart
        } catch {
          // Ignore seek errors while media initializes
        }
      }
    }
  } catch {
    // Keep verified DEFAULT_TRACK_TRIM[id] on any range/decode fallback
  }
}

function finishCurrentTrack(id: InstrumentModelId) {
  if (currentInstrument !== id) return
  currentInstrument = null
  const cb = currentOnEnd
  currentOnEnd = null

  const entry = trackCache.get(id)
  if (entry) {
    entry.audio.pause()
    try {
      entry.audio.currentTime = entry.trimStart
    } catch {
      // Ignore if metadata unavailable
    }
  }

  dispatchInstrumentChange(null)
  dispatchBgmEvent(BGM_RELEASE_EVENT)
  cb?.()
}

function getOrCreateTrack(id: InstrumentModelId): CachedTrack {
  const existing = trackCache.get(id)
  if (existing) return existing

  const defaults = DEFAULT_TRACK_TRIM[id]
  const audio = new Audio(INSTRUMENT_AUDIO_SRC[id])
  audio.preload = "auto"
  audio.volume = 0.78

  const entry: CachedTrack = {
    audio,
    analyser: null,
    freqData: null,
    sourceConnected: false,
    trimStart: defaults.start,
    trimEnd: defaults.end,
    probedSilence: false,
  }

  // Park playback head right at the first musical note as soon as metadata arrives
  audio.addEventListener("loadedmetadata", () => {
    // If the user swapped in a different MP3 file, disable bundled trailing trimEnd
    if (
      audio.duration &&
      Number.isFinite(audio.duration) &&
      Math.abs(audio.duration - defaults.expectedDuration) > 1.2
    ) {
      entry.trimEnd = null
    }
    if (currentInstrument !== id && audio.paused) {
      try {
        const clamped = Math.min(
          entry.trimStart,
          Math.max(0, (audio.duration || 0) - 0.1),
        )
        audio.currentTime = clamped
      } catch {
        // Ignore seek error
      }
    }
  })

  // Cut trailing silence cleanly so music ends crisply and BGM resumes immediately
  audio.addEventListener("timeupdate", () => {
    if (currentInstrument !== id) return
    if (entry.trimEnd !== null && audio.currentTime >= entry.trimEnd) {
      finishCurrentTrack(id)
    }
  })

  audio.addEventListener("ended", () => {
    finishCurrentTrack(id)
  })

  trackCache.set(id, entry)
  return entry
}

/**
 * Pre-buffers ONLY the currently viewed musical instrument (never runs in Tech/Photo mode)
 * and parks its playhead right on the first audible note for instant zero-silence start.
 */
export function preloadInstrumentTrack(id: InstrumentModelId) {
  if (typeof window === "undefined") return
  preloadChoreography()
  const entry = getOrCreateTrack(id)
  if (entry.audio.readyState === 0) {
    entry.audio.load()
  }
  void probeLeadingSilence(id, entry)
}

export function getInstrumentPlaybackState(id: InstrumentModelId): {
  currentTime: number
  duration: number
  playing: boolean
} {
  if (currentInstrument !== id) {
    return { currentTime: 0, duration: 0, playing: false }
  }
  const entry = trackCache.get(id)
  if (!entry || entry.audio.paused || entry.audio.ended) {
    return { currentTime: 0, duration: 0, playing: false }
  }
  return {
    currentTime: entry.audio.currentTime || 0,
    duration: Number.isFinite(entry.audio.duration) ? entry.audio.duration : 0,
    playing: true,
  }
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
    if (entry.audio.readyState >= 1) {
      try {
        entry.audio.currentTime = entry.trimStart
      } catch {
        // Ignore seek error
      }
    }
  }

  dispatchInstrumentChange(null)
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
  connectAnalyserIfReady(entry)
  void probeLeadingSilence(id, entry)

  currentInstrument = id
  currentOnEnd = onStoppedOrEnded ?? null
  dispatchInstrumentChange(id)

  const startAtFirstNote = () => {
    if (currentInstrument !== id) return
    const targetStart =
      entry.audio.duration && Number.isFinite(entry.audio.duration)
        ? Math.min(entry.trimStart, Math.max(0, entry.audio.duration - 0.1))
        : entry.trimStart

    // Only seek if not already parked right at the first note (saves seek latency!)
    if (Math.abs(entry.audio.currentTime - targetStart) > 0.04) {
      try {
        entry.audio.currentTime = targetStart
      } catch {
        // Ignore seek error
      }
    }

    entry.audio.play().catch(() => {
      if (currentInstrument === id) {
        finishCurrentTrack(id)
      }
    })
  }

  if (entry.audio.readyState >= 1) {
    startAtFirstNote()
  } else {
    entry.audio.addEventListener("loadedmetadata", startAtFirstNote, {
      once: true,
    })
    entry.audio.load()
  }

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
    const t = entry.audio.currentTime
    const wave = 0.45 + 0.35 * Math.sin(t * 6.2) * Math.sin(t * 2.1)
    return { overall: wave, bass: wave, mid: wave, treble: wave }
  }

  entry.analyser.getByteFrequencyData(entry.freqData)
  const bins = entry.freqData
  const n = bins.length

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
