import { DoubleSide, MeshBasicMaterial, type Scene } from 'three'
import { dot, type Pen } from '../canvas.ts'
import {
  land,
  bridges,
  distance,
  groves,
  inGarden,
  inside,
  onPath,
  p,
  paths,
  random,
  sites,
} from '../world.ts'
import { clearForPlace } from '../places.ts'
import { trees } from '../walk.ts'
import { Batches, color, tau, v } from './mesh.ts'
import { foliage } from './flora.ts'
import { shadow } from './terrain.ts'

export function planting(scene: Scene, floor: Pen) {
  const rand = random(8146)
  const solid = new Batches(),
    leaves = new Batches()
  const rings = new Batches(9),
    detail = new Batches(12),
    grass = new Batches()
  const crowns = new Batches()
  const skyLine = random(931)
  // A continuous canopy on the opposite bank, with broken edges at the water.
  for (let i = 0; i < 2300; i++) {
    const x = skyLine() * 388,
      z = skyLine() * 192 - 14
    if (
      inGarden(p(x, z)) ||
      !clearForPlace(p(x, z), 2.6) ||
      onPath(p(x, z), paths, 2.4) ||
      !land.slice(0, 2).some((g) => inside(p(x, z), g)) ||
      onPath(p(x, z), bridges, 1)
    )
      continue
    const thick = skyLine() * Math.abs(Math.cos(0.26 * x - 0.19 * z))
    const h = 2.8 + thick * 4.4 + skyLine() * 2.1
    const shade = color(
      ['#4e9358', '#438158', '#6da146', '#64a853', '#80ae48'][i % 5],
      0.63 + skyLine() * 0.41,
    )
    const sprig = leaves.at(x, z)
    for (let j = 0; j < 3; j++) {
      const theta = (j * tau) / 3 + skyLine() * 0.4
      sprig.card(
        x + Math.sin(theta) * 0.87,
        -0.65,
        z + Math.cos(theta) * 0.87,
        h * (1 + skyLine() * 0.51),
        h * (0.94 + skyLine() * 0.41),
        -theta,
        8 + j,
        shade,
        1.32,
        0.27,
      )
    }
  }

  for (const { x, z, size, kind } of trees) {
    const mesh = solid.at(x, z),
      sprays = leaves.at(x, z)
    const cypress = kind === 'spire'
    const bark = '#895837'
    const green = color(
      kind === 'blossom' ? '#ff94a0' : ['#62ab48', '#9cc441', '#79ba49', '#69ac57'][Math.floor(rand() * 4)],
    )
    const rad = cypress ? 0.22 * size : size * 0.54
    const trunk = v(x, 0.48 * size, z)
    mesh.pole(v(x, 0, z), trunk, 0.23, 0.12, bark)
    for (let j = 0; j < 5; j++) {
      const angle = (tau * j) / 5
      const top = v(
        x + Math.cos(angle) * rad * 0.56,
        (0.67 + rand() * 0.2) * size,
        z + Math.sin(angle) * rad * 0.56,
      )
      mesh.pole(trunk, top, 0.09, 0.045, bark, 5)
      const r = rad * (0.48 + rand() * 0.29)
      crowns
        .at(x, z)
        .ellipsoid(
          top,
          r * 0.71,
          cypress ? size * 0.38 : r * 0.61,
          r * 0.71,
          color(green, 0.7 + rand() * 0.22),
        )
      for (let k = 0; k < 14; k++) {
        const a = rand() * tau,
          u = Math.sin(a) * r * 0.72,
          w = Math.cos(a) * r * 0.72,
          h = rand() * 1.5 - 0.7
        const spray = k % 2 ? sprays : detail.at(x, z)
        spray.card(
          top.x + u,
          top.y + r * (h - 0.61),
          top.z + w,
          r * 1.77,
          r * 1.56,
          -a,
          8 + (k % 4),
          color(green, 0.95 + h * 0.73),
          rand() * 0.63,
        )
      }
    }
    shadow(floor, x, z, 1.5, 0.47)
    shadow(floor, x + 1, z - 1, rad * 1.7, 0.29)
    for (let j = 0; j < 61; j++) {
      const a = rand() * tau,
        r = rand() * rad
      dot(floor, x + 1.35 + Math.cos(a) * r, z - 1.1 + Math.sin(a) * r, 0.16 + rand() * 0.62, '#15495029')
    }
  }

  // Full-height jointed culms, staggered crowns and smaller branch sprays.
  let stems = 0
  for (let i = 0; i < 35600; i++) {
    const x = 72 + rand() * 274,
      z = 46 + rand() * 88,
      at = p(x, z)
    if (
      !groves.some((ring) => inside(at, ring)) ||
      !clearForPlace(at, 0.42) ||
      !inGarden(at) ||
      onPath(at, paths, 0.47) ||
      onPath(at, bridges, 0.65) ||
      sites.some((s) => distance(at, s) < 1.55)
    )
      continue
    const mesh = solid.at(x, z),
      sprays = leaves.at(x, z)
    stems++
    const h = 7.5 + rand() * 6,
      r = 0.042 + rand() * 0.072
    const dx = (rand() - 0.5) * h * 0.17,
      dz = (rand() - 0.5) * h * 0.17
    const stem = (y: number) => v(x + (dx * y) / h, y, z + (dz * y) / h)
    const tint = color(['#729544', '#9ca656', '#457645', '#83a64b', '#376545'][i % 5], 0.59 + rand() * 0.54)
    mesh.pole(stem(0), stem(h), r, r * 0.51, tint, 7, 0.53)
    for (let y = 0.29 + rand() * 0.4; y < Math.min(6, h); y += 0.63 + rand() * 0.29) {
      const w = r * (1 - (y / h) * 0.46)
      rings.at(x, z).pole(stem(y), stem(y + 0.048), w * 1.17, w * 1.08, color(tint, 1.31), 6, 0.41)
    }
    for (let k = 0; k < 4; k++) {
      const y = 2.1 + rand() * (h - 2.1)
      const angle = rand() * tau
      const dir = k % 2 ? -1 : 1
      const reach = 0.58 + rand() * 0.91
      const pos = stem(y)
      const mid = pos
        .clone()
        .add(v(Math.cos(angle) * reach * 0.55 * dir, 0.46, Math.sin(angle) * reach * 0.55 * dir))
      const end = pos.clone().add(v(Math.cos(angle) * reach * dir, 0.76, Math.sin(angle) * reach * dir))
      mesh.pole(pos, end, 0.036, 0.013, tint, 3)
      const branch = k < 2 ? sprays : detail.at(x, z)
      branch.card(
        mid.x,
        mid.y - 0.46,
        mid.z,
        reach * 2,
        reach * 1.3,
        angle,
        12 + (k % 4),
        color('#ffffff', (y / h) * 0.65 + 0.34),
        rand() - 0.5,
      )
    }
    for (let k = 0; k < 3; k++) {
      const a = rand() * tau
      const crown = k === 0 ? sprays : detail.at(x, z)
      crown.card(
        x + dx,
        h * 0.64 + rand() * 1.6,
        z + dz,
        3 + rand() * 2.6,
        2.9,
        a,
        12 + (k % 4),
        color('#d4efad', 0.57 + rand() * 0.47),
        2.4,
      )
    }
    shadow(floor, x, z, 0.74, 0.54)
    floor.strokeStyle = '#193f4a39'
    floor.lineWidth = r * 2
    floor.beginPath()
    floor.moveTo(x, z)
    floor.lineTo(x + h * 0.45, z - h * 0.29)
    floor.stroke()
    shadow(floor, x + 1, z - 1, 3.02, 0.126)
    for (let k = 0; k < 13; k++) {
      dot(floor, x - 1 + rand() * 6, z - 3 + rand() * 5, 0.07 + rand() * 0.32, '#14304a24')
    }
  }

  for (let i = 0; i < 73000; i++) {
    const x = 18 + rand() * 329,
      z = 21 + rand() * 112,
      at = p(x, z)
    if (
      !clearForPlace(at, 0.42) ||
      !inGarden(at) ||
      onPath(at, paths, -0.11) ||
      onPath(at, bridges, 0.18) ||
      sites.some((s) => distance(at, s) < 1.4)
    )
      continue
    const sprays = grass.at(x, z)
    const woods = groves.some((g) => inside(at, g))
    const angle = rand() * tau
    const h = (woods ? 0.34 : 0.17) + rand() * 0.35
    const tint = color(woods ? '#94c896' : '#ffffec', 0.75 + rand() * 0.32)
    sprays.card(x, 0, z, 1.1, h, angle, i % 4, tint)
    detail.at(x, z).card(x, 0, z, 0.93, h * 0.93, angle + 1.57, (i + 1) % 4, tint)
    const field = Math.sin(x * 0.37 + z * 0.41) + Math.cos(x * 0.26 - z * 0.27)
    if (woods || (field < -0.4 && rand() > 0.09)) continue
    const variant = Math.floor(7 + Math.cos(x * 0.35) + Math.sin(z * 0.48) + rand() * 0.92) % 4
    const size = 0.42 + rand() * 0.46
    for (let j = 0; j < 2; j++) {
      sprays.card(
        x,
        0.004,
        z,
        size * 1.32,
        size,
        angle + j * 1.48,
        4 + variant,
        color('#fffefa'),
        rand() * 0.15,
      )
    }
    shadow(floor, x + 0.1, z - 0.1, 0.53, 0.26)
  }
  scene.userData.bambooCount = stems
  solid.show(scene)
  rings.show(scene, undefined, 18, 5)
  const smooth = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })
  crowns.show(scene, smooth)
  const plain = foliage()
  let fine: ReturnType<typeof foliage> | undefined
  const leafMaterial = new MeshBasicMaterial({
    map: plain,
    vertexColors: true,
    side: DoubleSide,
    alphaTest: 0.4,
  })
  leafMaterial.addEventListener('dispose', () => {
    if (leafMaterial.map !== plain) plain.dispose()
    if (leafMaterial.map !== fine) fine?.dispose()
  })
  leaves.show(scene, leafMaterial)
  grass.show(scene, leafMaterial, 40, 14)
  detail.show(scene, leafMaterial, 52, 2)
  return (detailed: boolean) => {
    smooth.visible = !detailed
    leafMaterial.map = detailed ? (fine ??= foliage(true)) : plain
    leafMaterial.alphaTest = detailed ? 0.27 : 0.4
  }
}
