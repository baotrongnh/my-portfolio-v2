export interface GalleryPhotoExif {
  camera?: string
  shutter?: string
  aperture?: string
  iso?: string
  focalLength?: string
}

export interface GalleryPhoto {
  src: string
  filename: string
  title: string
  exif?: GalleryPhotoExif
}

export type DecodedGalleryImage = ImageBitmap | HTMLImageElement

export interface DrawnGalleryShot {
  photo: GalleryPhoto
  image: DecodedGalleryImage
  seen: number
  total: number
}

// Persistent non-repeating Shuffle-Bag + navigable history stack across clicks
let cachedPhotos: GalleryPhoto[] | null = null
let listFetchPromise: Promise<GalleryPhoto[]> | null = null
let shuffledDeck: number[] = []
let lastDrawnIdx: number | null = null
let history: number[] = []
let historyCursor = -1
let backgroundWarmStarted = false
const imageCache = new Map<string, Promise<DecodedGalleryImage>>()

function buildShuffledDeck(count: number, avoidTopIdx: number | null): number[] {
  const deck = Array.from({ length: count }, (_, i) => i)
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = deck[i]
    deck[i] = deck[j]
    deck[j] = tmp
  }
  // Since we pop() from the end, prevent repeating the very last shown photo across deck boundaries
  if (count >= 2 && avoidTopIdx !== null && deck[deck.length - 1] === avoidTopIdx) {
    const swapIdx = Math.floor(Math.random() * (deck.length - 1))
    const tmp = deck[deck.length - 1]
    deck[deck.length - 1] = deck[swapIdx]
    deck[swapIdx] = tmp
  }
  return deck
}

