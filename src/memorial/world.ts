import { aboveArticle, fitShot, walkFov } from '../scene/framing.ts'
import {
  BackSide,
  DoubleSide,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  type BufferGeometry,
  type Material,
  type Object3D,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { clamp, distance, eyeHeight, type Point } from '../world.ts'
import { Backdrop } from '../scene/backdrop.ts'
import { createBloom } from '../scene/bloom.ts'
import { Daylight } from '../scene/daylight.ts'
import { horizon } from '../scene/horizon.ts'
import { paintSky } from '../scene/terrain.ts'
import { InkWash } from '../scene/ink.ts'
import { Batch, color, v } from '../scene/mesh.ts'
import { Reflection } from '../scene/river.ts'
import { Structure } from '../scene/structure.ts'
import { waterway } from '../scene/terrain.ts'
import type { Look } from '../looks.ts'
import { Venue } from './venue.ts'
import { MaskStudy } from './study.ts'
import { IslandPerformance, danceSeconds } from './dance.ts'
import { meadowFloor } from './ground.ts'
import { greenbelt } from './planting.ts'
import { site } from './site.ts'
import { Trail } from './medals.ts'
import {
  arrivalHeight,
  exhibits,
  flowerBed,
  goal,
  goldIds,
  has,
  position,
  restored,
  type Gold,
  type MemorialRecord,
  type Route,
} from './plan.ts'
import { amphitheatre, refinery } from './industry.ts'
import { sedan } from './motor.ts'
import { PonyVisit } from './pony/visit.ts'
import { YardVisit } from './yard/visit.ts'
import { shipyard } from './yard/drydock.ts'
import { bigCrown } from './stadium.ts'
import { cells, dataHall, floating, hydrogen } from './future.ts'

const builds = {
  base: amphitheatre,
  ship: shipyard,
  car: sedan,
  petro: refinery,
  data: dataHall,
  munsu: bigCrown,
  battery: cells,
  hydrogen,
  wind: floating,
}
const dimensions: Record<Gold, [number, number, number, number]> = {
  // camera radius, camera height, aim height, angle offset
  base: [14, 7.1, 1, 0.16],
  ship: [11.6, 5.33, 2.207, -0.779],
  car: [9.28, 2.774, 1.285, 0.935],
  petro: [14.2, 6.41, 4.28, 0.29],
  data: [12, 6.27, 2.35, -0.44],
  munsu: [12.6, 10.6, 0.72, Math.PI - 0.71],
  battery: [11.4, 5.8, 3.24, 0.32],
  hydrogen: [11.4, 4.56, 2.74, 0.586],
  wind: [26, 10.2, 11.56, 0.24],
}
const smooth = (x: number) => {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}
export type Feature = Gold | 'finish' | 'dance'
export interface Shot {
  id: Feature
  t: number
  reading?: boolean
}
function sparkle() {
  const b = new Batch()
  for (let i = 0; i < 156; i++) {
    const x = Math.sin(2.4 * i) * (1 + (i % 9) * 0.04),
      z = Math.cos(2.4 * i) * (1 + (i % 9) * 0.04)
    const y = (i % 16) * 0.07,
      s = 0.009 + 0.006 * (i % 4)
    const tone = color(i % 3 ? '#fffad9' : '#ffd15a')
    for (const side of [-1, 1])
      b.quad(v(x - s, y, z), v(x, y + side * s * 2, z), v(x + s, y, z), v(x, y + side * s * 0.21, z), tone)
  }
  const m = b.build(
    new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, depthWrite: false }),
  )
  m.visible = false
  return m
}

function release(scene: Scene) {
  const geometries = new Set<BufferGeometry>()
  const materials = new Set<Material & { map?: Texture }>()
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return
    geometries.add(object.geometry)
    for (const material of [object.material].flat()) materials.add(material)
  })
  for (const geometry of geometries) geometry.dispose()
  for (const material of materials) {
    material.map?.dispose()
    material.dispose()
  }
  scene.clear()
}

