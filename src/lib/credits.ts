export interface AssetCredit {
  id: string
  modelName: string
  author: string
  license: "CC-BY 4.0" | "CC0 1.0" | "MIT"
  licenseUrl: string
  sourceUrl: string
  note?: string
}

export const ASSET_CREDITS: AssetCredit[] = [
  {
    id: "macbook",
    modelName: "MacBook Pro M3 16-inch 2024",
    author: "jackbaeten (rig by William Laverty / rigged-macbook-3d)",
    license: "CC-BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl:
      "https://sketchfab.com/3d-models/macbook-pro-m3-16-inch-2024-8e34fc2b303144f78490007d91ff57c4",
    note: "Meshopt + WebP · custom IDE screen texture",
  },
  {
    id: "piano",
    modelName: "Grand Piano",
    author: "Chenchanchong",
    license: "CC-BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl:
      "https://sketchfab.com/3d-models/grand-piano-e8ab5d21696b4926a38439f7bcf72d8d",
    note: "Optimized with Meshopt + WebP",
  },
  {
    id: "guitar",
    modelName: "Acoustic Guitar",
    author: "Ya (Yarik16)",
    license: "CC-BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl:
      "https://sketchfab.com/3d-models/guitar-f8ccd75e8c2648ffbbc9e6208ed919c1",
    note: "Optimized with Meshopt + WebP",
  },
  {
    id: "sony",
    modelName: "Sony Alpha α7 IV",
    author: "petersenmatthew / camcraft",
    license: "MIT",
    licenseUrl: "https://opensource.org/licenses/MIT",
    sourceUrl: "https://github.com/petersenmatthew/camcraft",
    note: "Optimized with Meshopt + WebP",
  },
  {
    id: "cc0-pack",
    modelName: "Server Rack · Bamboo Flute · Violin",
    author: "Mint Free 3D Models",
    license: "CC0 1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    sourceUrl: "https://mint.gg/free-3d-models",
    note: "Public Domain · optimized with Meshopt + WebP",
  },
]
