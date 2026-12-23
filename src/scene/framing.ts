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

// Drawing size for a saved photograph: the postcard's 1600 px width, shrunk
// where its 4096 px height limit would shrink it anyway, and held to four
// megapixels so a tall phone does not run out of graphics memory.
export function stillSize(width: number, height: number, limit: number): [number, number] {
  const tall = Math.round((1600 * height) / width)
  const ratio = Math.min(
    (1600 / width) * Math.min(1, 4096 / (tall + 228)),
    Math.sqrt(4_000_000 / (width * height)),
    limit / Math.max(width, height),
  )
  return [Math.round(width * ratio), Math.round(height * ratio)]
}
