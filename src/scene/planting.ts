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
  southShore,
} from '../world.ts'
import { clearForPlace } from '../places.ts'
import { Meadow } from './meadow.ts'
import { broadleaves } from './trees.ts'
import { Batches, color, tau, v } from './mesh.ts'
import { foliage } from './flora.ts'
import { shadow } from './terrain.ts'

function culms() {
  const mat = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 culm;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nculm = uv;')
    shader.fragmentShader =
      'varying vec2 culm;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float bands=culm.x+0.005*sin(culm.y*4.+culm.x);
      float stripe=sin(bands*28.)*.091+sin(bands*137.+sin(bands*39.))*.052+sin(bands*241.)*.065;
      float age=1.-smoothstep(.017,.065,fwidth(culm.x));
      diffuseColor.rgb*=1.+age*stripe;
      diffuseColor.rgb*=mix(vec3(.64,.54,.41),vec3(1.),smoothstep(.04,1.06,culm.y));
      diffuseColor.rgb+=vec3(.015,.019,.015)*age*(.5+.5*cos(7.*bands));`,
      )
  }
  return mat
}

// Follow the sampled shoreline so stones and reeds overlap the waterline.
// A shallow belt in front of the apartment blocks keeps the channel open.
function southBank(leaves: Batches, solid: Batches) {
  const rng = random(936)
  for (let i = 1; i < southShore.length; i++) {
    const a = southShore[i - 1],
      b = southShore[i]
    if (a.x < 356 || a.x > 416 || a.z > 85) continue
    const length = distance(a, b)
    if (length < 0.001) continue
    const dx = (b.x - a.x) / length,
      dz = (b.z - a.z) / length
    for (let t = 0; t < length; t += 0.18 + rng() * 0.31) {
      const x = a.x + dx * t,
        z = a.z + dz * t
      if (z > 78.7 || x > 414) continue
      const r = 0.17 + rng() * 0.4
      if (rng() < 0.7)
        solid
          .at(x, z)
          .ellipsoid(v(x, -0.19, z), r, r * 0.59, r * 1.13, color('#857957', 0.7 + rng() * 0.55), 6, 3)
      for (let j = 0; j < 4; j++) {
        const depth = rng() * 2 - 0.18,
          h = 0.41 + 0.82 * rng()
        const u = x - dz * depth,
          w = z + dx * depth
        leaves
          .at(u, w)
          .card(u, -0.27, w, h * 1.17, h, rng() * Math.PI, j, color('#d2ddae', 0.87 + rng() * 0.49))
      }
      if (rng() > 0.19) continue
      const depth = 3 + rng() * 4
      const u = x - dz * depth,
        w = z + dx * depth
      if (onPath(p(u, w), bridges, 1.4)) continue
      const h = (1.46 + rng() * 2.91) * (x > 376 ? 0.31 : 1)
      const tint = color(['#68974a', '#387750', '#9aa547'][i % 3], 0.61 + rng() * 0.56)
      const wood = solid.at(u, w)
      const base = v(u, -0.17, w),
        split = v(u + 0.12, h * 0.4, w)
      wood.pole(base, split, h * 0.031, h * 0.019, '#634b39')
      for (let j = 0; j < 6; j++) {
        const angle = j * 2.4
        const branch = v(
          u + Math.sin(angle) * h * 0.26,
          h * (0.56 + rng() * 0.31),
          w + Math.cos(angle) * h * 0.26,
        )
        wood.pole(split, branch, h * 0.016, 0.015, '#4a4134', 4)
        for (let k = 0; k < 3; k++)
          leaves
            .at(u, w)
            .card(
              branch.x,
              branch.y - h * 0.28,
              branch.z,
              h * 0.71,
              h * 0.65,
              angle + k,
              8 + k,
              tint,
              h * 0.1,
            )
      }
    }
  }
}

export function planting(scene: Scene, floor: Pen) {
  // Continue the original culm and bed sequence independently from tree detail.
  const rand = random(4000196395)
  const meadow = new Meadow(scene)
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
    // The point opposite the arches is low riverside parkland.
    const bank = x > 356 && z > 38 && z < 84
    const h = (2.8 + thick * 4.4 + skyLine() * 2.1) * (bank ? 0.22 : 1)
    const shade = color(
      ['#4e9358', '#438158', '#6da146', '#64a853', '#80ae48'][i % 5],
      0.63 + skyLine() * 0.41,
    )
    const sprig = leaves.at(x, z)
    for (let j = 0; j < 3; j++) {
      const theta = (j * tau) / 3 + skyLine() * 0.4
      sprig.card(
        x + Math.sin(theta) * 0.87,
        bank ? -0.31 : -0.65,
        z + Math.cos(theta) * 0.87,
        h * (1 + skyLine() * 0.51),
        h * (0.94 + skyLine() * 0.41),
        -theta,
        8 + j,
        shade,
        bank ? 0.27 : 1.32,
        0.27,
      )
    }
  }

  southBank(leaves, solid)
  broadleaves(scene, floor, leaves, detail, crowns)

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
    meadow.add(x, z, h * 0.89, angle, woods ? 0.78 : 1)
    sprays.card(x, -0.057, z, 1.17, h * 1.14, angle, i % 4, tint, 0.13)
    detail.at(x, z).card(x + 0.18, -0.055, z - 0.15, 0.93, h * 1.03, angle + 1.57, (i + 1) % 4, tint, 0.19)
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
  solid.show(scene, culms())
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
  // Distant cliff foliage shares the same atlas, with a longer haze range.
  const bluff = leafMaterial.clone()
  leaves.show(scene, leafMaterial)
  grass.show(scene, leafMaterial, 40, 14)
  detail.show(scene, leafMaterial, 52, 2)
  // Join the flower beds with a lower, continuous sward, leaving paths clear.
  const fill = random(773)
  for (let i = 0; i < 111000; i++) {
    const x = 18 + fill() * 329,
      z = 21 + fill() * 112,
      at = p(x, z)
    if (
      !inGarden(at) ||
      onPath(at, paths, -0.22) ||
      onPath(at, bridges, 0.04) ||
      !clearForPlace(at, 0.01) ||
      sites.some((s) => distance(s, at) < 1.15)
    )
      continue
    const angle = fill() * tau,
      height = 0.14 + fill() * 0.15
    const shade = fill() * 0.44 + 0.67
    meadow.add(x, z, height, angle, shade)
  }
  return {
    meadow,
    bluff,
    setLook(detailed: boolean) {
      smooth.visible = !detailed
      leafMaterial.map = bluff.map = detailed ? (fine ??= foliage(true)) : plain
      leafMaterial.alphaTest = bluff.alphaTest = detailed ? 0.27 : 0.4
    },
  }
}