export class MemorialWorld {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private performance?: IslandPerformance
  private docking?: YardVisit
  get yard() {
    return (this.docking ??= new YardVisit(this.renderer, this.buildings.get('ship')!))
  }
  private showroom?: PonyVisit
  get pony() {
    return (this.showroom ??= new PonyVisit(this.renderer, this.buildings.get('car')!))
  }
  private exhibition?: Venue
  get venue() {
    return (this.exhibition ??= new Venue(this.renderer, this.buildings.get('munsu')!))
  }
  private portrait?: MaskStudy
  get study() {
    return (this.portrait ??= new MaskStudy(this.renderer))
  }
  private camera = new PerspectiveCamera(54, 1, 0.048, 245)
  private dome = new Mesh(
    new SphereGeometry(228, 64, 36),
    new MeshBasicMaterial({ map: horizon(false), side: BackSide, fog: false, depthWrite: false }),
  )
  private water = waterway(this.scene)
  private reflection = new Reflection(this.water)
  private floor = meadowFloor(this.scene)
  private grounds = site(this.scene)
  private planting = greenbelt(this.scene)
  private buildings = new Map<Gold, Group>()
  private details = new Map<Gold, Object3D[]>()
  private rotor!: Group
  private light: Daylight
  private ink?: InkWash
  private flower: ReturnType<typeof createBloom>
  private tracks = new Trail()
  private moving = new Scene()
  private backdrop?: Backdrop
  private glints = sparkle()
  private frames = ''
  private look?: Look

