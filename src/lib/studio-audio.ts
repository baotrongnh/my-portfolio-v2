// Lightweight, zero-dependency Web Audio synthesizer for all 7 interactive 3D Hero models.
// AudioContext initializes lazily ONLY on explicit user click/tap.

let sharedAudioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx()
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {})
  }
  return sharedAudioCtx
}

// ─── Grand Piano (warm multi-harmonic tone) ─────────────────────────────────
export function playPianoFrequency(freq: number, volume = 0.16, duration = 1.45) {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const master = ctx.createGain()
  const filter = ctx.createBiquadFilter()
  filter.type = "lowpass"
  filter.frequency.setValueAtTime(Math.min(freq * 6.5, 4400), now)
  filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.5, 480), now + duration * 0.72)

  master.gain.setValueAtTime(0.0001, now)
  master.gain.linearRampToValueAtTime(volume, now + 0.01)
  master.gain.exponentialRampToValueAtTime(volume * 0.36, now + 0.24)
  master.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  filter.connect(master)
  master.connect(ctx.destination)

  const harmonics: Array<{ ratio: number; type: OscillatorType; gain: number }> = [
    { ratio: 1, type: "triangle", gain: 0.72 },
    { ratio: 2, type: "sine", gain: 0.26 },
    { ratio: 3, type: "sine", gain: 0.09 },
    { ratio: 4, type: "sine", gain: 0.03 },
  ]

  harmonics.forEach((h) => {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = h.type
    osc.frequency.setValueAtTime(freq * h.ratio, now)
    g.gain.setValueAtTime(h.gain, now)
    osc.connect(g)
    g.connect(filter)
    osc.start(now)
    osc.stop(now + duration + 0.05)
  })
}

// ─── Acoustic Guitar (standard E2 A2 D3 G3 B3 E4 warm nylon/steel pluck) ────
export const GUITAR_STRING_FREQS = [164.81, 220.0, 293.66, 392.0, 493.88, 659.25] as const
export const GUITAR_STRING_NOTES = ["E3", "A3", "D4", "G4", "B4", "E5"] as const

export function playGuitarString(stringIndex: number, volume = 0.14) {
  const ctx = getAudioContext()
  if (!ctx) return

  const freq = GUITAR_STRING_FREQS[stringIndex % GUITAR_STRING_FREQS.length]
  const now = ctx.currentTime
  const duration = 1.3

  const osc = ctx.createOscillator()
  const oscHarm = ctx.createOscillator()
  osc.type = "triangle"
  oscHarm.type = "sawtooth"
  osc.frequency.setValueAtTime(freq, now)
  oscHarm.frequency.setValueAtTime(freq * 2, now)

  const bodyFilter = ctx.createBiquadFilter()
  bodyFilter.type = "lowpass"
  bodyFilter.frequency.setValueAtTime(Math.min(freq * 7, 3200), now)
  bodyFilter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 340), now + 0.45)

  const harmGain = ctx.createGain()
  harmGain.gain.setValueAtTime(0.24, now)
  harmGain.gain.exponentialRampToValueAtTime(0.01, now + 0.25)

  const env = ctx.createGain()
  env.gain.setValueAtTime(0.0001, now)
  env.gain.linearRampToValueAtTime(volume, now + 0.006) // crisp finger pluck attack
  env.gain.exponentialRampToValueAtTime(volume * 0.42, now + 0.18)
  env.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(bodyFilter)
  oscHarm.connect(harmGain)
  harmGain.connect(bodyFilter)
  bodyFilter.connect(env)
  env.connect(ctx.destination)

  osc.start(now)
  oscHarm.start(now)
  osc.stop(now + duration + 0.05)
  oscHarm.stop(now + duration + 0.05)
}

// ─── Bamboo / Concert Flute (airy sine + breath filter + gentle vibrato) ───
export const FLUTE_PHRASE = [
  { note: "D5", freq: 587.33 },
  { note: "E5", freq: 659.25 },
  { note: "G5", freq: 783.99 },
  { note: "A5", freq: 880.0 },
  { note: "D6", freq: 1174.66 },
] as const

