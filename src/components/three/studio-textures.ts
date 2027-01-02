// High-resolution procedural PBR & detail textures for photorealistic 3D Hero models.

function applySharpness(
  tex: import("three").CanvasTexture,
  THREE: typeof import("three"),
  isColor = true,
  anisotropy = 8,
) {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.anisotropy = anisotropy
  tex.needsUpdate = true
  return tex
}

export function createContactShadowTexture(THREE: typeof import("three")) {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext("2d")!
  const grad = ctx.createRadialGradient(256, 256, 18, 256, 256, 240)
  grad.addColorStop(0, "rgba(0, 0, 0, 0.78)")
  grad.addColorStop(0.42, "rgba(0, 0, 0, 0.42)")
  grad.addColorStop(0.75, "rgba(0, 0, 0, 0.1)")
  grad.addColorStop(1, "rgba(0, 0, 0, 0)")
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 512)
  return applySharpness(new THREE.CanvasTexture(canvas), THREE, true, 4)
}

// Retina-sharp MacBook Pro macOS + IDE screen (1536x960 with authentic macOS menu bar, notch & dock)
export function createMacBookScreenTexture(
  THREE: typeof import("three"),
  buildSuccess = false,
) {
  const canvas = document.createElement("canvas")
  canvas.width = 1536
  canvas.height = 960
  const ctx = canvas.getContext("2d")!

  // Deep macOS wallpaper backdrop
  const bg = ctx.createLinearGradient(0, 0, 1536, 960)
  bg.addColorStop(0, "#0b0e17")
  bg.addColorStop(0.5, "#101628")
  bg.addColorStop(1, "#0b0d14")
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1536, 960)

  // Subtle ambient wallpaper glow behind window
  const glow = ctx.createRadialGradient(1120, 260, 40, 1120, 260, 520)
  glow.addColorStop(0, "rgba(103, 150, 245, 0.22)")
  glow.addColorStop(1, "rgba(103, 150, 245, 0)")
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 1536, 960)

  // macOS Top Menu Bar
  ctx.fillStyle = "rgba(14, 16, 24, 0.88)"
  ctx.fillRect(0, 0, 1536, 38)
  ctx.fillStyle = "rgba(242, 241, 237, 0.82)"
  ctx.font = "600 17px -apple-system, BlinkMacSystemFont, sans-serif"
  ctx.fillText("Cursor   File   Edit   Selection   View   Go   Run   Terminal", 26, 25)
  ctx.fillStyle = "rgba(242, 241, 237, 0.72)"
  ctx.fillText("100%   Wi-Fi   Fri 09:41", 1312, 25)

  // Authentic MacBook Pro Top-Center Camera Notch
  ctx.fillStyle = "#060608"
  ctx.beginPath()
  ctx.roundRect(654, 0, 228, 42, [0, 0, 14, 14])
  ctx.fill()
  ctx.fillStyle = "#182235"
  ctx.beginPath()
  ctx.arc(768, 20, 6.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = "#3a6bb8"
  ctx.beginPath()
  ctx.arc(768, 20, 2.6, 0, Math.PI * 2)
  ctx.fill()

  // Main IDE Window Frame
  ctx.fillStyle = "#0d1018"
  ctx.beginPath()
  ctx.roundRect(38, 54, 1460, 822, 18)
  ctx.fill()
  ctx.strokeStyle = "rgba(255,255,255,0.12)"
  ctx.lineWidth = 2
  ctx.stroke()

  // IDE Titlebar
  ctx.fillStyle = "#131723"
  ctx.beginPath()
  ctx.roundRect(38, 54, 1460, 48, [18, 18, 0, 0])
  ctx.fill()
  ctx.fillStyle = "rgba(255,255,255,0.08)"
  ctx.fillRect(38, 102, 1460, 1.5)

  // macOS Traffic Light Buttons
  const lights = ["#ff5f57", "#febc2e", "#28c840"]
  lights.forEach((color, idx) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(68 + idx * 24, 78, 7, 0, Math.PI * 2)
    ctx.fill()
  })

  // Open Tabs
  ctx.fillStyle = "#1b2133"
  ctx.beginPath()
  ctx.roundRect(272, 62, 268, 40, [10, 10, 0, 0])
  ctx.fill()
  ctx.fillStyle = "#93c5fd"
  ctx.font = "600 18px monospace"
  ctx.fillText("TS  system.service.ts", 294, 88)

  ctx.fillStyle = "rgba(242, 241, 237, 0.45)"
  ctx.fillText("TS  it-audit.guard.ts", 568, 88)

  // Left File Explorer Sidebar
  ctx.fillStyle = "#10131d"
  ctx.fillRect(38, 104, 234, 772)
  ctx.fillStyle = "rgba(255,255,255,0.07)"
  ctx.fillRect(272, 104, 1.5, 772)

  ctx.font = "600 14px sans-serif"
  ctx.fillStyle = "rgba(242,241,237,0.4)"
  ctx.fillText("EXPLORER", 58, 136)

  const tree = [
    "▾ portfolio-v2",
    "  ▾ src",
    "    ▸ app",
    "    ▾ core",
    "      system.service.ts",
    "      it-audit.guard.ts",
    "      iot-bridge.ts",
    "    ▸ components",
    "  package.json",
    "  tsconfig.json",
  ]
  ctx.font = "500 16px monospace"
  tree.forEach((item, idx) => {
    const y = 172 + idx * 34
    if (idx === 4) {
      ctx.fillStyle = "rgba(103, 150, 245, 0.2)"
      ctx.fillRect(46, y - 22, 218, 30)
      ctx.fillStyle = "#93c5fd"
    } else {
      ctx.fillStyle = "rgba(242,241,237,0.58)"
    }
    ctx.fillText(item, 54, y)
  })

  // Crisp Syntax-Highlighted TypeScript Code
  const codeLines: Array<Array<{ text: string; color: string }>> = [
    [
      { text: "import", color: "#c084fc" },
      { text: " { Injectable, Logger } ", color: "#f2f1ed" },
      { text: "from", color: "#c084fc" },
      { text: " '@nestjs/common'", color: "#7dd3fc" },
    ],
    [
      { text: "import", color: "#c084fc" },
      { text: " { verifyITGCControls } ", color: "#f2f1ed" },
      { text: "from", color: "#c084fc" },
      { text: " './it-audit.guard'", color: "#7dd3fc" },
    ],
    [],
    [{ text: "@Injectable()", color: "#6796f5" }],
    [
      { text: "export class ", color: "#c084fc" },
      { text: "PortfolioCoreService", color: "#fde68a" },
      { text: " {", color: "#f2f1ed" },
    ],
    [
      { text: "  private readonly ", color: "#c084fc" },
      { text: "logger", color: "#93c5fd" },
      { text: " = ", color: "#f2f1ed" },
      { text: "new ", color: "#c084fc" },
      { text: "Logger", color: "#fde68a" },
      { text: "('NHBT')", color: "#6ee7b7" },
    ],
    [],
    [
      { text: "  async ", color: "#c084fc" },
      { text: "bootstrapWorkspace", color: "#93c5fd" },
      { text: "(env: 'production') {", color: "#f2f1ed" },
    ],
    [
      { text: "    const ", color: "#c084fc" },
      { text: "controls", color: "#f2f1ed" },
      { text: " = ", color: "#f2f1ed" },
      { text: "await ", color: "#c084fc" },
      { text: "verifyITGCControls", color: "#93c5fd" },
      { text: "(env)", color: "#f2f1ed" },
    ],
    [
      { text: "    const ", color: "#c084fc" },
      { text: "telemetry", color: "#f2f1ed" },
      { text: " = ", color: "#f2f1ed" },
      { text: "await ", color: "#c084fc" },
      { text: "this.syncEdgeDevices", color: "#93c5fd" },
      { text: "()", color: "#f2f1ed" },
    ],
    [
      { text: "    return ", color: "#c084fc" },
      { text: "{ status: ", color: "#f2f1ed" },
      { text: "'READY'", color: "#6ee7b7" },
      { text: ", controls, telemetry }", color: "#f2f1ed" },
    ],
    [{ text: "  }", color: "#f2f1ed" }],
    [{ text: "}", color: "#f2f1ed" }],
  ]

  ctx.font = "500 22px monospace"
  codeLines.forEach((tokens, i) => {
    const y = 152 + i * 38
    ctx.fillStyle = "rgba(242,241,237,0.22)"
    ctx.fillText(String(i + 1).padStart(2, " "), 296, y)
    let x = 350
    tokens.forEach((t) => {
      ctx.fillStyle = t.color
      ctx.fillText(t.text, x, y)
      x += ctx.measureText(t.text).width
    })
  })

  // Integrated Terminal Pane
  ctx.fillStyle = "#090b11"
  ctx.fillRect(274, 672, 1224, 204)
  ctx.fillStyle = "rgba(255,255,255,0.08)"
  ctx.fillRect(274, 672, 1224, 1.5)

  ctx.font = "600 15px monospace"
  ctx.fillStyle = "#9b9aa3"
  ctx.fillText("TERMINAL   PROBLEMS   OUTPUT   PORTS", 302, 706)
  ctx.font = "500 20px monospace"
  ctx.fillStyle = "#6796f5"
  ctx.fillText("❯ npm run build && npx tsc --noEmit", 302, 750)
  ctx.fillStyle = buildSuccess ? "#34d399" : "#93c5fd"
  ctx.fillText(
    buildSuccess
      ? "✓ Compiled in 1.4s · 0 errors · All ITGC & API checks passed"
      : "▲ Next.js 16.2 · Ready on http://localhost:3000",
    302,
    792,
  )
  ctx.fillStyle = "rgba(242,241,237,0.45)"
  ctx.fillText("  Edge IoT Bridge connected · 60 FPS WebGL active", 302, 832)

  // Bottom macOS Floating Glass Dock inside Screen
  ctx.fillStyle = "rgba(28, 32, 46, 0.72)"
  ctx.beginPath()
  ctx.roundRect(512, 892, 512, 54, 16)
  ctx.fill()
  ctx.strokeStyle = "rgba(255,255,255,0.14)"
  ctx.lineWidth = 1.5
  ctx.stroke()

  const dockColors = ["#6796f5", "#34d399", "#f59e0b", "#a78bfa", "#38bdf8", "#fb7185", "#e2e8f0"]
  dockColors.forEach((col, i) => {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.roundRect(548 + i * 64, 902, 34, 34, 9)
    ctx.fill()
  })

  return applySharpness(new THREE.CanvasTexture(canvas), THREE, true, 8)
}

