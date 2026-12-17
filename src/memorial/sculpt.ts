import {
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  type Material,
  type Vector3,
} from 'three'
import { clamp } from '../world.ts'
import { v } from '../scene/mesh.ts'

// Dimensions for the carved face and headdress are in one local coordinate
// system. Convert to metres only once, on the complete head.
export const point = (x: number, y: number, z: number) => v(x, 412 - y, z)
export const bell = (x: number, r: number) => Math.exp(-((x / r) ** 2))
export function profile(rows: number[][], at: number, axis: number) {
  let i = 0
  while (i < rows.length - 2 && at > rows[i + 1][0]) i++
  const a = rows[i],
    b = rows[i + 1],
    prev = rows[Math.max(0, i - 1)],
    next = rows[Math.min(rows.length - 1, i + 2)]
  const h = b[0] - a[0],
    t = clamp((at - a[0]) / h, 0, 1)
  const m0 = (b[axis] - prev[axis]) / (b[0] - prev[0])
  const m1 = (next[axis] - a[axis]) / (next[0] - a[0])
  return (
    (1 - t) * (1 - t) * ((1 + 2 * t) * a[axis] + t * h * m0) +
    t * t * ((3 - 2 * t) * b[axis] + (t - 1) * h * m1)
  )
}

export function painted(c: CanvasRenderingContext2D, roughness = 0.65) {
  const map = new CanvasTexture(c.canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return new MeshStandardMaterial({ map, side: DoubleSide, roughness })
}

export function surface(
  cols: number,
  rows: number,
  material: Material,
  sample: (u: number, t: number) => Vector3,
  tex?: (pt: Vector3, u: number, t: number) => [number, number],
) {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        t = j / rows
      const q = sample(u, t)
      positions.push(q.x, q.y, q.z)
      if (tex) uv.push(...tex(q, u, t))
      else uv.push(u, 1 - t)
      if (j && i) {
        const a = j * (cols + 1) + i
        indices.push(a - cols - 2, a - 1, a, a, a - cols - 1, a - cols - 2)
      }
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return new Mesh(g, material)
}