export function playFluteNote(freq: number, volume = 0.11, duration = 0.62) {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const overtone = ctx.createOscillator()
  osc.type = "sine"
  overtone.type = "sine"
  osc.frequency.setValueAtTime(freq, now)
  overtone.frequency.setValueAtTime(freq * 2, now)

  // Gentle natural vibrato
  const lfo = ctx.createOscillator()
  const lfoGain = ctx.createGain()
  lfo.frequency.setValueAtTime(5.2, now)
  lfoGain.gain.setValueAtTime(freq * 0.008, now)
  lfo.connect(lfoGain)
  lfoGain.connect(osc.frequency)

  const overtoneGain = ctx.createGain()
  overtoneGain.gain.setValueAtTime(0.14, now)

  // Soft breath air noise burst
  const noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate)
  const data = noiseBuf.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.25
  }
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuf
  const breathFilter = ctx.createBiquadFilter()
  breathFilter.type = "bandpass"
  breathFilter.frequency.setValueAtTime(freq * 1.5, now)
  breathFilter.Q.setValueAtTime(2.4, now)
  const breathGain = ctx.createGain()
  breathGain.gain.setValueAtTime(0.0001, now)
  breathGain.gain.linearRampToValueAtTime(volume * 0.22, now + 0.05)
  breathGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)

  const env = ctx.createGain()
  env.gain.setValueAtTime(0.0001, now)
  env.gain.linearRampToValueAtTime(volume, now + 0.065)
  env.gain.setValueAtTime(volume * 0.85, now + duration * 0.55)
  env.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(env)
  overtone.connect(overtoneGain)
  overtoneGain.connect(env)
  noise.connect(breathFilter)
  breathFilter.connect(breathGain)
  breathGain.connect(ctx.destination)
  env.connect(ctx.destination)

  osc.start(now)
  overtone.start(now)
  lfo.start(now)
  noise.start(now)
  osc.stop(now + duration + 0.05)
  overtone.stop(now + duration + 0.05)
  lfo.stop(now + duration + 0.05)
  noise.stop(now + 0.25)
}

// ─── Violin (open G3, D4, A4, E5 strings) ──────────────────────────────────
export const VIOLIN_STRING_FREQS = [196.0, 293.66, 440.0, 659.25] as const

export function playViolinString(stringIndex: number, volume = 0.13) {
  const ctx = getAudioContext()
  if (!ctx) return

  const freq = VIOLIN_STRING_FREQS[stringIndex % VIOLIN_STRING_FREQS.length]
  const now = ctx.currentTime
  const duration = 1.15

  const osc1 = ctx.createOscillator()
  const osc2 = ctx.createOscillator()
  osc1.type = "sawtooth"
  osc2.type = "triangle"
  osc1.frequency.setValueAtTime(freq, now)
  osc2.frequency.setValueAtTime(freq * 1.002, now)

  const bodyFilter = ctx.createBiquadFilter()
  bodyFilter.type = "bandpass"
  bodyFilter.frequency.setValueAtTime(Math.min(freq * 2.2, 1800), now)
  bodyFilter.Q.setValueAtTime(1.4, now)

  const lowpass = ctx.createBiquadFilter()
  lowpass.type = "lowpass"
  lowpass.frequency.setValueAtTime(2400, now)
  lowpass.frequency.exponentialRampToValueAtTime(780, now + duration)

  const env = ctx.createGain()
  env.gain.setValueAtTime(0.0001, now)
  env.gain.linearRampToValueAtTime(volume, now + 0.025)
  env.gain.exponentialRampToValueAtTime(volume * 0.4, now + 0.3)
  env.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc1.connect(bodyFilter)
  osc2.connect(lowpass)
  bodyFilter.connect(lowpass)
  lowpass.connect(env)
  env.connect(ctx.destination)

  osc1.start(now)
  osc2.start(now)
  osc1.stop(now + duration + 0.05)
  osc2.stop(now + duration + 0.05)
}

// ─── Mechanical Camera Shutter Click ────────────────────────────────────────
export function playCameraShutter(volume = 0.16) {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime

  // Stage 1: Crisp front curtain mechanical snap
  const makeSnap = (offset: number, centerFreq: number, dur: number, gainPeak: number) => {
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
