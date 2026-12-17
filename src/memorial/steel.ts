import { DoubleSide, Group, MeshBasicMaterial, type Vector3 } from 'three'
import { Structure } from '../scene/structure.ts'
import { color, v } from '../scene/mesh.ts'

export const white = '#e4e9f1'
export const edge = '#f9fafb'
export const steel = '#8393a7'
export const iron = '#414e61'
export const coal = '#181f30'
export const glass = '#102435'
export const signal = '#e08525'
export const sides = [-1, 1] as const

// One draw per set of steelwork. The miniature and the inspection camera
// share buffers. Keep the small fittings separate to cull them across the park.
export function assembly(b: Structure, name: string): Group {
  const geometry = b.build(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }))
  b.root.name = name
  b.root.add(geometry)
  return b.root
}

// Subpixel details share a batch per exhibit. Omit it in distant views.
export function fittings(b: Structure) {
  const parts = assembly(b, 'fittings')
  parts.userData.nearOnly = true
  return parts
}

export function pipe(b: Structure, radius: number, paint: string, ...pts: Vector3[]) {
  for (let j = 1; j < pts.length; j++) b.pole(pts[j - 1], pts[j], radius, radius, paint, 6)
}

export function handrail(b: Structure, a: Vector3, c: Vector3, high = 0.038, paint = white, width = 0.0024) {
  const n = Math.ceil(a.distanceTo(c) / (high * 2.95))
  const y = v(0, high, 0)
  for (let j = 0; j <= n; j++) {
    const p = a.clone().lerp(c, j / n)
    b.pole(p, p.clone().add(y), width, width, paint, 3)
  }
  for (const t of [0.49, 1])
    b.pole(a.clone().addScaledVector(y, t), c.clone().addScaledVector(y, t), width, width, paint, 4)
}

// The successive cross sections are ordered the same way along a taper.
export function skin(b: Structure, a: Vector3[], c: Vector3[], paints: string[]) {
  for (let i = 0; i < paints.length; i++) {
    const j = (i + 1) % a.length
    const tone = paints[i]
    b.quad(a[i], a[j], c[j], c[i], color(tone, 0.84), color(tone))
  }
}

// The bends are circular in section. Bevel each corner on the centreline
// and transport a perpendicular frame to each ring, rather than intersecting
// open cylinders at a joint.
export function tubing(b: Structure, radius: number, paint: string, nodes: Vector3[], facets = 8) {
  const path = [nodes[0]]
  for (let i = 1; i < nodes.length - 1; i++) {
    const p = nodes[i]
    const length = Math.min(
      radius * 2.45,
      0.45 * p.distanceTo(nodes[i - 1]),
      0.45 * p.distanceTo(nodes[i + 1]),
    )
    const a = nodes[i - 1].clone().sub(p).setLength(length).add(p)
    const c = nodes[i + 1].clone().sub(p).setLength(length).add(p)
    for (let j = 0; j <= 3; j++) {
      const u = j / 3
      path.push(
        a
          .clone()
          .multiplyScalar((1 - u) ** 2)
          .addScaledVector(p, 2 * u * (1 - u))
          .addScaledVector(c, u * u),
      )
    }
  }
  path.push(nodes.at(-1)!)
  let up = v(0, 1, 0)
  const basis = path.map((at, i) => {
    const before = path[Math.max(0, i - 1)],
      after = path[Math.min(path.length - 1, i + 1)]
    const tangent = at.clone().sub(before).normalize().add(after.clone().sub(at).normalize()).normalize()
    if (Math.abs(tangent.dot(up)) > 0.995) up = Math.abs(tangent.x) < 0.75 ? v(1, 0, 0) : v(0, 0, 1)
    up = up.clone().addScaledVector(tangent, -tangent.dot(up)).normalize()
    return [up, tangent.cross(up)]
  })
  b.rings(path.length - 1, facets, (i, a) => {
    const [m, n] = basis[i]
    const normal = m.clone().multiplyScalar(Math.cos(a)).addScaledVector(n, Math.sin(a))
    return [
      path[i].clone().addScaledVector(normal, radius),
      color(paint, Math.max(0.3, 0.76 + normal.y * 0.48 - normal.x * 0.18 + normal.z * 0.16)),
    ]
  })
}
