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

// Retina-sharp Microsoft Excel IT Audit workpaper screen for Lenovo ThinkPad (1536x960)
export function createThinkPadExcelTexture(
  THREE: typeof import("three"),
  auditVerified = false,
) {
  const W = 1536
  const H = 960
  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")!

  // Soft anti-glare Excel sheet surface (avoids blinding pure-white blowout on dark studio stage)
  ctx.fillStyle = "#e8eeeb"
  ctx.fillRect(0, 0, W, H)

  // 1. Classic Microsoft Excel Deep Forest Green Title Bar
  ctx.fillStyle = "#104e2e"
  ctx.fillRect(0, 0, W, 50)

  // Excel Green App Badge ("X")
  ctx.fillStyle = "#1d6f42"
  ctx.beginPath()
  ctx.roundRect(18, 9, 32, 32, 6)
  ctx.fill()
  ctx.fillStyle = "#ffffff"
  ctx.font = "800 21px sans-serif"
  ctx.fillText("X", 27, 32)

  ctx.fillStyle = "#ffffff"
  ctx.font = "600 19px -apple-system, BlinkMacSystemFont, sans-serif"
  ctx.fillText("ITGC_Audit_Workpaper_FY26.xlsx  —  Excel", 68, 31)

  // Subtle status pill on right of title bar
  ctx.fillStyle = auditVerified ? "#059669" : "rgba(255,255,255,0.18)"
  ctx.beginPath()
  ctx.roundRect(W - 320, 11, 206, 28, 14)
  ctx.fill()
  ctx.fillStyle = "#ffffff"
  ctx.font = "700 14px monospace"
  ctx.fillText(auditVerified ? "✓ AUDIT VERIFIED" : "AutoSave  ON", W - 294, 30)

  // Windows window controls (- [] x)
  ctx.fillStyle = "rgba(255,255,255,0.82)"
  ctx.font = "500 20px sans-serif"
  ctx.fillText("—     □     ×", W - 102, 31)

  // 2. Compact Ribbon Tabs Bar
  ctx.fillStyle = "#186239"
  ctx.fillRect(0, 50, W, 42)
  const tabs = ["File", "Home", "Insert", "Formulas", "Data", "Review", "View"]
  ctx.font = "600 16px -apple-system, BlinkMacSystemFont, sans-serif"
  let tabX = 24
  tabs.forEach((tab, idx) => {
    const tw = ctx.measureText(tab).width + 28
    if (idx === 1) {
      ctx.fillStyle = "#e6ece8"
      ctx.beginPath()
      ctx.roundRect(tabX - 6, 56, tw, 36, [6, 6, 0, 0])
      ctx.fill()
      ctx.fillStyle = "#104e2e"
      ctx.font = "700 16px -apple-system, BlinkMacSystemFont, sans-serif"
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.9)"
      ctx.font = "500 16px -apple-system, BlinkMacSystemFont, sans-serif"
    }
    ctx.fillText(tab, tabX + 8, 78)
    tabX += tw + 8
  })

  // 3. Formula Bar
  ctx.fillStyle = "#dfe6e2"
  ctx.fillRect(0, 92, W, 44)
  ctx.fillStyle = "#b8c4bd"
  ctx.fillRect(0, 135, W, 1.5)

  // Name box (E2)
  ctx.fillStyle = "#f4f7f5"
  ctx.fillRect(14, 100, 96, 28)
  ctx.strokeStyle = "#adbab3"
  ctx.lineWidth = 1.4
  ctx.strokeRect(14, 100, 96, 28)
  ctx.fillStyle = "#0f172a"
  ctx.font = "700 16px monospace"
  ctx.fillText("E2", 50, 120)

  // fx badge + formula input
  ctx.fillStyle = "#475569"
  ctx.font = "italic 700 18px serif"
  ctx.fillText("fx", 132, 120)

  ctx.fillStyle = "#f4f7f5"
  ctx.fillRect(164, 100, W - 180, 28)
  ctx.strokeRect(164, 100, W - 180, 28)
  ctx.fillStyle = "#0f172a"
  ctx.font = "600 16px monospace"
  ctx.fillText(
    '=IF(AND(D2="25/25",F2="Low"),"PASS","REVIEW")   // ITGC Control Effectiveness Check',
    178,
    120,
  )

  // 4. Column Header Row (A .. G)
  const colX = [0, 56, 210, 550, 770, 940, 1145, 1330, W]
  const colLetters = ["", "A", "B", "C", "D", "E", "F", "G"]
  const gridTop = 137
  const colHeaderH = 38
  ctx.fillStyle = "#d5dfd9"
  ctx.fillRect(0, gridTop, W, colHeaderH)
  ctx.strokeStyle = "#b5c2ba"
  ctx.lineWidth = 1.4

  for (let c = 1; c < colLetters.length; c++) {
    ctx.strokeRect(colX[c], gridTop, colX[c + 1] - colX[c], colHeaderH)
    ctx.fillStyle = c === 5 ? "#104e2e" : "#334155"
    ctx.font = "700 16px sans-serif"
    const mid = (colX[c] + colX[c + 1]) / 2
    ctx.fillText(colLetters[c], mid - 5, gridTop + 25)
  }

  // 5. Spreadsheet Rows
  const rowH = 62
  const rowsTop = gridTop + colHeaderH

  const tableRows: Array<{
    id: string
    domain: string
    system: string
    sample: string
    status: string
    risk: string
    note: string
    header?: boolean
  }> = [
    {
      id: "Control ID",
      domain: "ITGC Control Area",
      system: "System / ERP",
      sample: "Sample",
      status: "Result",
      risk: "Risk",
      note: "Workpaper",
      header: true,
    },
    { id: "AC-01", domain: "User Provisioning", system: "SAP ERP", sample: "25 / 25", status: "PASS", risk: "Low", note: "WP-101" },
    { id: "AC-02", domain: "Privileged Access", system: "Active Dir", sample: "15 / 15", status: "PASS", risk: "Low", note: "WP-102" },
    { id: "AC-03", domain: "Quarterly Access Review", system: "Oracle DB", sample: "4 / 4", status: "PASS", risk: "Low", note: "WP-103" },
    { id: "CM-01", domain: "Change Approval", system: "Git / CI-CD", sample: "30 / 30", status: "PASS", risk: "Low", note: "WP-201" },
    { id: "CM-02", domain: "Segregation of Duties", system: "Prod Deploy", sample: "20 / 20", status: "PASS", risk: "Low", note: "WP-202" },
    { id: "CO-01", domain: "Daily Backup & Recovery", system: "AWS RDS", sample: "31 / 31", status: "PASS", risk: "Low", note: "WP-301" },
    { id: "CO-02", domain: "Batch Job Monitoring", system: "ERP Cron", sample: "18 / 18", status: "PASS", risk: "Low", note: "WP-302" },
    { id: "SC-01", domain: "MFA & Password Policy", system: "Azure AD", sample: "100%", status: "PASS", risk: "Low", note: "WP-401" },
    { id: "TOTAL", domain: "Effective Controls", system: "FY26 Scope", sample: "8 / 8", status: "100%", risk: "Clean", note: "Signed" },
  ]

  tableRows.forEach((row, rIdx) => {
    const y = rowsTop + rIdx * rowH
    const isHdr = Boolean(row.header)
    const isTotal = rIdx === tableRows.length - 1

    // Row number gutter
    ctx.fillStyle = rIdx === 1 ? "#bce0cd" : "#d5dfd9"
    ctx.fillRect(0, y, colX[1], rowH)
    ctx.strokeStyle = "#b5c2ba"
    ctx.strokeRect(0, y, colX[1], rowH)
    ctx.fillStyle = rIdx === 1 ? "#104e2e" : "#475569"
    ctx.font = "700 16px monospace"
    ctx.fillText(String(rIdx + 1), 20, y + 37)

    // Row background
    if (isHdr) {
      ctx.fillStyle = "#104e2e"
    } else if (isTotal) {
      ctx.fillStyle = auditVerified ? "#a7f3d0" : "#d1eadc"
    } else {
      ctx.fillStyle = rIdx % 2 === 0 ? "#e8eeeb" : "#f3f6f4"
    }
    ctx.fillRect(colX[1], y, W - colX[1], rowH)

    // Cell gridlines
    ctx.strokeStyle = isHdr ? "#206c44" : "#c4cfc8"
    ctx.lineWidth = 1.4
    for (let c = 1; c < colLetters.length; c++) {
      ctx.strokeRect(colX[c], y, colX[c + 1] - colX[c], rowH)
    }

    const vals = [row.id, row.domain, row.system, row.sample, row.status, row.risk, row.note]
    vals.forEach((val, vIdx) => {
      const cellLeft = colX[vIdx + 1]
      const cellW = colX[vIdx + 2] - cellLeft

      if (!isHdr && vIdx === 4) {
        // High-contrast green PASS / 100% status pill
        const pillW = 122
        const pillX = cellLeft + (cellW - pillW) / 2
        ctx.fillStyle = auditVerified || isTotal ? "#15803d" : "#bbf7d0"
        ctx.beginPath()
        ctx.roundRect(pillX, y + 13, pillW, 36, 8)
        ctx.fill()
        ctx.fillStyle = auditVerified || isTotal ? "#ffffff" : "#14532d"
        ctx.font = "800 19px monospace"
        ctx.fillText(isTotal ? "✓ 100%" : "✓ PASS", pillX + 18, y + 38)
        return
      }

      if (isHdr) {
        ctx.fillStyle = "#ffffff"
        ctx.font = "700 19px -apple-system, BlinkMacSystemFont, sans-serif"
      } else if (isTotal) {
        ctx.fillStyle = "#0f3d23"
        ctx.font = "700 19px -apple-system, BlinkMacSystemFont, sans-serif"
      } else if (vIdx === 0) {
        ctx.fillStyle = "#104e2e"
        ctx.font = "800 19px monospace"
      } else if (vIdx === 3 || vIdx === 6) {
        ctx.fillStyle = "#1e293b"
        ctx.font = "700 18px monospace"
      } else {
        ctx.fillStyle = "#0f172a"
        ctx.font = "600 19px -apple-system, BlinkMacSystemFont, sans-serif"
      }
      ctx.fillText(val, cellLeft + 18, y + 38)
    })
  })

  // Active Excel green selection box on E2 (row index 1, col E)
  const selX = colX[5]
  const selY = rowsTop + rowH
  const selW = colX[6] - colX[5]
  ctx.strokeStyle = "#217346"
  ctx.lineWidth = 3.5
  ctx.strokeRect(selX + 1, selY + 1, selW - 2, rowH - 2)
  ctx.fillStyle = "#217346"
  ctx.fillRect(selX + selW - 9, selY + rowH - 9, 10, 10)

  // 6. Excel Bottom Sheet Tabs Bar
  const tabBarY = H - 96
  ctx.fillStyle = "#e7ece9"
  ctx.fillRect(0, tabBarY, W, 44)
  ctx.fillStyle = "#cbd5cf"
  ctx.fillRect(0, tabBarY, W, 1.5)

  const sheets = ["Summary", "ITGC_Testing", "ERP_SoD", "Evidence"]
  let sx = 64
  sheets.forEach((sh, idx) => {
    const sw = ctx.measureText(sh).width + 44
    if (idx === 1) {
      ctx.fillStyle = "#ffffff"
      ctx.fillRect(sx, tabBarY + 1, sw, 40)
      ctx.fillStyle = "#217346"
      ctx.fillRect(sx, tabBarY + 38, sw, 4)
      ctx.fillStyle = "#185c37"
      ctx.font = "700 16px sans-serif"
    } else {
      ctx.fillStyle = "#475569"
      ctx.font = "500 16px sans-serif"
    }
    ctx.fillText(sh, sx + 18, tabBarY + 27)
    sx += sw + 6
  })

  // 7. Excel Green Status Bar + Slim Windows 11 Dark Taskbar
  ctx.fillStyle = "#185c37"
  ctx.fillRect(0, H - 52, W, 52)
  ctx.fillStyle = "rgba(255,255,255,0.92)"
  ctx.font = "600 16px monospace"
  ctx.fillText(
    auditVerified
      ? "READY   |   8 / 8 CONTROLS EFFECTIVE · 0 EXCEPTIONS   |   IT AUDIT FY26"
      : "READY   |   COUNT: 8   |   PASS RATE: 100%   |   ITGC WORKPAPER",
    24,
    H - 20,
  )
  ctx.fillText("100%", W - 82, H - 20)

  const tex = applySharpness(new THREE.CanvasTexture(canvas), THREE, true, 8)
  // ThinkPadScreen UVs use glTF top-left origin (v=0 top, v=1 bottom)
  tex.flipY = false
  return tex
}

