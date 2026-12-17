import {
  DoubleSide,
  DynamicDrawUsage,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  type BufferAttribute,
  type Material,
  type Vector3,
} from 'three'
import { sheet } from '../canvas.ts'
import { v } from '../scene/mesh.ts'
import { spans } from './hansam.ts'
import { painted } from './sculpt.ts'

// Dynamic surfaces are laid out in cloth coordinates. The texture, seam and
// highlights follow the moving cloth rather than sliding over the folds.
export function panel<M extends Material>(cols: number, rows: number, material: M) {
  const geo = new PlaneGeometry(1, 1, cols, rows)
  const pos = geo.attributes.position as BufferAttribute
  const normal = geo.attributes.normal as BufferAttribute
  pos.setUsage(DynamicDrawUsage)
  normal.setUsage(DynamicDrawUsage)
  const mesh = new Mesh(geo, material)
  mesh.frustumCulled = false
  return {
    mesh,
    pos,
    finish() {
      pos.needsUpdate = true
      geo.computeVertexNormals()
    },
  }
}
export function whiteSilk() {
  const c = sheet(192, 768)
  c.fillStyle = '#fffdf6'
  c.fillRect(0, 0, 192, 768)
  c.fillStyle = '#98755517'
  for (let j = 0; j < 768; j += 3) c.fillRect(0, j, 192, 0.7)
  c.fillStyle = '#b99d7b10'
  for (let i = 0; i < 192; i += 2) c.fillRect(i, 0, 0.63, 768)
  // Two narrow lines of stitching and a turned hem on the free end.
  for (const offset of [2, 6]) {
    c.strokeStyle = '#c2aa894a'
    c.lineWidth = 1.3
    c.beginPath()
    c.moveTo(offset, 0)
    c.lineTo(offset, 768 - offset - 3)
    c.lineTo(192 - offset, 768 - offset - 3)
    c.lineTo(192 - offset, 0)
    c.stroke()
  }
  const mat = painted(c, 0.67)
  mat.emissive.set('#545465')
  mat.color.set('#e8eeff')
  return mat
}

// Cubic interpolation of each physical warp leaves the silhouette smooth
// in the close-up. Add smaller, travelling creases between the three lines.
function warp(points: Vector3[], k: number, u: number, target: Vector3) {
  const a = points[k < 3 ? k : k - 3],
    b = points[k]
  const c = points[k + 3],
    d = points[k + 6] ?? c
  const u2 = u * u,
    u3 = u2 * u
  target
    .copy(a)
    .multiplyScalar(0.5 * (-u + 2 * u2 - u3))
    .addScaledVector(b, 1 - 2.5 * u2 + 1.5 * u3)
    .addScaledVector(c, 0.5 * (u + 4 * u2 - 3 * u3))
    .addScaledVector(d, 0.5 * (u3 - u2))
}

export function silkPanel(mat: MeshStandardMaterial, phase: number, detail: boolean) {
  const slices = detail ? 3 : 1
  const cols = detail ? 16 : 10,
    rows = spans * slices
  const { pos, mesh, finish } = panel(cols, rows, mat)
  const left = v(0, 0, 0),
    right = v(0, 0, 0),
    normal = v(0, 0, 0),
    along = v(0, 0, 0)
  const centers = Array.from({ length: rows + 1 }, () => v(0, 0, 0))
  function update(points: Vector3[], t: number) {
    for (let j = 0; j <= rows; j++) {
      const k = Math.min(spans - 1, Math.floor(j / slices))
      warp(points, k * 3 + 1, j / slices - k, centers[j])
    }
    for (let j = 0; j <= rows; j++) {
      const u = j / rows,
        k = Math.min(spans - 1, Math.floor(j / slices))
      const c = centers[j]
      warp(points, k * 3, j / slices - k, left)
      warp(points, k * 3 + 2, j / slices - k, right)
      along.subVectors(centers[Math.min(j + 1, rows)], centers[Math.max(0, j - 1)])
      normal.subVectors(right, left).cross(along).normalize()
      left.sub(c)
      right.sub(c)
      const sweep = Math.sin(4.28 * t - 6.8 * u + phase)
      const roll = 1.3 * sweep + 0.54 * Math.sin(2.72 * t + phase + 11 * u)
      for (let i = 0; i <= cols; i++) {
        const f = (2 * i) / cols - 1
        const l = (f - 1) * f * 0.5,
          r = (f + 1) * f * 0.5
        const fold = 0.014 * Math.sin(f * 7.6 + roll) + 0.006 * Math.sin(f * 14 - 1.6 * roll + 2.4 * u)
        const edge = (0.037 * sweep + 0.019 * Math.sin(f * 2.7 + 3 * t + phase - 13 * u)) * f * f
        const depth = Math.min(1, 9 * u) * (edge + fold)
        const hem = u ** 8 * (0.039 * Math.sin(f * 3.8 + roll) - 0.041 * f * f)
        const x = c.x + left.x * l + right.x * r + normal.x * depth
        const y = c.y + left.y * l + right.y * r + normal.y * depth + hem
        const z = c.z + left.z * l + right.z * r + normal.z * depth
        pos.setXYZ(j * (cols + 1) + i, x, Math.max(0.014, y), z)
      }
    }
    finish()
  }
  return { mesh, update }
}

export const fabric = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.71 })
