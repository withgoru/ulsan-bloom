import type { PerspectiveCamera, Vector3 } from 'three'

const halfDegree = Math.PI / 360

// The closest walkable pose is 1.46 m from a flower about 1.08 m across.
// Leave room to frame it even on tall phones, without widening the desktop lens.
export function walkFov(aspect: number) {
  const standard = Math.max(49, Math.min(72, 108 / aspect))
  const horizontalFit = Math.atan(0.43 / aspect) / halfDegree
  return Math.max(standard, Math.min(104, horizontalFit))
}

// Fit the authored frame at the subject plane. Angles don't scale linearly
// with aspect. Once a wider lens would distort the edges, dolly back instead.
export function fitShot(camera: PerspectiveCamera, focus: Vector3, vertical: number, aspect: number) {
  const halfHeight = Math.tan(vertical * halfDegree) * Math.max(1, aspect / camera.aspect)
  const limit = Math.tan(84 * halfDegree)
  if (halfHeight > limit)
    camera.position
      .sub(focus)
      .multiplyScalar(halfHeight / limit)
      .add(focus)
  camera.fov = Math.atan(Math.min(limit, halfHeight)) / halfDegree
}

// Move the projected subject above the reading sheet without tilting the horizon.
export function aboveArticle(camera: PerspectiveCamera) {
  camera.projectionMatrix.elements[9] = -0.44
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}
