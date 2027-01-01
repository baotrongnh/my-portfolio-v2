// Precision procedural Three.js geometries for the 3D Hero Studio models.

export function createRoundedSlabGeo(
  THREE: typeof import("three"),
  width: number,
  depth: number,
  thickness: number,
  radius: number,
  bevel = 0.02,
) {
  const shape = new THREE.Shape()
  const hw = width / 2
  const hd = depth / 2
  const r = Math.min(radius, hw, hd)
  shape.moveTo(-hw + r, -hd)
  shape.lineTo(hw - r, -hd)
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r)
  shape.lineTo(hw, hd - r)
  shape.quadraticCurveTo(hw, hd, hw - r, hd)
  shape.lineTo(-hw + r, hd)
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r)
  shape.lineTo(-hw, -hd + r)
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd)

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  })
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, -thickness / 2, 0)
  geo.computeVertexNormals()
  return geo
}

// Classic Grand Piano S-curve rim silhouette
export function createGrandPianoRimShape(THREE: typeof import("three")) {
  const s = new THREE.Shape()
  s.moveTo(-1.38, -0.36)
  s.lineTo(-1.38, 1.32)
  s.bezierCurveTo(-1.38, 1.98, -0.35, 2.02, 0.08, 1.46)
  s.bezierCurveTo(0.45, 0.96, 0.62, 0.52, 1.18, 0.24)
  s.bezierCurveTo(1.36, 0.14, 1.38, -0.02, 1.38, -0.36)
  s.lineTo(-1.38, -0.36)
  return s
}

export function createGuitarBodyGeo(THREE: typeof import("three")) {
  const s = new THREE.Shape()
  s.moveTo(0, -1.48)
  s.bezierCurveTo(0.95, -1.48, 1.18, -0.92, 1.04, -0.34)
  s.bezierCurveTo(0.94, -0.06, 0.64, 0.06, 0.64, 0.28)
  s.bezierCurveTo(0.64, 0.58, 0.94, 0.78, 0.84, 1.12)
  s.bezierCurveTo(0.74, 1.42, 0.36, 1.52, 0, 1.52)
  s.bezierCurveTo(-0.36, 1.52, -0.74, 1.42, -0.84, 1.12)
  s.bezierCurveTo(-0.94, 0.78, -0.64, 0.58, -0.64, 0.28)
  s.bezierCurveTo(-0.64, 0.06, -0.94, -0.06, -1.04, -0.34)
  s.bezierCurveTo(-1.18, -0.92, -0.95, -1.48, 0, -1.48)

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.028,
    bevelSegments: 4,
    curveSegments: 24,
  })
  geo.translate(0, 0, -0.21)
  geo.computeVertexNormals()
  return geo
}

export function createViolinBodyGeo(THREE: typeof import("three")) {
  const s = new THREE.Shape()
  s.moveTo(0, -1.35)
  s.bezierCurveTo(0.72, -1.35, 0.96, -0.96, 0.88, -0.5)
  s.bezierCurveTo(0.84, -0.32, 0.56, -0.26, 0.5, -0.02)
  s.bezierCurveTo(0.47, 0.16, 0.64, 0.34, 0.72, 0.44)
  s.bezierCurveTo(0.78, 0.78, 0.58, 1.18, 0, 1.18)
  s.bezierCurveTo(-0.58, 1.18, -0.78, 0.78, -0.72, 0.44)
  s.bezierCurveTo(-0.64, 0.34, -0.47, 0.16, -0.5, -0.02)
  s.bezierCurveTo(-0.56, -0.26, -0.84, -0.32, -0.88, -0.5)
  s.bezierCurveTo(-0.96, -0.96, -0.72, -1.35, 0, -1.35)

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.032,
    bevelSegments: 4,
    curveSegments: 24,
  })
  geo.translate(0, 0, -0.12)
  geo.computeVertexNormals()
  return geo
}
