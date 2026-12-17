import { DoubleSide, Group, MeshBasicMaterial, type Scene } from 'three'
import { foliage } from '../scene/flora.ts'
import { Batch, Batches, color, tau, v } from '../scene/mesh.ts'
import { distance, p, random } from '../world.ts'
import {
  bank,
  exhibits,
  flowerBed,
  forest,
  goldIds,
  hill,
  land,
  onLane,
  pool,
  poolDistance,
  position,
  stream,
  width,
  type Gold,
} from './plan.ts'

const fresh = ['#457938', '#7c9649', '#467041', '#89a250', '#678442', '#83a14e']
const petals: Record<Gold, number> = {
  base: 6,
  ship: 5,
  car: 4,
  petro: 7,
  data: 7,
  munsu: 6,
  battery: 4,
  hydrogen: 5,
  wind: 7,
}

export function greenbelt(scene: Scene) {
  const rand = random(837)
  const branches = new Batches(),
    leaves = new Batches(),
    wet = new Batch()
  const solid = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true })
  const plant = new MeshBasicMaterial({
    map: foliage(true),
    alphaTest: 0.39,
    vertexColors: true,
    side: DoubleSide,
  })
  for (const { x, z, height: h } of forest) {
    const y = hill(x, z) - 0.14
    const trunk = branches.at(x, z),
      crown = leaves.at(x, z)
    const bush = color(fresh[Math.floor(rand() * fresh.length)], 0.8 + rand() * 0.41)
    const foot = v(x, y, z),
      fork = v(x + rand() * 0.3 - 0.15, y + h * 0.42, z + 0.11)
    trunk.pole(foot, fork, h * 0.035, h * 0.018, '#665646', 6)
    for (let i = 0; i < 5; i++) {
      const angle = i * 2.4 + x
      const end = fork
        .clone()
        .add(v(h * 0.21 * Math.sin(angle), h * (0.15 + i * 0.07), h * 0.222 * Math.cos(angle)))
      const elbow = fork.clone().lerp(end, 0.53)
      elbow.y += 0.16
      trunk.pole(fork, elbow, h * 0.018, h * 0.012, '#594e40', 5)
      trunk.pole(elbow, end, h * 0.012, h * 0.005, '#635649', 4)
      for (let j = 0; j < 3; j++) {
        const s = h * (0.42 + 0.12 * rand())
        const a = angle + j * 2.05
        const tint = color(bush, 0.54 + 0.156 * i + rand() * 0.24)
        crown.card(
          end.x,
          end.y - s * 0.5,
          end.z,
          s * 1.28,
          s,
          a,
          8 + ((i + j) % 4),
          tint,
          h * (rand() - 0.45) * 0.47,
          0.58,
        )
      }
    }
    for (let j = 0; j < 3; j++)
      crown.card(x, y, z, h * 0.33, h * 0.23, 2.02 * j + x, 8 + j, color(bush, 0.78))
  }
  for (let i = 0; i < 1170; i++) {
    const z = rand() * 84,
      side = rand() > 0.5 ? -1 : 1
    const a = rand() * tau,
      river = i < 750
    const x = river
      ? stream(z) + side * (bank(z) - 0.26 + rand() * 0.65)
      : pool.x + Math.cos(a) * (10.46 + rand() * 0.32)
    const k = river ? z : pool.z + Math.sin(a) * (6.41 + rand() * 0.3)
    const s = 0.21 + rand() ** 2 * 0.41
    if (i % 2 === 0)
      wet.ellipsoid(v(x, -0.29, k), s, 0.72 * s, s * 1.24, color('#8f856b', 0.53 + rand() * 0.65), 6, 3)
    if (i % 3) continue
    for (let j = 0; j < 3; j++)
      leaves.at(x, k).card(x, -0.26, k, s * 1.5, s * 1.88 + 0.22, j * 1.8 + z, j % 3, color('#e3e9b8'))
  }
  branches.show(scene, solid, 108)
  leaves.show(scene, plant, 99)
  scene.add(wet.build(solid))
  const shrubs = new Batch(),
    grass = new Batch(),
    beds = new Batch(),
    dry = new Batch()
  for (let j = 0; j < 10600; j++) {
    const x = rand() * width,
      z = rand() * 82,
      q = p(x, z)
    if (
      !land(x, z) ||
      Math.abs(x - stream(z)) < bank(z) + 0.4 ||
      poolDistance(x, z) < 1.05 ||
      onLane(q, 1.13)
    )
      continue
    if (distance(q, flowerBed) < 1.4 || Object.values(exhibits).some((a) => distance(q, a) < a.radius + 0.3))
      continue
    const y = hill(x, z) - 0.054,
      angle = rand() * tau,
      s = 0.17 + rand() ** 3 * 0.56
    const wild = x < stream(z) || x > 95 || z < 4
    if (wild || j % 3 === 0)
      grass.card(x, y, z, s * 1.73, s, angle, j % 3, color('#e2eac4', 0.72 + rand() * 0.31))
    if (wild) continue
    dry.card(x, y, z, s * 1.51, s * 1.35, angle, 2 + (j % 2), color('#ffdc9c', 0.64 + rand() * 0.55))
    const rhythm = Math.sin(x * 0.9 + z * 0.43) + Math.cos(z * 0.72 - x * 0.21)
    if (rhythm > 0.59) {
      for (let k = 0; k < 3; k++)
        beds.card(
          x + 0.25 * Math.sin(angle * k),
          y,
          z + 0.25 * Math.cos(angle * k),
          s * 1.6,
          0.23 + s * 0.84,
          angle + 2 * k,
          4 + (Math.floor((x + z * 0.1) / 7) % 4),
          color('#fffde9'),
        )
    } else if (rhythm < -0.3 && j % 2)
      for (const k of [0, 1.5])
        shrubs.card(
          x,
          y,
          z,
          1.28,
          0.51 + rand() * 0.32,
          angle + k,
          8 + (j % 4),
          color(j % 5 ? '#88a93e' : '#68924a'),
        )
  }
  const garden = new Group()
  garden.add(shrubs.build(plant), beds.build(plant))
  const early = dry.build(plant)
  scene.add(garden, early, grass.build(plant))
  const patches = new Map<Gold, Group>()
  for (const id of goldIds) {
    const bed = new Batch(),
      bushes = new Batch()
    const o = id === 'wind' ? { x: 86, z: 77, radius: 2.65 } : exhibits[id]
    const group = new Group()
    for (let j = 0; j < 440; j++) {
      const a = j * 2.4
      const radial = o.radius + 0.64 + rand() * 1.52 + 0.47 * Math.cos(a * 5)
      const x = o.x + Math.sin(a) * radial,
        z = o.z + Math.cos(a) * radial
      if (
        !land(x, z) ||
        Math.abs(x - stream(z)) < bank(z) + 0.25 ||
        poolDistance(x, z) < 1.05 ||
        onLane(p(x, z), 1.22) ||
        distance(p(x, z), position[id]) < 1.8
      )
        continue
      const s = 0.27 + rand() * 0.4
      const tile = j % 6 === 1 ? 5 : petals[id]
      for (const angle of [a, a + 1.5])
        bed.card(x, -0.03, z, s * 1.34, s + 0.13, angle, tile, color('#fffdf6', 1.07 + rand() * 0.14))
      if (j % 3 === 0) bushes.card(x, -0.11, z, 0.95, 0.53, a, 9, color('#77a049'))
    }
    group.add(bed.build(plant), bushes.build(plant))
    patches.set(id, group)
    scene.add(group)
  }
  return { patches, garden, early }
}
