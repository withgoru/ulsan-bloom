import {
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
  type Scene,
  type Texture,
  type Camera,
} from 'three'

// A leaf card has empty space between its leaves. Cache the cutout once
// instead of querying canvas pixels in the render loop.
const masks = new WeakMap<Texture, Uint8Array>()
function cutout(tex: Texture, x: number, y: number, threshold: number) {
  const source = tex.image
  if (!(source instanceof HTMLCanvasElement)) return true
  const { width: w, height: h } = source
  let alpha = masks.get(tex)
  if (!alpha) {
    const pixels = source.getContext('2d')!.getImageData(0, 0, w, h).data
    alpha = new Uint8Array(w * h)
    for (let i = 0; i < alpha.length; i++) alpha[i] = pixels[i * 4 + 3]
    masks.set(tex, alpha)
  }
  const col = Math.min(w - 1, Math.floor(x * w)),
    row = Math.min(h - 1, Math.floor((tex.flipY ? 1 - y : y) * h))
  return alpha[row * w + col] >= threshold * 255
}

// Use the same world transforms and visible geometry that were just drawn.
// Exclude translucent water, the sky, tiny grass blades and moving actors.
export function sightline(scene: Scene, moving: Scene, sky: Mesh, camera: Camera) {
  const surfaces: Mesh[] = []
  for (const child of scene.children) {
    if (child === moving || child === sky) continue
    child.traverseVisible((object) => {
      if (!(object instanceof Mesh) || object instanceof InstancedMesh) return
      const m = object.material
      if (!(m instanceof MeshBasicMaterial) || !m.visible || !m.depthWrite) return
      if (!object.geometry.boundingBox) object.geometry.computeBoundingBox()
      surfaces.push(object)
    })
  }
  const ray = new Raycaster()
  ray.near = 0.04
  const direction = new Vector3()
  return (point: Vector3) => {
    direction.subVectors(point, camera.position)
    ray.far = direction.length() - 0.044
    ray.set(camera.position, direction.normalize())
    for (const hit of ray.intersectObjects(surfaces, false)) {
      const m = (hit.object as Mesh).material as MeshBasicMaterial
      if (m.alphaTest && m.map && hit.uv && !cutout(m.map, hit.uv.x, hit.uv.y, m.alphaTest)) continue
      return false
    }
    return true
  }
}