export interface SonyLcdController {
  texture: import("three").CanvasTexture
  drawPhoto: (
    img: ImageBitmap | HTMLImageElement,
    info: {
      seen: number
      total: number
      shutter?: string
      aperture?: string
      iso?: string
      focalLength?: string
      camera?: string
    },
  ) => void
  drawStandby: (isVi: boolean) => void
}

/**
 * Reusable 1536x1024 (3:2 Retina) offscreen CanvasTexture for the Sony back LCD screen.
 * Updates a single GPU texture in-place (zero reallocation/GC lag when cycling shots or zooming in).
 */
export function createSonyLcdController(
  THREE: typeof import("three"),
  isVi = false,
): SonyLcdController {
  const W = 1536
  const H = 1024
  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")!
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  const texture = applySharpness(new THREE.CanvasTexture(canvas), THREE, true, 8)

  const drawHudCorners = (color: string) => {
    ctx.strokeStyle = color
    ctx.lineWidth = 4
    const m = 42
    const len = 50
    ctx.beginPath()
    ctx.moveTo(m, m + len)
    ctx.lineTo(m, m)
    ctx.lineTo(m + len, m)
    ctx.moveTo(W - m - len, m)
    ctx.lineTo(W - m, m)
    ctx.lineTo(W - m, m + len)
    ctx.moveTo(m, H - 104 - len)
    ctx.lineTo(m, H - 104)
    ctx.lineTo(m + len, H - 104)
    ctx.moveTo(W - m - len, H - 104)
    ctx.lineTo(W - m, H - 104)
    ctx.lineTo(W - m, H - 104 - len)
    ctx.stroke()
  }

  const drawStandby = (vi: boolean) => {
    const bg = ctx.createLinearGradient(0, 0, W, H)
    bg.addColorStop(0, "#090c11")
    bg.addColorStop(1, "#0d131a")
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    drawHudCorners("rgba(52, 211, 153, 0.55)")

    ctx.strokeStyle = "rgba(52, 211, 153, 0.42)"
    ctx.lineWidth = 3.5
    ctx.strokeRect(W / 2 - 66, H / 2 - 86, 132, 98)

    ctx.fillStyle = "rgba(242, 241, 237, 0.9)"
    ctx.font = "600 46px -apple-system, BlinkMacSystemFont, sans-serif"
    ctx.textAlign = "center"
    ctx.fillText(vi ? "Chưa có ảnh trong bộ sưu tập" : "No photos in gallery yet", W / 2, H / 2 + 86)

    ctx.fillStyle = "rgba(154, 156, 166, 0.85)"
    ctx.font = "500 30px monospace"
    ctx.fillText("public/images/gallery/", W / 2, H / 2 + 142)

    ctx.fillStyle = "rgba(6, 8, 12, 0.82)"
    ctx.fillRect(0, H - 84, W, 84)
    ctx.textAlign = "left"
    ctx.fillStyle = "rgba(242, 241, 237, 0.86)"
    ctx.font = "600 32px monospace"
    ctx.fillText("1/250    F1.8    ISO 400    FL", 46, H - 30)
    ctx.textAlign = "right"
    ctx.fillStyle = "#6ee7b7"
    ctx.fillText("SONY α", W - 46, H - 30)
    ctx.textAlign = "left"

    texture.needsUpdate = true
  }

  const drawPhoto: SonyLcdController["drawPhoto"] = (img, info) => {
    ctx.fillStyle = "#07080b"
    ctx.fillRect(0, 0, W, H)

    const iw = "naturalWidth" in img ? img.naturalWidth || img.width || W : img.width || W
    const ih = "naturalHeight" in img ? img.naturalHeight || img.height || H : img.height || H
    const imgAspect = iw / Math.max(1, ih)
    const lcdAspect = W / H

    // Landscape photos fill edge-to-edge (cover); portrait/square photos fit uncropped (contain)
    if (imgAspect >= 1.15) {
      let sx = 0
      let sy = 0
      let sw = iw
      let sh = ih
      if (imgAspect > lcdAspect) {
        sw = ih * lcdAspect
        sx = (iw - sw) * 0.5
      } else {
        sh = iw / lcdAspect
        sy = (ih - sh) * 0.5
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H)
    } else {
      const availH = H - 78
      const drawH = availH
      const drawW = Math.min(W, drawH * imgAspect)
      const dx = (W - drawW) * 0.5
      const dy = 0
      ctx.drawImage(img, 0, 0, iw, ih, dx, dy, drawW, drawH)
    }

    // Authentic Sony bottom playback HUD strip showing real camera EXIF
    const hudGrad = ctx.createLinearGradient(0, H - 126, 0, H)
    hudGrad.addColorStop(0, "rgba(6, 8, 12, 0)")
    hudGrad.addColorStop(0.45, "rgba(6, 8, 12, 0.56)")
    hudGrad.addColorStop(1, "rgba(6, 8, 12, 0.88)")
    ctx.fillStyle = hudGrad
    ctx.fillRect(0, H - 126, W, 126)

    const leftParts = [
      info.shutter ?? "1/250",
      info.aperture ?? "F1.8",
      info.iso ?? "ISO 400",
      info.focalLength,
    ].filter(Boolean)

    ctx.textAlign = "left"
    ctx.fillStyle = "rgba(248, 250, 252, 0.94)"
    ctx.font = "600 30px monospace"
    ctx.fillText(leftParts.join("   "), 42, H - 30)

    // Right side: real camera badge (e.g. α6000 / α6500) + shot counter
    ctx.textAlign = "right"
    const counterText = `${info.seen}/${info.total}`
    ctx.font = "700 32px monospace"
    ctx.fillStyle = "#6ee7b7"
    ctx.fillText(counterText, W - 42, H - 30)

    if (info.camera) {
      const counterW = ctx.measureText(counterText).width
      ctx.font = "600 28px monospace"
      ctx.fillStyle = "rgba(226, 232, 240, 0.72)"
      ctx.fillText(`SONY ${info.camera}`, W - 42 - counterW - 28, H - 30)
    }
    ctx.textAlign = "left"

    texture.needsUpdate = true
  }

  drawStandby(isVi)

  return { texture, drawPhoto, drawStandby }
}
