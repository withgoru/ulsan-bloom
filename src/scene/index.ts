import {
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  type Group,
  type Mesh,
  type Material,
  type Texture,
} from 'three'
import { type Point, type Pose } from '../world.ts'
import { createBloom, flowerHeight } from './bloom.ts'
import { v } from './mesh.ts'
import { fixtures } from './fixtures.ts'
import { planting } from './planting.ts'
import { floorArt, sky, terrain } from './terrain.ts'

export class Garden {
  readonly camera = new PerspectiveCamera(64, 1, 0.045, 110)
  readonly scene = new Scene()
  private renderer: WebGLRenderer
  private dome: Mesh
  private time: { value: number }

  private bloom?: Group
  private width = 1
  private height = 1
  private draft = false

  plant(site: Point, art: HTMLCanvasElement) {
    if (this.bloom) {
      this.bloom.removeFromParent()
      this.release(this.bloom)
    }
    this.bloom = createBloom(site, art)
    this.scene.add(this.bloom)
  }
  projection() {
    const at = this.bloom!.position
    const center = v(at.x, flowerHeight, at.z).project(this.camera)
    const edge = v(at.x, flowerHeight + 0.54, at.z).project(this.camera)
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement
    return {
      x: (center.x + 1) * 0.5 * w,
      y: (1 - center.y) * 0.5 * h,
      radius: (Math.abs(center.y - edge.y) * h) / 2,
      visible: Math.abs(center.x) < 0.97 && Math.abs(center.y) < 0.95 && Math.abs(center.z) < 1,
    }
  }
  constructor(el: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas: el, antialias: false, alpha: false })
    this.dome = sky(this.scene)
    const surface = floorArt()
    fixtures(this.scene, surface)
    planting(this.scene, surface)
    this.time = terrain(this.scene, surface, this.renderer)
    this.resize()
  }
  resize() {
    const el = this.renderer.domElement
    const width = Math.max(el.clientWidth, 1),
      height = Math.max(el.clientHeight, 1)
    const ratio = Math.min(1.6, devicePixelRatio, Math.sqrt(2100000 / (width * height)))
    this.width = Math.round(width * ratio)
    this.height = Math.round(height * ratio)
    this.draft = false
    this.renderer.setSize(this.width, this.height, false)
    this.camera.aspect = width / height
    this.camera.fov = Math.max(49, Math.min(72, 108 / this.camera.aspect))
    this.camera.updateProjectionMatrix()
  }
  render(pose: Pose, now: number, draft = false) {
    if (this.draft !== draft) {
      // Only reduce moving frames when the browser can't keep up. A settled
      // view or an explicit photo always gets the full drawing buffer.
      const ratio = draft ? Math.min(1, Math.sqrt(175000 / (this.width * this.height))) : 1
      this.renderer.setSize(Math.round(this.width * ratio), Math.round(this.height * ratio), false)
      this.draft = draft
    }
    this.camera.position.set(pose.x, 1.56, pose.z)
    if (this.bloom) {
      const at = this.bloom.position
      this.bloom.rotation.y = Math.atan2(pose.x - at.x, pose.z - at.z)
    }
    this.camera.rotation.set(pose.pitch, -pose.yaw, 0, 'YXZ')
    this.dome.position.copy(this.camera.position)
    // Small details disappear before the larger canopies meet the fog.
    for (const object of this.scene.children) {
      const range = object.userData.range
      if (!range) continue
      const sphere = (object as Mesh).geometry.boundingSphere!
      const limit = draft ? Math.min(49, range * 0.7) : range
      object.visible = sphere.center.distanceTo(this.camera.position) < limit + sphere.radius
    }
    this.time.value = now * 0.001
    this.renderer.render(this.scene, this.camera)
  }
  private release(root: Scene | Group) {
    const materials = new Set<Material & { map?: Texture }>()
    root.traverse((obj) => {
      const mesh = obj as Mesh
      if (!mesh.isMesh) return
      mesh.geometry.dispose()
      for (const m of [mesh.material].flat()) materials.add(m)
    })
    for (const material of materials) {
      material.map?.dispose()
      material.dispose()
    }
  }
  dispose() {
    this.release(this.scene)
    this.renderer.dispose()
  }
}
