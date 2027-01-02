interface AssetCredit {
  id: string
  modelName: string
  author: string
  license: "CC-BY 4.0" | "CC0 1.0" | "MIT" | "Sketchfab Standard"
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
    author: "pezcurrel",
    license: "CC-BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl:
      "https://sketchfab.com/3d-models/acoustic-guitar-770b851ca34343a2825180ec23800402",
    note: "Simplified + Meshopt + WebP",
  },
  {
    id: "flute",
    modelName: "Wooden Flute",
    author: "Dmitrijus Polonskis",
    license: "CC-BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl:
      "https://sketchfab.com/3d-models/flute-79f54661a9e44499b16c11a52f3ae4a8",
    note: "Optimized with Meshopt + WebP",
  },
  {
    id: "violin",
    modelName: "Violin & Violin Bow",
    author: "Voldepreuss · CharlotteMeehan",
    license: "CC-BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl:
      "https://sketchfab.com/3d-models/violin-0162dea1b1044cd281c57af5e5fc2046",
    note: "Audio-synced bow rig · Meshopt + WebP",
  },
  {
    id: "sony",
    modelName: "Sony Alpha 3",
    author: "Khemjay.Paclaunaph",
    license: "Sketchfab Standard",
    licenseUrl: "https://sketchfab.com/licenses",
    sourceUrl:
      "https://sketchfab.com/3d-models/sony-alpha-3-c060851707bb4c82b0f31a92742cd36f",
    note: "Lossless geometry · Meshopt + 2K WebP · live 3:2 Retina LCD",
  },
  {
    id: "thinkpad",
    modelName: "Lenovo ThinkPad Laptop",
    author: "masanimations",
    license: "CC-BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl:
      "https://sketchfab.com/3d-models/lenovo-thinkpad-laptop-c46575a1769040159db80dd60b727f7c",
    note: "Merged meshes + Meshopt · custom Excel IT Audit screen texture",
  },
]
