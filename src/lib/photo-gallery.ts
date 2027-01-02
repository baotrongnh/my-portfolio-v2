export interface GalleryPhoto {
  src: string
  filename: string
  title: string
}

export interface DrawnGalleryShot {
  photo: GalleryPhoto
  image: HTMLImageElement
  seen: number
  total: number
}

// Persistent Shuffle-Bag state across clicks (never repeats until every photo has been shown!)
let cachedPhotos: GalleryPhoto[] | null = null
let listFetchPromise: Promise<GalleryPhoto[]> | null = null
let shuffledDeck: number[] = []
let lastShownIdx: number | null = null
const imageCache = new Map<string, Promise<HTMLImageElement>>()

function buildShuffledDeck(count: number, avoidTopIdx: number | null): number[] {
  const deck = Array.from({ length: count }, (_, i) => i)
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = deck[i]
    deck[i] = deck[j]
    deck[j] = tmp
  }
  // Since we draw via pop(), prevent repeating the very last shown photo across deck boundaries
  if (count >= 2 && avoidTopIdx !== null && deck[deck.length - 1] === avoidTopIdx) {
    const swapIdx = Math.floor(Math.random() * (deck.length - 1))
    const tmp = deck[deck.length - 1]
    deck[deck.length - 1] = deck[swapIdx]
    deck[swapIdx] = tmp
  }
  return deck
}

function loadDecodedImage(url: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image()
    img.decoding = "async"
    img.onload = () => {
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

function preloadImageElement(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src)
  if (existing) return existing

  // Route full-res camera photos (often 6-15MB) through Next.js sharp optimizer at 1920px AVIF/WebP
  // (~140KB -> crisp on zoomed 1536x1024 3D LCD with instant decode!), with clean fallback to direct src.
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

  listFetchPromise = fetch("/api/gallery", { cache: "no-store" })
    .then((res) => (res.ok ? (res.json() as Promise<{ photos?: GalleryPhoto[] }>) : { photos: [] }))
    .then((data) => {
      const list = Array.isArray(data.photos) ? data.photos : []
      if (!cachedPhotos || cachedPhotos.length !== list.length) {
        shuffledDeck = []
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
 * Warms /api/gallery + prepares the shuffled deck + pre-decodes the very first upcoming photo
 * so clicking the Sony α7 IV displays the photo on its 3D LCD in < 5ms with zero lag!
 */
export function warmPhotoGallery(): void {
  if (typeof window === "undefined") return
  void fetchGalleryList(false).then((list) => {
    if (list.length === 0) return
    if (shuffledDeck.length === 0) {
      shuffledDeck = buildShuffledDeck(list.length, lastShownIdx)
    }
    const nextIdx = shuffledDeck[shuffledDeck.length - 1]
    if (nextIdx !== undefined && list[nextIdx]) {
      void preloadImageElement(list[nextIdx].src).catch(() => {})
    }
  })
}

/**
 * Draws the next non-repeating photo from the shuffled deck and silently preloads the one after it.
 * Returns null if `public/images/gallery/` currently has no image files.
 */
export async function drawNextGalleryShot(): Promise<DrawnGalleryShot | null> {
  // Always refresh list if empty so newly added photos appear without a full page reload
  const list = await fetchGalleryList(!cachedPhotos || cachedPhotos.length === 0)
  if (list.length === 0) return null

  if (shuffledDeck.length === 0) {
    shuffledDeck = buildShuffledDeck(list.length, lastShownIdx)
  }

  const nextIdx = shuffledDeck.pop()!
  lastShownIdx = nextIdx
  const photo = list[nextIdx]
  const seen = list.length - shuffledDeck.length

  // Preload the next card on top of the shuffled deck immediately in parallel
  const upcomingIdx = shuffledDeck[shuffledDeck.length - 1]
  if (upcomingIdx !== undefined && list[upcomingIdx]) {
    void preloadImageElement(list[upcomingIdx].src).catch(() => {})
  }

  try {
    const image = await preloadImageElement(photo.src)
    return { photo, image, seen, total: list.length }
  } catch {
    return null
  }
}