function loadDecodedImage(url: string): Promise<DecodedGalleryImage> {
  return new Promise<DecodedGalleryImage>((resolve, reject) => {
    const img = new window.Image()
    img.decoding = "async"
    img.onload = () => {
      // Promote to off-main-thread GPU-ready ImageBitmap when supported so canvas drawImage is < 0.5ms!
      if (typeof window.createImageBitmap === "function") {
        window
          .createImageBitmap(img)
          .then((bitmap) => resolve(bitmap))
          .catch(() => resolve(img))
        return
      }
      if (typeof img.decode === "function") {
        img.decode().catch(() => {}).finally(() => resolve(img))
      } else {
        resolve(img)
      }
    }
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`))
    img.src = url
  })
}

function preloadImageElement(src: string): Promise<DecodedGalleryImage> {
  const existing = imageCache.get(src)
  if (existing) return existing

  // Route full-res camera photos (often 6-15MB) through Next.js sharp optimizer at 1920px AVIF/WebP
  // (full Retina quality on 1536x1024 3D LCD with ultra-fast decode!), with clean fallback to direct src.
  const optimizedUrl = `/_next/image?url=${encodeURIComponent(src)}&w=1920&q=85`
  const promise = loadDecodedImage(optimizedUrl)
    .catch(() => loadDecodedImage(src))
    .catch((err) => {
      imageCache.delete(src)
      throw err
    })

  imageCache.set(src, promise)
  return promise
}

async function fetchGalleryList(forceRefresh = false): Promise<GalleryPhoto[]> {
  if (!forceRefresh && cachedPhotos) return cachedPhotos
  if (!forceRefresh && listFetchPromise) return listFetchPromise

  listFetchPromise = fetch("/api/gallery")
    .then((res) => (res.ok ? (res.json() as Promise<{ photos?: GalleryPhoto[] }>) : { photos: [] }))
    .then((data) => {
      const list = Array.isArray(data.photos) ? data.photos : []
      if (!cachedPhotos || cachedPhotos.length !== list.length) {
        shuffledDeck = []
        history = []
        historyCursor = -1
        backgroundWarmStarted = false
      }
      cachedPhotos = list
      return list
    })
    .catch(() => {
      cachedPhotos = []
      return []
    })
    .finally(() => {
      listFetchPromise = null
    })

  return listFetchPromise
}

/**
 * Gently pre-warms remaining gallery photos one by one during browser idle time so
 * every shutter click & next/prev flip renders in < 1ms without waiting for first-time Sharp encoding.
 */
function warmRemainingSequentially(list: GalleryPhoto[], order: number[]) {
  if (backgroundWarmStarted || order.length === 0) return
  backgroundWarmStarted = true

  let cursor = 0
  const scheduleNext = () => {
    if (cursor >= order.length) return
    const photo = list[order[cursor]]
    cursor += 1
    if (!photo) {
      scheduleNext()
      return
    }
    const run = () => {
      void preloadImageElement(photo.src)
        .catch(() => {})
        .finally(() => {
          window.setTimeout(scheduleNext, 160)
        })
    }
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
    }
    if (typeof win.requestIdleCallback === "function") {
      win.requestIdleCallback(run, { timeout: 1500 })
    } else {
      window.setTimeout(run, 180)
    }
  }

  scheduleNext()
}

/**
 * Warms /api/gallery + prepares the shuffled deck + pre-decodes upcoming photos into RAM
 * so clicking the Sony camera renders full Retina photos onto its 3D LCD with zero lag!
 */
export function warmPhotoGallery(): void {
  if (typeof window === "undefined") return
  void fetchGalleryList(false).then((list) => {
    if (list.length === 0) return
    if (shuffledDeck.length === 0) {
      shuffledDeck = buildShuffledDeck(list.length, lastDrawnIdx)
    }
    // Immediately warm the top 2 cards in the shuffled deck, then trickle-warm the rest on idle
    const reversedOrder = [...shuffledDeck].reverse()
    const immediate = reversedOrder.slice(0, 2)
    immediate.forEach((idx) => {
      if (list[idx]) void preloadImageElement(list[idx].src).catch(() => {})
    })
    const rest = reversedOrder.slice(2)
    if (rest.length > 0) {
      warmRemainingSequentially(list, rest)
    }
  })
}

async function resolveShot(
  list: GalleryPhoto[],
  idx: number,
): Promise<DrawnGalleryShot | null> {
  const photo = list[idx]
  if (!photo) return null

  // Compute clean 1..total cycle counter based on current position in the active cycle
  const total = list.length
  const seen = ((historyCursor % total) + total) % total + 1

  // Immediately pre-warm the upcoming card(s) in parallel
  const upcomingIdx =
    historyCursor + 1 < history.length
      ? history[historyCursor + 1]
      : shuffledDeck[shuffledDeck.length - 1]
  if (upcomingIdx !== undefined && list[upcomingIdx]) {
    void preloadImageElement(list[upcomingIdx].src).catch(() => {})
  }

  try {
    const image = await preloadImageElement(photo.src)
    return { photo, image, seen, total }
  } catch {
    return null
  }
}

/**
 * Draws the next non-repeating photo (or steps forward in viewed history if user stepped back).
 */
export async function drawNextGalleryShot(): Promise<DrawnGalleryShot | null> {
  const list = await fetchGalleryList(!cachedPhotos || cachedPhotos.length === 0)
  if (list.length === 0) return null

  let nextIdx: number
  if (historyCursor + 1 < history.length) {
    historyCursor += 1
    nextIdx = history[historyCursor]
  } else {
    if (shuffledDeck.length === 0) {
      shuffledDeck = buildShuffledDeck(list.length, lastDrawnIdx)
    }
    nextIdx = shuffledDeck.pop()!
    lastDrawnIdx = nextIdx
    history.push(nextIdx)
    // Cap history length neatly to avoid unbounded growth during long sessions
    if (history.length > Math.max(24, list.length * 4)) {
      history.shift()
    }
    historyCursor = history.length - 1
  }

  return resolveShot(list, nextIdx)
}

/**
 * Steps back to the previously viewed photo (or draws a fresh non-repeating photo if at the start).
 */
export async function drawPrevGalleryShot(): Promise<DrawnGalleryShot | null> {
  const list = await fetchGalleryList(!cachedPhotos || cachedPhotos.length === 0)
  if (list.length === 0) return null

  if (historyCursor > 0) {
    historyCursor -= 1
    return resolveShot(list, history[historyCursor])
  }

  // If user hits `<` on the very first shot, pull a different shot from the deck so `<` always responds!
  if (list.length === 1) {
    return resolveShot(list, 0)
  }
  if (shuffledDeck.length === 0) {
    shuffledDeck = buildShuffledDeck(list.length, lastDrawnIdx)
  }
  const prevIdx = shuffledDeck.pop()!
  lastDrawnIdx = prevIdx
  history.unshift(prevIdx)
  historyCursor = 0
  return resolveShot(list, prevIdx)
}
