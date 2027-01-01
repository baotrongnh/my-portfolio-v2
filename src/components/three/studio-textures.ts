// Procedural CanvasTexture builders for the 3D Hero Studio models.

export function createContactShadowTexture(THREE: typeof import("three")) {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext("2d")!
  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 236)
  grad.addColorStop(0, "rgba(0, 0, 0, 0.72)")
  grad.addColorStop(0.55, "rgba(0, 0, 0, 0.32)")
  grad.addColorStop(1, "rgba(0, 0, 0, 0)")
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 512)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createCodeEditorTexture(THREE: typeof import("three"), buildOk = false) {
  const canvas = document.createElement("canvas")
  canvas.width = 1024
  canvas.height = 640
  const ctx = canvas.getContext("2d")!

  ctx.fillStyle = "#0e1017"
  ctx.fillRect(0, 0, 1024, 640)

  ctx.fillStyle = "#141722"
  ctx.fillRect(0, 0, 1024, 44)
  ctx.fillStyle = "rgba(255,255,255,0.08)"
  ctx.fillRect(0, 44, 1024, 2)

  const dots = ["#ef6b73", "#e5c07b", "#6cc686"]
  dots.forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(26 + i * 20, 22, 5.5, 0, Math.PI * 2)
    ctx.fill()
  })

  ctx.fillStyle = "#1c2030"
  ctx.beginPath()
  ctx.roundRect(108, 8, 220, 36, [8, 8, 0, 0])
  ctx.fill()
  ctx.fillStyle = "#93c5fd"
  ctx.font = "600 16px monospace"
  ctx.fillText("portfolio.service.ts", 130, 31)

  ctx.fillStyle = "#11131c"
  ctx.fillRect(0, 46, 200, 594)
  ctx.fillStyle = "rgba(255,255,255,0.06)"
  ctx.fillRect(200, 46, 2, 594)

  const files = [
    "src/",
    "  app/",
    "  components/",
    "  api/audit.ts",
    "  api/iot.ts",
    "  lib/prisma.ts",
    "  next.config.ts",
  ]
  ctx.font = "500 15px monospace"
  files.forEach((f, idx) => {
    if (idx === 3) {
      ctx.fillStyle = "rgba(103, 150, 245, 0.18)"
      ctx.fillRect(10, 74 + idx * 34 - 20, 180, 28)
      ctx.fillStyle = "#93c5fd"
    } else {
      ctx.fillStyle = "rgba(242, 241, 237, 0.45)"
    }
    ctx.fillText(f, 20, 74 + idx * 34)
  })

  const lines: Array<Array<{ text: string; color: string }>> = [
    [
      { text: "import", color: "#c084fc" },
      { text: " { Injectable } ", color: "#f2f1ed" },
      { text: "from", color: "#c084fc" },
      { text: " '@nestjs/common'", color: "#7dd3fc" },
    ],
    [
      { text: "import", color: "#c084fc" },
      { text: " { verifyControls } ", color: "#f2f1ed" },
      { text: "from", color: "#c084fc" },
      { text: " './it-audit'", color: "#7dd3fc" },
    ],
    [],
    [{ text: "@Injectable()", color: "#6796f5" }],
    [
      { text: "export class ", color: "#c084fc" },
      { text: "SystemCore", color: "#fde68a" },
      { text: " {", color: "#f2f1ed" },
    ],
    [
      { text: "  async ", color: "#c084fc" },
      { text: "deployStack", color: "#93c5fd" },
      { text: "(env: 'prod') {", color: "#f2f1ed" },
    ],
    [
      { text: "    const ", color: "#c084fc" },
      { text: "audit", color: "#f2f1ed" },
      { text: " = await ", color: "#c084fc" },
      { text: "verifyControls", color: "#93c5fd" },
      { text: "(env)", color: "#f2f1ed" },
    ],
    [
      { text: "    const ", color: "#c084fc" },
      { text: "edge", color: "#f2f1ed" },
      { text: "  = await ", color: "#c084fc" },
      { text: "syncIoTNodes", color: "#93c5fd" },
      { text: "()", color: "#f2f1ed" },
    ],
    [
      { text: "    return ", color: "#c084fc" },
      { text: "{ status: ", color: "#f2f1ed" },
      { text: "'READY'", color: "#6ee7b7" },
      { text: ", audit, edge }", color: "#f2f1ed" },
    ],
    [{ text: "  }", color: "#f2f1ed" }],
    [{ text: "}", color: "#f2f1ed" }],
  ]

  ctx.font = "500 19px monospace"
  lines.forEach((tokens, row) => {
    const y = 96 + row * 34
    ctx.fillStyle = "rgba(242,241,237,0.22)"
    ctx.fillText(String(row + 1).padStart(2, " "), 222, y)

    let x = 266
    tokens.forEach((tk) => {
      ctx.fillStyle = tk.color
      ctx.fillText(tk.text, x, y)
      x += ctx.measureText(tk.text).width
    })
  })

  ctx.fillStyle = "#0b0d13"
  ctx.fillRect(202, 476, 822, 164)
  ctx.fillStyle = "rgba(255,255,255,0.08)"
  ctx.fillRect(202, 476, 822, 2)

  ctx.font = "500 16px monospace"
  ctx.fillStyle = "#9b9aa3"
  ctx.fillText("TERMINAL", 226, 508)
  ctx.fillStyle = "#6796f5"
  ctx.fillText("❯ next build && jest --coverage", 226, 544)
  ctx.fillStyle = buildOk ? "#6ee7b7" : "#93c5fd"
  ctx.fillText(
    buildOk
      ? "✓ Compiled in 1.4s · 42/42 tests passed · Audit green"
      : "✓ Ready on localhost:3000 · API & IoT bridge active",
    226,
    580,
  )

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createSheetMusicTexture(THREE: typeof import("three")) {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 320
  const ctx = canvas.getContext("2d")!

  ctx.fillStyle = "#f4efe4"
  ctx.fillRect(0, 0, 512, 320)

  const fold = ctx.createLinearGradient(240, 0, 272, 0)
  fold.addColorStop(0, "rgba(0,0,0,0)")
  fold.addColorStop(0.5, "rgba(20,16,12,0.22)")
  fold.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = fold
  ctx.fillRect(240, 0, 32, 320)

  const drawPage = (offsetX: number) => {
    for (let s = 0; s < 4; s++) {
      const sy = 52 + s * 64
      ctx.strokeStyle = "rgba(30, 28, 34, 0.45)"
      ctx.lineWidth = 1.4
      for (let line = 0; line < 5; line++) {
        ctx.beginPath()
        ctx.moveTo(offsetX + 20, sy + line * 7)
        ctx.lineTo(offsetX + 224, sy + line * 7)
        ctx.stroke()
      }
      ctx.fillStyle = "#1c1a24"
      for (let n = 0; n < 7; n++) {
        const nx = offsetX + 38 + n * 26
        const ny = sy + ((n * 3 + s * 2) % 5) * 7
        ctx.beginPath()
        ctx.ellipse(nx, ny, 4.5, 3.2, -0.35, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillRect(nx + 3.5, ny - 20, 1.4, 20)
      }
    }
  }
  drawPage(8)
  drawPage(264)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createWoodGrainTexture(
  THREE: typeof import("three"),
  variant: "violin" | "spruce" | "bamboo" = "violin",
) {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext("2d")!

  const grad = ctx.createLinearGradient(0, 0, 512, 512)
  if (variant === "spruce") {
    grad.addColorStop(0, "#d7a568")
    grad.addColorStop(0.5, "#e4b77d")
    grad.addColorStop(1, "#bd894d")
  } else if (variant === "bamboo") {
    grad.addColorStop(0, "#cfa25f")
    grad.addColorStop(0.5, "#e2bc7b")
    grad.addColorStop(1, "#b68846")
  } else {
    grad.addColorStop(0, "#7c3214")
    grad.addColorStop(0.45, "#a4471b")
    grad.addColorStop(0.75, "#873615")
    grad.addColorStop(1, "#5c200b")
  }
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 512)

  for (let x = 0; x < 512; x += 3) {
    const alpha = 0.05 + (Math.sin(x * 0.45) * 0.5 + 0.5) * 0.07
    ctx.fillStyle =
      variant === "violin"
        ? `rgba(38, 12, 4, ${alpha})`
        : `rgba(82, 50, 18, ${alpha * 0.9})`
    ctx.fillRect(x, 0, 1.5, 512)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

export function createAuditCardTexture(
  THREE: typeof import("three"),
  title: string,
  rows: Array<{ label: string; status: string }>,
) {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 320
  const ctx = canvas.getContext("2d")!

  ctx.fillStyle = "rgba(18, 20, 29, 0.94)"
  ctx.beginPath()
  ctx.roundRect(12, 12, 488, 296, 24)
  ctx.fill()

  ctx.strokeStyle = "rgba(103, 150, 245, 0.55)"
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(12, 12, 488, 296, 24)
  ctx.stroke()

  ctx.fillStyle = "#93c5fd"
  ctx.font = "600 24px monospace"
  ctx.fillText(title, 40, 64)

  ctx.fillStyle = "rgba(255,255,255,0.12)"
  ctx.fillRect(40, 84, 432, 2)

  rows.forEach((r, idx) => {
    const y = 136 + idx * 58
    ctx.fillStyle = "rgba(242, 241, 237, 0.88)"
    ctx.font = "500 21px sans-serif"
    ctx.fillText(r.label, 40, y)

    ctx.fillStyle = "rgba(103, 150, 245, 0.18)"
    ctx.beginPath()
    ctx.roundRect(354, y - 26, 118, 36, 10)
    ctx.fill()

    ctx.fillStyle = "#6ee7b7"
    ctx.font = "600 18px monospace"
    ctx.fillText(r.status, 372, y - 2)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
