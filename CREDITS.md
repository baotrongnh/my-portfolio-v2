# Third-Party Assets & 3D Model Credits

This portfolio uses open-licensed 3D models optimized for web delivery (Meshopt geometry compression + WebP textures via `@gltf-transform/cli`). All interactive Web Audio sound effects (`src/lib/studio-audio.ts`) are synthesized procedurally in code.

---

## Creative Commons Attribution 4.0 (CC-BY 4.0)

The following models are licensed under [Creative Commons Attribution 4.0 International (CC-BY 4.0)](https://creativecommons.org/licenses/by/4.0/):

### 1. MacBook Pro M3 16-inch (`public/models/macbook.glb`)
- **Original Model:** *"MacBook Pro M3 16-inch 2024"* by **jackbaeten**
- **Source:** https://sketchfab.com/3d-models/macbook-pro-m3-16-inch-2024-8e34fc2b303144f78490007d91ff57c4
- **Rig & Modifications:** Space Black recolour, hinge split (`LidPivot`), `Screen` node isolation, and Meshopt compression by **William Laverty** (`rigged-macbook-3d`, [MIT License](https://github.com/william-laverty/rigged-macbook-3d)). Custom interactive macOS/IDE canvas texture mapped onto `Screen` at runtime.

### 2. Lenovo ThinkPad Laptop (`public/models/thinkpad.glb`)
- **Original Model:** *"Lenovo ThinkPad Laptop"* by **masanimations**
- **Source:** https://sketchfab.com/3d-models/lenovo-thinkpad-laptop-c46575a1769040159db80dd60b727f7c
- **Modifications:** Merged 250 sub-meshes by material (251 → 11 draw calls), isolated `ThinkPadScreen` with normalized UV coordinates, compressed geometry with Meshopt (1.27 MB → 235 KB), and mapped a custom interactive Excel IT Audit workpaper screen at runtime.

### 3. Concert Grand Piano (`public/models/piano.glb`)
- **Original Model:** *"Grand piano"* by **Chenchanchong**
- **Source:** https://sketchfab.com/3d-models/grand-piano-e8ab5d21696b4926a38439f7bcf72d8d
- **Modifications:** Resized textures to 1024px WebP and compressed geometry with Meshopt for web delivery.

### 3. Acoustic Guitar (`public/models/guitar.glb`)
- **Original Model:** *"Acoustic guitar"* by **pezcurrel**
- **Source:** https://sketchfab.com/3d-models/acoustic-guitar-770b851ca34343a2825180ec23800402 (via AllenAI Objaverse)
- **Modifications:** Simplified high-poly mesh for real-time WebGL performance, resized textures to 1024px WebP, and compressed geometry with Meshopt.

### 4. Transverse Wooden Flute (`public/models/flute.glb`)
- **Original Model:** *"Flute"* by **Dmitrijus Polonskis**
- **Source:** https://sketchfab.com/3d-models/flute-79f54661a9e44499b16c11a52f3ae4a8 (via AllenAI Objaverse)
- **Modifications:** Resized PBR textures to 1024px WebP and compressed geometry with Meshopt.

### 5. Cremona Violin & Bow (`public/models/violin.glb` & `public/models/violin-bow.glb`)
- **Original Violin:** *"Violin"* by **Voldepreuss**
- **Source:** https://sketchfab.com/3d-models/violin-0162dea1b1044cd281c57af5e5fc2046 (via AllenAI Objaverse)
- **Original Bow:** *"Violin Bow"* by **CharlotteMeehan**
- **Source:** https://sketchfab.com/3d-models/violin-bow-af332828a42f4f8cbbe81bea3de0b00d (via AllenAI Objaverse)
- **Modifications:** Optimized meshes with Meshopt + 1024px WebP and rigged interactive audio-synchronized bowing in Three.js.

---

## Sketchfab Free Standard License

- **Sony Alpha 3 Camera** (`public/models/sony.glb`)
  - **Original Model:** *"Sony Alpha 3"* by **Khemjay.Paclaunaph**
  - **Source:** https://sketchfab.com/3d-models/sony-alpha-3-c060851707bb4c82b0f31a92742cd36f
  - **Modifications:** Preserved 100% original geometry (31.8k triangles), compressed with Meshopt + 2048px WebP PBR textures, and mounted a live 1536×1024 Retina back LCD display.

---

## Trademark Disclaimer

This portfolio is a personal, non-commercial showcase and is not affiliated with, sponsored by, or endorsed by Apple Inc., Lenovo Group Limited, Microsoft Corporation, or Sony Group Corporation. **Apple**, **MacBook**, **MacBook Pro**, **Lenovo**, **ThinkPad**, **Microsoft Excel**, **Sony**, and **Alpha (α)** are trademarks of their respective owners, depicted solely in a nominative personal-portfolio context.
