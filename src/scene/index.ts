import { walkFov } from './framing.ts'
import { sightline } from './sightline.ts'
import { Fireflies } from './fireflies.ts'
import { sheet } from '../canvas.ts'
import { Portal } from './portal.ts'
import { Chime } from './chime.ts'
import type { Animal, Notes, RecordAt } from '../field.ts'
import type { Film } from '../films.ts'
import {
  InstancedMesh,
  PerspectiveCamera,
  Raycaster,
  Vector2,
  Fog,
  type ShaderMaterial,
  Scene,
  WebGLRenderer,
  type Group,
  type Mesh,
  type Material,
  type Texture,
} from 'three'
import { RiverFilm } from './movie.ts'
import { Backdrop } from './backdrop.ts'
import { Coins } from './coins.ts'
import { Wildlife } from './wildlife.ts'
import { InkWash } from './ink.ts'
import { Daylight } from './daylight.ts'
import { Reflection } from './river.ts'
import { horizon, skyline } from './horizon.ts'
import type { Look } from '../looks.ts'
import { placeSigns } from './signs.ts'
import { lookout, terrace } from './lookout.ts'
import { manhoejeong } from './pavilion.ts'
import { addTaehwaru } from './taehwaru.ts'
import { archBridge, milkyBridge } from './bridges.ts'
import { eyeHeight, floorHeight, type Point, type Pose } from '../world.ts'
import { createBloom, flowerHeight } from './bloom.ts'
import { v } from './mesh.ts'
import { fixtures } from './fixtures.ts'
import { planting } from './planting.ts'
import { floorArt, paintSky, sky, terrain } from './terrain.ts'
import { stillSize } from './framing.ts'
import { Arrows } from './arrows.ts'

export class Garden {
  readonly camera = new PerspectiveCamera(64, 1, 0.045, 110)
  readonly scene = new Scene()
  readonly renderer: WebGLRenderer
  private dome: ReturnType<typeof sky>
  private water: ShaderMaterial
  private light: Daylight
  private ink?: InkWash
  private art?: Mesh
  private reflection: Reflection
  private buildings: Group
  private railShadows: ReturnType<typeof fixtures>
  private plants: ReturnType<typeof planting>
  private skies: Partial<Record<Look, Texture>> = {}
  private look: Look = 'plain'
  readonly coins: Coins
  private arrows = new Arrows()
  guide(path: Point[] | undefined, pose: Pose, flower = false) {
    this.arrows.lay(path, pose, floorHeight, flower)
  }
  private wildlife: Wildlife
  readonly chime: Chime
  readonly lights: Fireflies
  private moving = new Scene()
  readonly portal = new Portal(this.moving)
  private backdrop?: Backdrop
  private movingActors = false
  private film?: RiverFilm

  get animated() {
    return this.movingActors || this.lights.needsFrame
  }

  setLook(look: Look) {
    if (this.look === look) return
    this.look = look
    if (look !== 'ink' && this.ink) {
      this.ink.dispose()
      this.ink = undefined
    }
    const fine = look !== 'plain'
    this.dome.material.map = this.skies[look] ??= look === 'plain' ? paintSky() : horizon(look === 'ink')
    this.scene.fog =
      look === 'plain'
        ? new Fog('#c3e7e0', 8, 71)
        : look === 'ink'
          ? new Fog('#d2d8cd', 7, 74)
          : new Fog('#b4c8cf', 9, 86)
    this.buildings.visible = fine
    this.railShadows.visible = !fine
    this.plants.setLook(fine)
    this.light.set(fine)
    this.water.uniforms.natural.value = fine ? 1 : 0
    this.reflection.reset()
  }

  private signs: ReturnType<typeof placeSigns>
  private bloom?: Group
  terracePose(): Pose {
    return { x: terrace.x, z: terrace.z, pitch: -0.29, yaw: -0.04 }
  }
  signAt(x: number, y: number) {
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement
    const ray = new Raycaster()
    ray.setFromCamera(new Vector2((2 * x) / w - 1, 1 - (2 * y) / h), this.camera)
    ray.far = 5.6
    return this.signs.find(({ faces }) => ray.intersectObjects(faces, false).length)?.place
  }
  private width = 1
  private height = 1
  private draft = false

