import {
  CanvasTexture,
  Group,
  Raycaster,
  Vector2,
  type Camera,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Scene,
} from 'three'
import { sheet } from '../canvas.ts'
import { clamp, random } from '../world.ts'
import { tau } from './mesh.ts'

// Two transparent planes keep the gate cheap on phones. The flower remains
// a full-size object in front of both layers, with its own shutter control.
function glass(trim: boolean) {
  const c = sheet(768)
  c.translate(384, 384)
  const rand = random(trim ? 2161 : 3456)
  const circle = (radius: number, paint: string, width: number, arc = tau) => {
    c.lineWidth = width
    c.strokeStyle = paint
    c.beginPath()
    c.arc(0, 0, radius, 0, arc)
    c.stroke()
  }
  if (!trim) {
    const light = c.createRadialGradient(0, 0, 15, 0, 0, 367)
    for (const [r, hue] of [
      [0, '#132f44db'],
      [0.52, '#15525be6'],
      [0.69, '#218e90e1'],
      [0.77, '#89fff1ee'],
      [0.78, '#fff6bb'],
      [0.83, '#ffe09d6a'],
      [1, '#defff100'],
    ] as const)
      light.addColorStop(r, hue)
    c.fillStyle = light
    c.fillRect(-384, -384, 768, 768)
    for (let i = 0; i < 225; i++) {
      c.rotate(rand() * tau)
      c.fillStyle = i % 4 ? '#b5ffe590' : '#fff2b9'
      c.beginPath()
      c.ellipse(0, rand() * 265, rand() * 3.2, 0.75 + rand() * 2, 0, 0, tau)
      c.fill()
    }
    for (let i = 0; i < 38; i++) {
      c.rotate(rand() * tau)
      circle(158 + rand() * 121, '#d8fffe42', rand() * 2, rand() * 1.9)
    }
    circle(286, '#ffffce', 5)
    circle(295, '#bd7c3c', 2)
    circle(301, '#fff4aa', 3)
  } else {
    for (let i = 0; i < 16; i++) {
      c.rotate(tau / 16)
      c.fillStyle = '#fffac7'
      c.strokeStyle = '#bc8842'
      c.lineWidth = 1.5
      c.beginPath()
      c.moveTo(0, 285)
      c.bezierCurveTo(-25, 310, -6, 318, 0, i % 4 ? 332 : 350)
      c.bezierCurveTo(7, 318, 25, 310, 0, 285)
      c.fill()
      c.stroke()
      c.fillStyle = '#2d9487'
      c.beginPath()
      c.ellipse(0, 308, 4, 9, 0, 0, tau)
      c.fill()
      c.rotate(tau / 32)
      for (const side of [-1, 1]) {
        c.fillStyle = '#ffedac'
        c.beginPath()
        c.ellipse(23 * side, 309, 4, 21, side * 1.26, 0, tau)
        c.fill()
      }
      c.rotate(-tau / 32)
    }
  }
  const map = new CanvasTexture(c.canvas)
  map.colorSpace = SRGBColorSpace
  return new Mesh(
    new PlaneGeometry(3.85, 3.85),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
}

export class Portal {
  private root = new Group()
  private disk = glass(false)
  private trim = glass(true)
  private since = 0
  private showing = false
  constructor(scene: Scene) {
    this.root.visible = false
    this.root.position.y = 1.47
    this.trim.position.z = 0.015
    this.root.add(this.disk, this.trim)
    scene.add(this.root)
  }
  hit(camera: Camera, x: number, y: number) {
    if (!this.root.visible) return false
    const ray = new Raycaster()
    ray.setFromCamera(new Vector2(x, y), camera)
    const uv = ray.intersectObject(this.disk)[0]?.uv
    return !!uv && Math.hypot(uv.x - 0.5, uv.y - 0.5) < 0.42
  }
  set(active: boolean, open = false) {
    this.showing = active
    this.since = open ? performance.now() / 1000 : -10
    if (!active) this.root.visible = false
  }
  update(bloom: Group | undefined, seconds: number, hide: boolean, range: number) {
    this.root.visible = Boolean(this.showing && bloom && !hide && range < 11)
    if (!bloom || !this.root.visible) return false
    const t = clamp((seconds - this.since) / 1.15, 0, 1)
    const amount = (1 - (1 - t) ** 3) * clamp((11 - range) / 3, 0, 1)
    this.root.position.set(bloom.position.x, 1.46, bloom.position.z)
    this.root.rotation.y = bloom.rotation.y
    this.root.translateZ(-0.85)
    this.root.scale.setScalar(0.03 + 0.97 * amount)
    this.trim.rotation.z = seconds * 0.062
    this.disk.rotation.z = -seconds * 0.128
    this.trim.material.opacity = this.disk.material.opacity = amount
    return true
  }
}
