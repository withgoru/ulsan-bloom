import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three'
import { clamp } from '../world.ts'
import { panels, rockX, rockY, strata } from './bangudae.ts'
import { cloudField } from './horizon.ts'

function edgeDistance(p: Vector2, border: Vector2[]) {
  let best = Infinity
  for (let i = 0, j = border.length - 1; i < border.length; j = i++) {
    const a = border[j],
      b = border[i]
    const dx = b.x - a.x,
      dy = b.y - a.y
    const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1)
    best = Math.min(best, (p.x - a.x - dx * t) ** 2 + (p.y - a.y - dy * t) ** 2)
  }
  return Math.sqrt(best)
}

// Subdivide only the inside of each traced contour. Both triangles sharing
// a long edge use the same midpoint, including at the boundary of a side wall.
function tessellate(border: Vector2[], spacing: number) {
  const points = [...border]
  const triangles: number[] = []
  const midpoints = new Map<number, number>()
  const key = (a: number, b: number) => {
    const high = Math.max(a, b)
    return (high * (high + 1)) / 2 + Math.min(a, b)
  }
  function divide(a: number, b: number, c: number) {
    const ab = points[a].distanceToSquared(points[b])
    const bc = points[b].distanceToSquared(points[c])
    const ca = points[c].distanceToSquared(points[a])
    if (Math.max(ab, bc, ca) <= spacing * spacing) {
      // The reference runs downwards, so reverse winding for the +Z face.
      triangles.push(a, c, b)
      return
    }
    if (bc > ab && bc >= ca) [a, b, c] = [b, c, a]
    else if (ca > ab && ca > bc) [a, b, c] = [c, a, b]
    const k = key(a, b)
    let m = midpoints.get(k)
    if (m === undefined) {
      m = points.length
      points.push(points[a].clone().lerp(points[b], 0.5))
      midpoints.set(k, m)
    }
    divide(a, m, c)
    divide(m, b, c)
  }
  const faces = ShapeUtils.triangulateShape(border, [])
  for (const [a, b, c] of faces) divide(a, b, c)
  const perimeter: number[] = []
  function trace(a: number, b: number) {
    const m = midpoints.get(key(a, b))
    if (m === undefined) {
      perimeter.push(a)
      return
    }
    trace(a, m)
    trace(m, b)
  }
  for (let i = 0; i < border.length; i++) trace(i, (i + 1) % border.length)
  return { points, triangles, perimeter, faces }
}

export function relief() {
  const xyz: number[] = [],
    uv: number[] = [],
    shade: number[] = [],
    index: number[] = []
  const noise = cloudField(99)
  function vertex(p: Vector2, z: number, light: number, front = false) {
    xyz.push(rockX(p.x), rockY(p.y), z)
    shade.push(light)
    if (front) uv.push(p.x / 1000, 1 - p.y / 521)
    else uv.push(0, 0)
  }
  const wallFaces = panels.map((outline) => ({ outline, front: 0, shade: 1 }))
  for (const [i, { outline: panel, front: offset, shade: brightness }] of [
    ...wallFaces,
    ...strata,
  ].entries()) {
    const engraved = i < panels.length
    const border = panel.map(([x, y]) => new Vector2(x, y))
    const { points, triangles, perimeter, faces } = tessellate(border, engraved ? 11 : 27)
    const start = xyz.length / 3
    // Preserve the measured front outline. Only displace along its normal.
    // The worn bevel makes a continuous dark crevice at shared boundaries.
    for (const p of points) {
      const u = p.x / 1000,
        v = p.y / 521
      const rock = noise(u * 1.7, v * 2.6)
      const detail = noise(u * 5.43, v * 8.16)
      const bevel = Math.max(0, 1 - edgeDistance(p, border) / (engraved ? 3 + 5 * detail : 7 + 16 * detail))
      const groove = bevel ** 2
      const surface = 0.16 * (rock - 0.5) + 0.058 * (detail - 0.5)
      const z = engraved
        ? surface +
          (0.067 * Math.sin(i * 4.1) + 0.084 * Math.sin(5 * u - 3 * v)) * (1 - bevel) -
          0.076 * groove
        : offset + surface * 3.7 + 0.21 * Math.sin(8 * u - 2 * v + i) - 0.21 * groove
      vertex(p, z, brightness * (1 - (engraved ? 0.59 : 0.36) * groove), engraved)
    }
    for (const id of triangles) index.push(start + id)
    // Close the flanks and back. Separate vertices keep the break in
    // the normal sharp and avoid projecting animal drawings onto the sides.
    const rear = xyz.length / 3
    const depth = engraved ? (i >= 7 ? -0.56 : -0.82 - 0.11 * Math.cos(i)) : offset - 1.95
    for (const p of border) vertex(p, depth, 0.38 * brightness)
    for (const [a, b, c] of faces) index.push(rear + a, rear + b, rear + c)
    const wall = xyz.length / 3
    for (const [j, id] of perimeter.entries()) {
      vertex(points[id], xyz[(start + id) * 3 + 2], 0.61 * brightness)
      vertex(points[id], depth, 0.24 * brightness)
      const a = wall + j * 2,
        b = wall + ((j + 1) % perimeter.length) * 2
      index.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setAttribute('exposure', new Float32BufferAttribute(shade, 1))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}