  setZoom(zoom: number) {
    if (this.camera.zoom === zoom) return
    this.camera.zoom = zoom
    this.camera.updateProjectionMatrix()
    this.reflection.reset()
  }
  plant(site: Point | undefined, art: HTMLCanvasElement) {
    this.portal.set(false)
    if (this.bloom) {
      this.bloom.removeFromParent()
      this.release(this.bloom)
      this.bloom = undefined
      this.art = undefined
    }
    this.light.refresh()
    this.reflection.reset()
    if (!site) return
    const created = createBloom(site, art)
    this.bloom = created.group
    // Slow devices composite moving actors over a cached colour + depth
    // image. Preserve the cut-out petal depth so the portal stays behind it.
    created.top.material.depthWrite = true
    this.art = created.top
    this.light.include(this.bloom, created.top)
    this.scene.add(this.bloom)
  }
  observe(notes: Notes | undefined, tracking?: Animal) {
    let visible: ReturnType<typeof sightline> | undefined
    return this.wildlife.frame(
      this.camera,
      notes,
      (point) => {
        visible ??= sightline(this.scene, this.moving, this.dome, this.camera)
        return visible(point)
      },
      tracking,
    )
  }
  // Recreate the horizontal field print with the original lens and aspect.
  // Keep the active walk and its drawing buffer intact when reopening it.
  panorama(record: RecordAt, back: Pose) {
    const { aspect, fov, zoom } = this.camera
    const look = this.look,
      age = this.chime.age
    const c = sheet(924, 396)
    const canvas = this.renderer.domElement
    const ratio = record.aspect / (c.canvas.width / c.canvas.height)
    const w = canvas.width / Math.max(1, ratio),
      h = canvas.height * Math.min(1, ratio)
    const sx = (canvas.width - w) / 2 / canvas.width,
      sy = (canvas.height - h) / 2 / canvas.height
    try {
      this.setLook(record.look)
      this.camera.aspect = record.aspect
      this.camera.fov = walkFov(record.aspect)
      this.camera.zoom = record.zoom
      this.camera.updateProjectionMatrix()
      this.chime.age = 1.06
      this.render(record.pose, record.frame, false, false, false, true)
      c.drawImage(
        canvas,
        sx * canvas.width,
        sy * canvas.height,
        (1 - 2 * sx) * canvas.width,
        (1 - 2 * sy) * canvas.height,
        0,
        0,
        c.canvas.width,
        c.canvas.height,
      )
      return c.canvas
    } finally {
      this.chime.age = age
      this.setLook(look)
      Object.assign(this.camera, { aspect, fov, zoom })
      this.camera.updateProjectionMatrix()
      this.render(back, performance.now())
    }
  }
  glint(pose: Pose) {
    const reach = 1.875 / Math.tan(-pose.pitch)
    const point = v(pose.x + Math.sin(pose.yaw) * reach, -0.21, pose.z - Math.cos(pose.yaw) * reach).project(
      this.camera,
    )
    return {
      x: (point.x + 1) * 0.5,
      y: (1 - point.y) * 0.5,
      visible: Math.abs(point.z) < 1 && Math.abs(point.x) < 1.3 && Math.abs(point.y) < 1.3,
    }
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
    this.railShadows = fixtures(this.scene, surface)
    archBridge(this.scene, surface)
    milkyBridge(this.scene, surface)
    manhoejeong(this.scene, surface)
    lookout(this.scene, surface)
    this.signs = placeSigns(this.scene, surface)
    this.plants = planting(this.scene, surface)
    addTaehwaru(this.scene, this.plants.bluff)
    this.water = terrain(this.scene, surface, this.renderer)
    this.buildings = skyline(this.scene)
    this.light = new Daylight(this.scene, this.dome)
    this.reflection = new Reflection(this.water)
    this.scene.add(this.moving)
    this.coins = new Coins(this.moving)
    this.moving.add(this.arrows.root)
    this.wildlife = new Wildlife(this.moving)
    this.chime = new Chime(this.moving)
    this.lights = new Fireflies(this.moving)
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
    this.camera.fov = walkFov(this.camera.aspect)
    this.camera.updateProjectionMatrix()
    this.reflection.reset()
    this.light.refresh()
  }
  // A still is drawn at the postcard's own width instead of enlarging the
  // screen buffer. `take` must copy the canvas before it first awaits.
  capture<T>(pose: Pose, now: number, take: (frame: HTMLCanvasElement) => T): T {
    const el = this.renderer.domElement
    const [width, height] = stillSize(el.clientWidth, el.clientHeight, this.renderer.capabilities.maxTextureSize)
    const draw = () => this.render(pose, now, false, false, false, true)
    this.draft = false
    try {
      if (width > this.width) this.renderer.setSize(width, height, false)
      draw()
      return take(el)
    } finally {
      // Resizing clears the canvas, so put the screen-sized view straight back.
      this.renderer.setSize(this.width, this.height, false)
      draw()
    }
  }
  renderFilm(kind: Film, time: number, compact = false) {
    if (this.film?.kind !== kind) {
      this.finishFilm()
      this.film = new RiverFilm(kind)
    }
    const ratio = compact ? Math.min(1, Math.sqrt(342000 / (this.width * this.height))) : 1
    const width = Math.round(this.width * ratio),
      height = Math.round(this.height * ratio)
    if (this.renderer.domElement.width !== width || this.renderer.domElement.height !== height)
      this.renderer.setSize(width, height, false)
    this.film.render(this.renderer, this.camera.aspect, time)
  }
  finishFilm() {
    if (!this.film) return
    this.film.dispose()
    this.film = undefined
    this.draft = false
    this.renderer.setSize(this.width, this.height, false)
    if (this.backdrop) this.backdrop.valid = false
  }
  render(pose: Pose, now: number, draft = false, elevated = false, idle = false, photo = false) {
    if (this.backdrop && !idle) this.backdrop.valid = false
    if (this.draft !== draft) {
      // Only reduce moving frames when the browser can't keep up. A settled
      // view or an explicit photo always gets the full drawing buffer.
      const ratio = draft ? Math.min(1, Math.sqrt(175000 / (this.width * this.height))) : 1
      this.renderer.setSize(Math.round(this.width * ratio), Math.round(this.height * ratio), false)
      this.draft = draft
    }
    this.camera.position.set(pose.x, elevated ? terrace.y : eyeHeight + floorHeight(pose), pose.z)
    if (this.bloom) {
      const at = this.bloom.position
      this.bloom.rotation.y = Math.atan2(pose.x - at.x, pose.z - at.z)
    }
    this.camera.rotation.set(pose.pitch, -pose.yaw, 0, 'YXZ')
    // A garden that opens in the bright look never goes through setLook.
    if (this.look === 'plain' && !this.dome.material.map)
      this.dome.material.map = this.skies.plain = paintSky()
    this.dome.position.copy(this.camera.position)
    // Small details disappear before the larger canopies meet the fog.
    for (const object of this.scene.children) {
      const range = object.userData.range
      if (!range) continue
      const sphere = object.userData.sphere ?? (object as Mesh).geometry.boundingSphere!
      const limit = draft ? (object.userData.movingRange ?? Math.min(49, range * 0.7)) : range
      object.visible = sphere.center.distanceTo(this.camera.position) < limit + sphere.radius
    }
    this.plants.meadow.update(pose, this.camera, !draft && !elevated)
    this.light.moving(draft)
    this.water.uniforms.time.value = now * 0.001
    this.coins.root.visible = false
    this.moving.visible = false
    if (this.look !== 'plain') {
      this.water.visible = false
      this.dome.visible = false
      this.light.bake(this.renderer, this.scene, pose, draft)
      this.dome.visible = true
      this.reflection.draw(this.renderer, this.scene, this.dome, this.camera, pose, draft)
      this.water.visible = true
    }
    this.moving.visible = true
    const seconds = now * 0.001
    const coins = this.coins.update(pose, seconds)
    const wildlife = this.wildlife.update(pose, seconds)
    const chime = this.chime.update(pose, seconds)
    const portal = this.portal.update(
      this.bloom,
      seconds,
      elevated || photo,
      this.bloom ? this.bloom.position.distanceTo(this.camera.position) : Infinity,
    )
    this.movingActors = coins || wildlife || chime || portal
    this.lights.update(this.renderer.domElement.height)
    const draw = () => {
      if (idle) {
        this.backdrop ??= new Backdrop()
        this.backdrop.draw(this.renderer, this.scene, this.camera, this.moving)
      } else this.renderer.render(this.scene, this.camera)
    }
    if (this.look === 'ink') {
      this.ink ??= new InkWash()
      this.ink.render(this.renderer, draw, this.camera, this.art, this.renderer.domElement.width / this.width)
    } else draw()
  }
  private release(root: Scene | Group) {
    const materials = new Set<Material & { map?: Texture }>()
    root.traverse((obj) => {
      const mesh = obj as Mesh
      if (!mesh.isMesh) return
      if (mesh instanceof InstancedMesh) mesh.dispose()
      mesh.geometry.dispose()
      for (const m of [mesh.material].flat()) materials.add(m)
    })
    for (const material of materials) {
      material.map?.dispose()
      material.dispose()
    }
  }
  dispose() {
    this.film?.dispose()
    this.backdrop?.dispose()
    this.ink?.dispose()
    this.lights.dispose()
    this.light.dispose()
    this.reflection.dispose()
    for (const sky of Object.values(this.skies)) if (sky !== this.dome.material.map) sky.dispose()
    this.release(this.scene)
    this.renderer.dispose()
  }
}
