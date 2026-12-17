import { isSilver, motifs, type Destination, type SilverId } from '../silver.ts'
import { silverMedal } from '../engravings.ts'
import {
  CanvasTexture,
  CircleGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  SRGBColorSpace,
  type Scene,
} from 'three'
import { prepareStone } from './stone.ts'
import { medal } from '../medal.ts'
import { places, type Place } from '../places.ts'
import { distance, type Point, type Pose } from '../world.ts'
import { Batch, color, tau, v } from './mesh.ts'

function token(place: Destination) {
  const silver = isSilver(place)
  return { place, ...tokenBody(place.approach, silver ? silverMedal(place.id) : medal(place.id), silver) }
}

export function tokenBody(at: Point, artwork: HTMLCanvasElement, silver = false) {
  const group = new Group(),
    item = new Group()
  group.position.set(at.x, 0, at.z)
  group.add(item)
  const map = new CanvasTexture(artwork)
  map.colorSpace = SRGBColorSpace
  const face = new Mesh(new CircleGeometry(0.51, 56), new MeshBasicMaterial({ map, side: DoubleSide }))
  face.position.z = 0.06
  const edge = new Batch()
  for (let i = 0; i < 84; i++) {
    const a = (i / 84) * tau,
      b = ((i + 1) / 84) * tau
    const point = (t: number, z: number) => v(0.51 * Math.cos(t), 0.51 * Math.sin(t), z)
    const shine = 1 + 0.28 * Math.sin(a)
    edge.quad(
      point(a, -0.058),
      point(b, -0.058),
      point(b, 0.059),
      point(a, 0.059),
      color(silver ? (i % 2 ? '#475c84' : '#839bb5') : i % 2 ? '#965109' : '#d08213', shine),
      color(silver ? (i % 2 ? '#9fb5cc' : '#f4fcff') : i % 2 ? '#e69819' : '#ffce50', shine),
    )
  }
  item.add(face, edge.build(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })))
  const rays = new Batch()
  for (let i = 0; i < 13; i++) {
    const t = i * 2.4,
      x = Math.cos(t) * (0.6 + (i % 3) * 0.09),
      y = Math.sin(t) * (0.64 + (i % 2) * 0.1),
      s = 0.038 + (i % 3) * 0.015
    const hue = color(silver ? (i % 3 ? '#f6fdff' : '#65d5ff') : i % 3 ? '#fff6c2' : '#ffca43')
    for (const k of [1, -1])
      rays.quad(
        v(x - k * s, y, 0.01),
        v(x, y + s * 0.2, 0.01),
        v(x, y + s * 1.55, 0.01),
        v(x + k * s * 0.16, y, 0.01),
        hue,
      )
    rays.quad(
      v(x, y - s * 1.51, 0.01),
      v(x - s * 0.2, y, 0.01),
      v(x, y + 0.012, 0.01),
      v(x + s * 0.2, y, 0.01),
      hue,
    )
  }
  const stars = rays.build(
    new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, depthWrite: false }),
  )
  item.add(stars)
  const halo = new Mesh(
    new RingGeometry(0.615, 0.658, 54),
    new MeshBasicMaterial({
      color: silver ? '#96e2ff' : '#ffd36a',
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
  )
  halo.position.y = 0.034
  halo.rotation.x = -Math.PI / 2
  group.add(halo)
  return { group, item, halo, stars }
}

export class Coins {
  readonly root = new Group()
  private tokens = [...places, ...motifs].map(token)
  private silver?: readonly SilverId[]
  private collected?: readonly Place['id'][]
  constructor(scene: Scene) {
    this.root.add(...this.tokens.map((t) => t.group))
    this.root.visible = false
    scene.add(this.root)
  }
  show(collected?: readonly Place['id'][], silver?: readonly SilverId[]) {
    this.silver = silver
    this.collected = collected
    if (silver && silver.length >= motifs.length - 1) void prepareStone()
  }
  update(pose: Pose, t: number) {
    this.root.visible = Boolean(this.collected || this.silver)
    if (!this.root.visible) return false
    let visible = false
    for (const [i, { place, group, item, halo, stars }] of this.tokens.entries()) {
      const d = distance(pose, place.approach)
      const remaining = isSilver(place)
        ? this.silver && !this.silver.includes(place.id)
        : this.collected && !this.collected.includes(place.id)
      group.visible = d < 59 && Boolean(remaining)
      if (!group.visible) continue
      const a = t * 2 + i
      item.position.y = 1.12 + Math.sin(a) * 0.115
      item.rotation.y =
        Math.atan2(pose.x - group.position.x, pose.z - group.position.z) + 0.67 * Math.sin(a * 0.84)
      item.rotation.z = 0.05 * Math.sin(a)
      stars.rotation.z = 0.1 * t
      stars.scale.setScalar(1 + 0.09 * Math.sin(2 * a))
      halo.scale.setScalar(1.11 + 0.17 * Math.cos(a))
      if (d < 26) visible = true
    }
    return visible
  }
}
