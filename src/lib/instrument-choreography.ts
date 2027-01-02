import type { InstrumentModelId, LiveAudioLevels } from "./studio-audio"

interface TrackChoreographyData {
  duration: number
  onsets: number[]
  rms: number[]
  pitch: number[]
  spread: number[]
}

interface ChoreographyPayload {
  fps: number
  tracks: Record<InstrumentModelId, TrackChoreographyData>
}

export interface ChoreographyFrame {
  /** True when the track is actively producing musical sound (false on rests/breaths). */
  isSounding: boolean
  /** Combined loudness envelope [0..1]. */
  energy: number
  /** Log-frequency normalized pitch brightness [0..1] (0 = lowest register, 1 = highest). */
  pitch: number
  /** Spectral bandwidth [0..1] (low = single note / fingerpick, high = full chord / rich harmonic). */
  spread: number
  /** Index of the current musical note/bow/strum event (increments on every onset). */
  noteIndex: number
  /** Normalized progress [0..1] between current onset and next onset. */
  noteProgress: number
  /** Duration in seconds of the current note/phrase segment. */
  noteDuration: number
  /** Sharp exponential impulse [0..1] decaying rapidly right after each onset. */
  onsetImpulse: number
}

export const IDLE_CHOREOGRAPHY: ChoreographyFrame = {
  isSounding: false,
  energy: 0,
  pitch: 0.5,
  spread: 0.3,
  noteIndex: 0,
  noteProgress: 0,
  noteDuration: 0.5,
  onsetImpulse: 0,
}

let cachedPayload: ChoreographyPayload | null = null
let fetchPromise: Promise<void> | null = null

/**
 * Lazy-loads /audio/choreography.json (~18KB gzipped) ONLY when the user enters Music mode.
 * Zero network cost on initial Tech landing page.
 */
export function preloadChoreography() {
  if (typeof window === "undefined" || cachedPayload || fetchPromise) return
  fetchPromise = fetch("/audio/choreography.json?v=2")
    .then((res) => (res.ok ? (res.json() as Promise<ChoreographyPayload>) : null))
    .then((data) => {
      if (data && data.tracks) {
        cachedPayload = data
      }
    })
    .catch(() => {
      // Gracefully fall back to live Web Audio FFT if choreography file is unavailable
    })
    .finally(() => {
      fetchPromise = null
    })
}

function lerpArray(arr: number[], exactIdx: number): number {
  const n = arr.length
  if (n === 0) return 0
  const i0 = Math.max(0, Math.min(n - 1, Math.floor(exactIdx)))
  const i1 = Math.min(n - 1, i0 + 1)
  const frac = exactIdx - i0
  return (arr[i0] + (arr[i1] - arr[i0]) * frac) / 100
}

/** Binary search for the largest onset <= time. Returns -1 if before first onset. */
function findOnsetIndex(onsets: number[], time: number): number {
  let lo = 0
  let hi = onsets.length - 1
  let ans = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (onsets[mid] <= time) {
      ans = mid
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  return ans
}

/**
 * Samples the exact synchronized musical frame for the active instrument at `currentTime`,
 * seamlessly blending pre-analyzed PCM features with real-time FFT micro-detail.
 * Automatically falls back to live FFT if the user swaps in a custom MP3 with a different duration.
 */
export function sampleChoreography(
  id: InstrumentModelId,
  currentTime: number,
  duration: number,
  liveLevels: LiveAudioLevels,
): ChoreographyFrame {
  const track = cachedPayload?.tracks[id]
  const fps = cachedPayload?.fps ?? 20

  // Fallback if choreography hasn't loaded yet or user replaced the MP3 with a different file
  const durationMatches =
    track &&
    (!Number.isFinite(duration) ||
      duration <= 0 ||
      Math.abs(duration - track.duration) <= 2.0)

  if (!track || !durationMatches) {
    const energy = liveLevels.overall
    const isSounding = energy > 0.05
    const bandSum = liveLevels.bass + liveLevels.mid + liveLevels.treble + 0.001
    const pitch = Math.max(
      0,
      Math.min(1, (liveLevels.mid * 0.5 + liveLevels.treble * 1.0) / bandSum),
    )
    const noteDur = 0.65
    const noteIndex = Math.floor(currentTime / noteDur)
    const noteProgress = (currentTime % noteDur) / noteDur
    return {
      isSounding,
      energy,
      pitch,
      spread: Math.min(1, (liveLevels.bass + liveLevels.treble) * 0.75),
      noteIndex,
      noteProgress,
      noteDuration: noteDur,
      onsetImpulse: Math.exp(-noteProgress * 6) * energy,
    }
  }

  const exactFrame = Math.max(0, currentTime * fps)
  const rms = lerpArray(track.rms, exactFrame)
  const pitch = lerpArray(track.pitch, exactFrame)
  const spread = lerpArray(track.spread, exactFrame)

  // Blend exact pre-analyzed loudness with live Web Audio FFT micro-dynamics
  const energy = Math.min(1, rms * 0.72 + liveLevels.overall * 0.38)
  // Violin hall reverb tails hover ~0.04-0.13; lift bow cleanly during real breath pauses
  const restFloor = id === "violin" ? 0.135 : 0.065
  const isSounding = rms > restFloor || liveLevels.overall > restFloor + 0.045

  const onsets = track.onsets
  const rawIdx = findOnsetIndex(onsets, currentTime)
  const noteIndex = rawIdx < 0 ? 0 : rawIdx
  const currOnset = rawIdx >= 0 ? onsets[rawIdx] : (onsets[0] ?? 0)
  const nextOnset =
    rawIdx < 0
      ? (onsets[1] ?? Math.min(track.duration, currOnset + 1.6))
      : rawIdx + 1 < onsets.length
        ? onsets[rawIdx + 1]
        : Math.min(track.duration, currOnset + 1.6)
  const noteDuration = Math.max(0.14, Math.min(3.6, nextOnset - currOnset))
  const elapsedInNote = Math.max(0, currentTime - currOnset)
  const noteProgress = Math.max(0, Math.min(1, elapsedInNote / noteDuration))
  const onsetImpulse = isSounding ? Math.exp(-elapsedInNote * 7.8) : 0

  return {
    isSounding,
    energy,
    pitch,
    spread,
    noteIndex,
    noteProgress,
    noteDuration,
    onsetImpulse,
  }
}
