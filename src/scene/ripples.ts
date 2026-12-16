import {
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
} from 'three'
import { Batch, color, tau, v } from './mesh.ts'
import { random } from '../world.ts'

// Feather the water contact so the silhouettes do not float above the surface.
export function waterline(width: number, depth: number, foam = false) {
  const group = new Group()
  const plane = new PlaneGeometry(2, 2, 16, 16)
  const tint = []
  const coords = plane.getAttribute('position')
  for (let i = 0; i < coords.count; i++) {
    const a = Math.hypot(coords.getX(i), coords.getY(i))
    tint.push(0.016, 0.085, 0.113, Math.max(0, 1 - a * a) ** 2 * 0.66)
  }
  plane.setAttribute('color', new Float32BufferAttribute(tint, 4))
  const shade = new Mesh(
    plane,
    new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  )
  shade.rotation.x = -Math.PI / 2
  shade.position.y = 0.008
  const b = new Batch()
  const rng = random(546)
  const ink = color(foam ? '#defcff' : '#e0f8ed')
  for (let j = 0; j < 3; j++) {
    const f = (a: number, r: number) => v(Math.cos(a) * r, 0.017, Math.sin(a) * r)
    const n = 60
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        c = ((i + 1) * tau) / n
      const r = 0.48 + 0.19 * j + 0.034 * Math.cos(a * 3 + j)
      const w = (foam ? 0.057 : 0.029) * rng()
      if (rng() < 0.3) continue
      b.quad(f(a, r), f(c, r), f(c, r + w), f(a, r + w), ink)
    }
  }
  const rings = b.build(
    new MeshBasicMaterial({
      vertexColors: true,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      opacity: foam ? 0.86 : 0.57,
    }),
  )
  group.scale.set(width, 1, depth)
  group.add(shade, rings)
  return { group, rings }
}

// An impulse sends each drop through a slightly different ballistic arc.
export function spray() {
  const count = 52,
    rng = random(187)
  const mesh = new InstancedMesh(
    new SphereGeometry(1, 5, 3),
    new MeshBasicMaterial({
      color: '#ebffff',
      transparent: true,
      opacity: 0.83,
      depthWrite: false,
    }),
    count,
  )
  mesh.frustumCulled = false
  const drops = Array.from({ length: count }, () => {
    const a = tau * rng(),
      r = 0.16 + rng() * 0.84
    return {
      x: r * Math.cos(a),
      z: r * Math.sin(a),
      delay: rng() * 0.16,
      height: 0.22 + 0.8 * rng(),
      size: 0.015 + 0.041 * rng(),
    }
  })
  const mark = new Object3D()
  function animate(t: number) {
    mesh.visible = t >= 0 && t < 1
    if (!mesh.visible) return
    let n = 0
    for (const d of drops) {
      const u = (t - d.delay) / (1 - d.delay)
      if (u < 0 || u >= 1) continue
      const y = u * 4 * (1 - u) * d.height
      const size = d.size * (1 - u ** 2)
      mark.position.set(d.x * u, y, d.z * u)
      mark.scale.set(size, size * (1.4 + Math.abs(u - 0.5)), size)
      mark.updateMatrix()
      mesh.setMatrixAt(n++, mark.matrix)
    }
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, animate }
}
