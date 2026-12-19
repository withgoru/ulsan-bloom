import type { PerspectiveCamera } from 'three'
import { v } from '../../scene/mesh.ts'
import { clamp } from '../../world.ts'

// Yaw, elevation and distance. The long lens in front keeps the four lamps
// round and the cabin close to the size in the supplied advertising photo.
const views = {
  front: [Math.PI / 2, 0.088, 27.4],
  grille: [Math.PI / 2, 0.024, 7.4],
  angle: [0.917, 0.151, 12.6],
  profile: [0, 0.055, 18],
  rear: [-1.957, 0.12, 13.7],
} as const
export type View = keyof typeof views

// Sample the silhouette rather than fitting one long box. The roof is
// narrower and the bumper overhangs the wheels at both ends.
const body = [
  [3.37, 0.958, 1.302],
  [3.178, 1.731, 1.259],
  [1.283, 1.968, 1.41],
  [0.692, 2.472, 0.968],
  [-1.21, 2.47, 0.968],
  [-3.158, 1.807, 1.23],
  [-3.343, 0.721, 1.304],
  [-1.94, 0.273, 1.251],
  [1.9, 0.273, 1.25],
]
const nose = [
  [3.369, 0.962, 1.317],
  [3.164, 1.75, 1.277],
]

export function framePony(
  c: PerspectiveCamera,
  view: View,
  yaw: number,
  pitch: number,
  zoom: number,
  top = 0,
  bottom = 1,
) {
  const [heading, tilt, distance] = views[view]
  const detail = view === 'grille'
  const a = heading + yaw,
    h = clamp(tilt + pitch, 0.009, detail ? 0.47 : 0.83)
  const focus = detail ? v(3.182, 1.35, 0) : v(0, 1.36, 0)
  c.position
    .set(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h))
    .multiplyScalar(distance)
    .add(focus)
  c.lookAt(focus)
  c.updateMatrixWorld()
  // Project the outlines onto the focal plane, then centre that rectangle
  // in the space between the heading and the controls.
  let left = Infinity,
    right = -Infinity,
    low = Infinity,
    high = -Infinity
  for (const [x, y, z] of detail ? nose : body) {
    for (const side of [-1, 1]) {
      const p = v(x, y, z * side).applyMatrix4(c.matrixWorldInverse)
      p.multiplyScalar(distance / -p.z)
      left = Math.min(left, p.x)
      right = Math.max(right, p.x)
      low = Math.min(low, p.y)
      high = Math.max(high, p.y)
    }
  }
  const height = Math.max(0.275, bottom - top)
  // Portrait already shows the entire front. Step in to the centre badge,
  // plate and two inboard lamps rather than repeating the same composition.
  const width = detail && c.aspect < 1 ? (right - left) * 0.619 : right - left
  const span = Math.max(width / (c.aspect * 0.9), (high - low) / (height * (detail ? 0.73 : 0.9)))
  c.fov = (360 / Math.PI) * Math.atan(span / (2 * distance))
  c.zoom = zoom
  c.updateProjectionMatrix()
  c.projectionMatrix.elements[8] = ((right + left) * zoom) / (span * c.aspect)
  c.projectionMatrix.elements[9] = top + bottom - 1 + ((high + low) * zoom) / span
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
}
