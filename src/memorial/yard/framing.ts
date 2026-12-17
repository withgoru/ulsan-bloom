import type { PerspectiveCamera } from 'three'
import { clamp } from '../../world.ts'
import { v } from '../../scene/mesh.ts'

// Radius, azimuth, pitch and vertical span at the subject. The forward
// three-quarter angle uses the horizon and bow/stern in the supplied picture.
export const views = {
  malmo: [12.1, -1.195, 0.154, 8.53],
  ulsan: [11.86, -1.912, 0.208, 8.17],
  lng: [8.258, -0.7907, 0.10308, 5.49],
  deck: [3.105, -0.635, 0.471, 1.574],
  section: [3.788, -1.152, 0.182, 2.814],
  bridge: [3.133, -0.92, 0.188, 1.657],
} as const

export type Stop = keyof typeof views
export function frameView(c: PerspectiveCamera, at: Stop, yaw = 0, elevation = 0, zoom = 1) {
  const upright = c.aspect <= 1
  const [d, a, pitch, vspan] = views[at]
  const port = at === 'malmo' || at === 'ulsan'
  const lng = at === 'lng'
  const angle = a + yaw - (upright && lng ? 0.29 : 0)
  const tilt = clamp(pitch + elevation + (upright && lng ? 0.189 : 0), 0.046, 1.144)
  const focus = port
    ? v(0, 2.422, 0)
    : lng
      ? v(1.236 * Math.sin(2 * angle), 0.514, 0)
      : at === 'section'
        ? v(-0.227, 0.889, 0)
        : at === 'bridge'
          ? v(3.49, 1.156, 0.056)
          : v(0.14, 0.949, 0.441)
  const span = port
    ? 8.1
    : at === 'section'
      ? 3.006
      : lng
        ? upright
          ? 5.69
          : 7.63
        : at === 'deck'
          ? 2.481
          : 2.434
  const distance = d + (upright && lng ? 1.72 : 0)
  let size = Math.max(vspan, span / c.aspect)
  c.position
    .set(
      Math.sin(angle) * Math.cos(tilt) * distance,
      distance * Math.sin(tilt),
      Math.cos(angle) * Math.cos(tilt) * distance,
    )
    .add(focus)
  c.lookAt(focus)
  if (lng) {
    // The near end projects past the far end on some headings. Preserve
    // the entire silhouette at 1x when looking down the length of the ship.
    c.updateMatrixWorld()
    for (const [x, y, beam] of [
      [-4.61, 0.69, 0],
      [-3.52, 0.65, 0.48],
      [3.82, 1.84, 0.604],
      [4.56, 0.44, 0.53],
      [-4.56, 0, 0.04],
      [3.8, 0, 0.52],
    ]) {
      for (const side of [-1, 1]) {
        const p = v(x, y, beam * side).applyMatrix4(c.matrixWorldInverse)
        const half = Math.max(Math.abs(p.x) / (0.924 * c.aspect), Math.abs(p.y) / 0.766)
        size = Math.max(size, (half * 2 * distance) / -p.z)
      }
    }
  }
  c.fov = (360 / Math.PI) * Math.atan((0.5 * size) / distance)
  c.zoom = zoom
  c.updateProjectionMatrix()
}
