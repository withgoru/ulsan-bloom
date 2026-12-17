import { aboveArticle } from '../scene/framing.ts'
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
import { Dancer } from './choreography.ts'
import { pose, smooth, type Pose } from './steps.ts'
import { whiteSilk } from './drape.ts'
import { cheonui } from './embroidery.ts'
import { night } from './night.ts'
import { mask, maskLights } from './mask.ts'
import { order } from './costume.ts'

function contactMap() {
  const c = sheet(192)
  const light = c.createRadialGradient(96, 96, 2, 96, 96, 95)
  light.addColorStop(0, '#1a0a15e3')
  light.addColorStop(0.42, '#170a16be')
  light.addColorStop(1, '#24102400')
  c.fillStyle = light
  c.fillRect(0, 0, 192, 192)
  return new CanvasTexture(c.canvas)
}

function contact(map: CanvasTexture, w = 1.47, h = 1.08) {
  const patch = new Mesh(
    new PlaneGeometry(w, h),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  patch.rotation.x = -Math.PI / 2
  return patch
}

export const danceSeconds = 20
export class IslandPerformance {
  readonly scene = new Scene()
  private camera = new PerspectiveCamera(42, 1, 0.04, 179)
  private stage = night(this.scene)
  private cast: { dancer: Dancer; shadow: ReturnType<typeof contact>; feet: ReturnType<typeof contact>[] }[]
  constructor(head = mask()) {
    // Clones share the carved surface, fibre meshes and painted textures.
    const white = whiteSilk(),
      green = cheonui(),
      shadow = contactMap()
    this.cast = order.map((_, i) => ({
      dancer: new Dancer(i, head.clone(), white, green),
      shadow: contact(shadow),
      feet: [contact(shadow, 0.39, 0.54), contact(shadow, 0.39, 0.54)],
    }))
    maskLights(this.scene)
    for (const { dancer, shadow, feet } of this.cast) this.scene.add(dancer.root, shadow, ...feet)
  }
  private frame(t: number, reading: boolean, poses: Pose[]) {
    const c = this.camera
    const fit = (width: number, height: number, distance: number) =>
      (Math.atan((0.5 * Math.max(width / c.aspect, height)) / distance) * 360) / Math.PI
    if (t < 4) {
      const u = smooth(t / 3.91)
      const r = 23.5 - 11.18 * u
      c.position.set(-4.16 + 4.26 * u, 5.15 - 3.89 * u, r)
      c.lookAt(0, 1.26, 0.1)
      c.fov = fit(28.8 - 15.99 * u, 13.2 - 8.5 * u, r - 0.35)
    } else if (t < 7.7) {
      // Follow the centre mask through the bow. Pull back before the throw
      // so there is room above the headdress for the silk at its apex.
      const body = poses[2]
      const head = body.hip.clone()
      head.set(0, 0.77, 0.124).applyQuaternion(body.body).add(body.hip)
      const u = (t - 4) / 3.7
      const open = smooth((t - 4.83) / 0.95)
      const a = 0.53 - 0.81 * u
      const r = 2.55 + open * 1.96
      const x = head.x * (1 - open),
        y = head.y + (1.34 - head.y) * open,
        z = head.z + (body.center.z - head.z) * open
      c.position.set(x + r * Math.sin(a), 1.49 + 0.26 * open, z + r * Math.cos(a))
      c.lookAt(x, y, z)
      c.fov = fit(1.65 + 2.69 * open, 1.013 + 2.28 * open, r)
    } else if (t < 11.75) {
      const u = smooth((t - 7.7) / 4.05)
      c.position.set(4.87 - 8.59 * u, 7.63 + 4.47 * u, 7.7 - 4.86 * u)
      c.lookAt(0, 0.7, 0)
      c.fov = fit(13.51, 10.43, 12.1)
    } else if (t < 14.53) {
      const u = smooth((t - 11.75) / 2.78)
      c.position.set(-7.56 + 2.62 * u, 2.53 - 1.22 * u, 3.52 + 4.16 * u)
      c.lookAt(-0.93, 1.36, 0.12)
      c.fov = fit(9.04, 5.23, 8.01)
    } else if (t < 16.62) {
      const u = (t - 14.53) / 2.09
      const blue = poses[0].center
      c.position.set(blue.x + 2.37 - 1.1 * u, 1.32 + 0.33 * u, blue.z + 3.8 + 0.46 * u)
      c.lookAt(blue.x + 0.38 + 0.24 * u, 1.16, blue.z - 0.1)
      c.fov = fit(4.03, 2.86, 4.14)
    } else {
      const u = smooth((t - 16.62) / 3.38)
      const r = 11.5 + 3.41 * u
      c.position.set(-0.86 + 1.26 * u, 1.41 + 0.9 * u, r)
      c.lookAt(0, 1.33, 0.33)
      c.fov = fit(12.77 + 0.84 * u, 4.37 + 1.22 * u, r - 0.42)
    }
    c.updateProjectionMatrix()
    if (reading && c.aspect <= 1) aboveArticle(c)
    else if (reading && c.aspect >= 1.34) {
      c.projectionMatrix.elements[0] *= 0.72
      c.projectionMatrix.elements[5] *= 0.72
      c.projectionMatrix.elements[8] = 0.375
    }
  }
  render(renderer: WebGLRenderer, aspect: number, t: number, reading = false) {
    this.camera.aspect = aspect
    const poses = order.map((_, i) => pose(i, t))
    this.frame(t, reading, poses)
    const { moon, lights, water, motes } = this.stage
    moon.quaternion.copy(this.camera.quaternion)
    for (const lamp of lights.children) lamp.quaternion.copy(this.camera.quaternion)
    motes.rotation.y = 0.066 * t
    motes.position.y = 0.13 * Math.sin(t * 1.8)
    water.uniforms.seconds.value = t
    for (const [i, { dancer, shadow, feet }] of this.cast.entries()) {
      const body = poses[i]
      dancer.update(body, t, this.camera.position, reading)
      shadow.position.copy(body.center)
      shadow.position.y = 0.009
      for (const [j, patch] of feet.entries()) {
        const { at, yaw } = body.feet[j]
        patch.position.set(at.x + 0.05 * Math.sin(yaw), 0.012, at.z + 0.05 * Math.cos(yaw))
        patch.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ')
        patch.material.opacity = 0.85 / (1 + 16 * at.y)
      }
    }
    renderer.render(this.scene, this.camera)
  }
}
