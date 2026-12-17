import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  type WebGLRenderer,
} from 'three'
import { sheet } from '../canvas.ts'
import { Dancer, formation, smooth } from './choreography.ts'
import { night } from './night.ts'
import { mask, maskLights } from './mask.ts'
import { order } from './costume.ts'

function contact() {
  const c = sheet(192)
  const light = c.createRadialGradient(96, 96, 2, 96, 96, 95)
  light.addColorStop(0, '#1a0a15e3')
  light.addColorStop(0.42, '#170a16aa')
  light.addColorStop(1, '#24102400')
  c.fillStyle = light
  c.fillRect(0, 0, 192, 192)
  const patch = new Mesh(
    new PlaneGeometry(1.41, 0.98),
    new MeshBasicMaterial({ map: new CanvasTexture(c.canvas), transparent: true, depthWrite: false }),
  )
  patch.rotation.x = -Math.PI / 2
  return patch
}

export const danceSeconds = 20
export class IslandPerformance {
  readonly scene = new Scene()
  private camera = new PerspectiveCamera(42, 1, 0.04, 179)
  private stage = night(this.scene)
  private cast: { dancer: Dancer; shadow: ReturnType<typeof contact> }[]
  constructor(head = mask()) {
    // Clones share the carved surface, fibre meshes and painted textures.
    this.cast = order.map((_, i) => ({ dancer: new Dancer(i, head.clone()), shadow: contact() }))
    maskLights(this.scene)
    for (const { dancer, shadow } of this.cast) this.scene.add(dancer.root, shadow)
  }
  private frame(t: number, reading: boolean) {
    const c = this.camera
    const fit = (width: number, height: number, distance: number) =>
      (Math.atan((0.5 * Math.max(width / c.aspect, height)) / distance) * 360) / Math.PI
    if (t < 4) {
      const u = smooth(t / 4)
      const r = 24 - 11.8 * u
      c.position.set(-4.2 + 4.2 * u, 5.3 - 3.91 * u, r)
      c.lookAt(0, 1.17, 0)
      c.fov = fit(29.3 - 15.8 * u, 13.2 - 6.8 * u, r)
    } else if (t < 7.25) {
      // Show the curved profile first, then widen as the sleeves open.
      const u = (t - 4) / 3.25,
        retreat = smooth((u - 0.39) / 0.61)
      const angle = 0.61 - 0.82 * u,
        r = 1.94 + retreat * 1.32
      c.position.set(r * Math.sin(angle), 1.89 - 0.31 * retreat, 0.68 + r * Math.cos(angle))
      c.lookAt(0, 1.78 - 0.41 * retreat, 0.68)
      c.fov = fit(1.39 + 1.84 * retreat, 1.069 + 1.08 * retreat, r)
    } else if (t < 12.8) {
      const u = smooth((t - 7.25) / 5.55)
      c.position.set(5.1 - 8.45 * u, 8.4 + 4.93 * u, 8.1 - 5.12 * u)
      c.lookAt(0, 0.66, 0)
      c.fov = fit(13.66, 10.94, 12.1)
    } else if (t < 16.35) {
      const u = smooth((t - 12.8) / 3.55)
      c.position.set(-7.32 + 2.1 * u, 2.54 - 0.67 * u, 3.61 + 4.16 * u)
      c.lookAt(-0.8, 1.16, 0.1)
      c.fov = fit(8.61, 4.72, 8.11)
    } else {
      const u = smooth((t - 16.35) / 3.65)
      c.position.set(0.16 + 0.82 * u, 1.07 + 1.24 * u, 10.14 + 4.69 * u)
      c.lookAt(0, 1.11, 0.33)
      c.fov = fit(12.24 + 2.23 * u, 5.18 + 2.11 * u, c.position.z - 0.33)
    }
    c.updateProjectionMatrix()
    if (reading && c.aspect >= 1.34) {
      c.projectionMatrix.elements[0] *= 0.72
      c.projectionMatrix.elements[5] *= 0.72
      c.projectionMatrix.elements[8] = 0.375
    }
  }
  render(renderer: WebGLRenderer, aspect: number, t: number, reading = false) {
    this.camera.aspect = aspect
    this.frame(t, reading)
    const { moon, lights, water, motes } = this.stage
    moon.quaternion.copy(this.camera.quaternion)
    for (const lamp of lights.children) lamp.quaternion.copy(this.camera.quaternion)
    motes.rotation.y = 0.066 * t
    motes.position.y = 0.13 * Math.sin(t * 1.8)
    water.uniforms.seconds.value = t
    for (const [i, { dancer, shadow }] of this.cast.entries()) {
      dancer.update(t)
      shadow.position.copy(formation(i, t - i * 0.045))
      shadow.position.y = 0.013
    }
    renderer.render(this.scene, this.camera)
  }
}