  constructor(renderer: WebGLRenderer, art: HTMLCanvasElement) {
    this.renderer = renderer
    this.dome.renderOrder = -1
    this.scene.add(this.dome)
    for (const id of goldIds) {
      const body = new Structure(),
        origin = exhibits[id]
      if (id === 'wind') this.rotor = floating(body)
      else builds[id](body)
      const at = position[id]
      body.show(this.scene, origin, -Math.atan2(at.x - origin.x, at.z - origin.z), 0)
      this.buildings.set(id, body.root)
      const parts: Object3D[] = []
      body.root.traverse((child) => {
        if (child.userData.nearOnly) parts.push(child)
      })
      if (parts.length) this.details.set(id, parts)
    }
    this.flower = createBloom(flowerBed, art)
    this.scene.add(this.flower.group)
    this.light = new Daylight(this.scene, this.dome)
    this.moving.add(this.tracks.root)
    this.scene.add(this.moving, this.glints)
    this.setLook('film')
  }
  setLook(look: Look) {
    if (look === this.look) return
    // The bright look has its own sky; film and ink share the painted horizon.
    const bright = look === 'plain'
    if (bright !== (this.look === 'plain') || (look === 'ink') !== (this.look === 'ink')) {
      this.dome.material.map!.dispose()
      this.dome.material.map = bright ? paintSky() : horizon(look === 'ink')
    }
    if ((this.look === 'ink') !== (look === 'ink')) {
      this.ink?.dispose()
      this.ink = look === 'ink' ? new InkWash() : undefined
    }
    this.look = look
    this.light.set(look !== 'plain')
    this.water.uniforms.natural.value = look === 'plain' ? 0 : 1
    // The draw call sets near and far for each shot.
    this.scene.fog = new Fog(look === 'ink' ? '#d0d9cf' : look === 'film' ? '#bfd0d3' : '#bfe0ee')
    this.reflection.reset()
  }
  private garden(record: MemorialRecord, seconds: number, shot?: Shot) {
    const focus = shot?.id,
      t = shot?.t ?? 1
    const state = record.earned.join('/') + (focus ?? '')
    if (state !== this.frames) {
      this.light.refresh()
      this.reflection.reset()
      this.frames = state
    }
    const base = focus === 'base' ? smooth((t - 0.06) / 0.78) : Number(has(record, 'base'))
    this.floor.value = base
    this.grounds.visible = base < 0.55
    this.planting.early.visible = base < 0.55
    this.planting.garden.visible = base > 0.05
    this.planting.garden.scale.y = base
    // Railings and rigging are subpixel in the aerial and distant views.
    this.glints.visible = false
    for (const id of goldIds) {
      const model = this.buildings.get(id)!,
        beds = this.planting.patches.get(id)!
      const grown =
        focus === id ? smooth((t - 0.035) / (id === 'ship' ? 0.51 : 0.75)) : Number(has(record, id))
      beds.visible = model.visible = grown > 0.001
      if (!model.visible) continue
      const parts = this.details.get(id)
      if (parts) {
        const near =
          focus === id || (!focus && distance(record.pose, exhibits[id]) < (id === 'wind' ? 38 : 25))
        for (const p of parts) p.visible = near
      }
      model.position.y = -(1 - grown) * (id === 'wind' ? 25 : dimensions[id][2] * 2.1 + 2)
      beds.scale.y = grown
      if (focus === id && t < 1) {
        const center = exhibits[id]
        const radius = id === 'wind' ? 4 : center.radius
        this.glints.position.set(center.x, 0.11 + grown * 0.75, center.z)
        this.glints.scale.set(radius, 1 + grown * 3, radius)
        this.glints.rotation.y = seconds * 0.8
        this.glints.material.opacity = Math.sin(t * Math.PI)
        this.glints.visible = true
      }
    }
    this.rotor.rotation.z = seconds * 0.46
    const blooming = focus === 'finish' ? smooth((t - 0.4) / 0.49) : Number(restored(record) && !focus)
    this.flower.group.visible = blooming > 0.03
    this.flower.group.scale.setScalar(blooming)
  }
  private compose(shot: Shot, aspect: number) {
    const camera = this.camera,
      { t, id } = shot
    // Wide views keep the stream, rail line and offshore stage on the same
    // sides as the site plan. Daytime vignettes are oriented from each coin.
    if (id === 'dance') return
    if (id === 'base' || id === 'finish') {
      if (id === 'base' || t < 0.55) {
        const u = id === 'base' ? t : t / 0.55
        camera.position.set(61 + 21 * u, 48 + u * 6, 114 - 7 * u)
        const focus = v(54, 0, 45)
        fitShot(camera, focus, 47, aspect < 1 ? 1.29 : 1.68)
        camera.lookAt(focus)
      } else {
        const u = (t - 0.55) / 0.45
        camera.position.set(flowerBed.x + 1.41 - u, 2.18 - 0.61 * u, flowerBed.z + 3.92 - 1.08 * u)
        const focus = v(flowerBed.x, 1.17, flowerBed.z)
        // Leave the full corolla above the story on phones and square screens.
        fitShot(camera, focus, aspect <= 1 ? 56 : 39, 0.5)
        camera.lookAt(focus)
      }
      return
    }
    const [r, h, y, offset] = dimensions[id]
    const at = exhibits[id]
    const sweep = id === 'ship' ? 1 - smooth(t) : 1 - t
    const a = this.buildings.get(id)!.rotation.y + offset + (id === 'ship' ? 0.71 : 0.46) * sweep
    const radius = (1 + 0.15 * sweep) * r
    camera.position.set(at.x + Math.sin(a) * radius, h + sweep * 1.2, at.z + Math.cos(a) * radius)
    const focus = v(at.x, y, at.z)
    const span = id === 'munsu' ? 1.29 : 1.1
    // On square and tablet screens a centred article would hide the entire
    // model. Reserve its footprint when setting the field of view as well.
    const tall = id === 'wind' || id === 'battery' || id === 'petro'
    const fit = aspect <= 1 ? aspect * (tall ? 1.963 : 1.612) : id === 'munsu' ? 1.826 : 1.734
    fitShot(camera, focus, id === 'wind' ? 59 : 47, shot.reading ? Math.max(span, fit) : span)
    camera.lookAt(focus)
  }
  render(
    record: MemorialRecord,
    seconds: number,
    zoom: number,
    path: Route,
    shot?: Shot,
    compact = false,
    idle = false,
  ) {
    if (this.backdrop && !idle) this.backdrop.valid = false
    const camera = this.camera,
      renderer = this.renderer,
      el = renderer.domElement
    const w = el.clientWidth || 1,
      h = el.clientHeight || 1
    const ratio = Math.min(1.6, devicePixelRatio, Math.sqrt((compact ? 254000 : 2073600) / (w * h)))
    const rw = Math.round(w * ratio),
      rh = Math.round(h * ratio)
    if (el.width !== rw || el.height !== rh) {
      renderer.setSize(rw, rh, false)
      this.reflection.reset()
    }
    camera.aspect = w / h
    if (shot?.id === 'dance') {
      this.performance ??= new IslandPerformance(this.study.head)
      this.performance.render(renderer, camera.aspect, shot.t * danceSeconds, shot.reading)
      return
    }
    camera.zoom = shot ? 1 : zoom
    this.garden(record, seconds, shot)
    if (shot) this.compose(shot, camera.aspect)
    else {
      const { pose } = record
      camera.fov = walkFov(camera.aspect)
      camera.position.set(pose.x, eyeHeight + arrivalHeight(pose), pose.z)
      camera.rotation.set(pose.pitch, -pose.yaw, 0, 'YXZ')
      this.tracks.update(record, goal(record), path, seconds)
    }
    const aerial = shot?.id === 'base' || (shot?.id === 'finish' && shot.t < 0.55)
    const fog = this.scene.fog as Fog
    fog.near = aerial ? 62 : 13
    // The bright look has no daylight shading, so the windows of the city
    // about 100 units off only survive in thinner fog.
    fog.far = aerial ? 195 : this.look === 'plain' ? 175 : 130
    camera.updateProjectionMatrix()
    if (shot?.reading && camera.aspect <= 1) aboveArticle(camera)
    else if (shot?.reading && shot.id !== 'base' && shot.id !== 'finish') {
      camera.projectionMatrix.elements[8] = clamp(0.684 - 0.201 * camera.aspect, 0.294, 0.422)
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    } else if (shot?.reading && camera.aspect >= 1.34) {
      camera.projectionMatrix.elements[8] = 0.27
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    }
    const pos = camera.position
    this.flower.group.rotation.y = Math.atan2(pos.x - flowerBed.x, pos.z - flowerBed.z)
    this.dome.position.copy(pos)
    this.water.uniforms.time.value = seconds
    this.tracks.root.visible = false
    const spark = this.glints.visible
    this.glints.visible = false
    if (this.look !== 'plain') {
      this.water.visible = false
      this.dome.visible = false
      // Cache shadows and reflections when still. Moving shots need a
      // single render even on devices that have to lower their resolution.
      if (shot?.reading) this.light.refresh()
      this.light.bake(renderer, this.scene, shot ? this.focalPoint(shot) : pos, compact && !shot?.reading)
      this.dome.visible = true
      const angle = camera.rotation.clone().reorder('YXZ')
      this.reflection.draw(
        renderer,
        this.scene,
        this.dome,
        camera,
        { x: pos.x, z: pos.z, yaw: -angle.y, pitch: angle.x },
        compact,
      )
      this.water.visible = true
    }
    this.tracks.root.visible = !shot
    this.glints.visible = spark
    const draw = () => {
      if (idle) {
        this.backdrop ??= new Backdrop()
        this.backdrop.draw(renderer, this.scene, camera, this.moving)
      } else renderer.render(this.scene, camera)
    }
    if (this.ink)
      this.ink.render(renderer, draw, camera, this.flower.group.visible ? this.flower.top : undefined)
    else draw()
  }
  private focalPoint(shot: Shot): Point {
    return shot.id === 'finish' || shot.id === 'dance' ? flowerBed : exhibits[shot.id]
  }
  dispose() {
    this.ink?.dispose()
    this.backdrop?.dispose()
    this.reflection.dispose()
    this.light.dispose()
    this.docking?.dispose()
    this.showroom?.dispose()
    this.exhibition?.dispose()
    this.portrait?.unmount()
    if (this.performance) release(this.performance.scene)
    else if (this.portrait) release(this.portrait.scene)
    release(this.scene)
  }
}