// High-res IT Audit Holographic Control Matrix Card
export function createAuditCardTexture(
  THREE: typeof import("three"),
  title: string,
  rows: Array<{ label: string; status: string }>,
) {
  const canvas = document.createElement("canvas")
  canvas.width = 640
  canvas.height = 400
  const ctx = canvas.getContext("2d")!

  ctx.fillStyle = "rgba(15, 18, 27, 0.94)"
  ctx.beginPath()
  ctx.roundRect(14, 14, 612, 372, 26)
  ctx.fill()

  ctx.strokeStyle = "rgba(103, 150, 245, 0.62)"
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(14, 14, 612, 372, 26)
  ctx.stroke()

  ctx.fillStyle = "#93c5fd"
  ctx.font = "700 28px monospace"
  ctx.fillText(title, 48, 76)

  ctx.fillStyle = "rgba(255,255,255,0.12)"
  ctx.fillRect(48, 100, 544, 2)

  rows.forEach((r, idx) => {
    const y = 166 + idx * 74
    ctx.fillStyle = "rgba(242, 241, 237, 0.92)"
    ctx.font = "500 25px sans-serif"
    ctx.fillText(r.label, 48, y)

    ctx.fillStyle = "rgba(52, 211, 153, 0.16)"
    ctx.beginPath()
    ctx.roundRect(450, y - 32, 142, 44, 12)
    ctx.fill()

    ctx.fillStyle = "#6ee7b7"
    ctx.font = "700 22px monospace"
    ctx.fillText(r.status, 470, y - 3)
  })

  return applySharpness(new THREE.CanvasTexture(canvas), THREE, true, 8)
}
