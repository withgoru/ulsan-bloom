import {
  CanvasTexture,
  DoubleSide,
  MeshBasicMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Scene,
  type Vector3,
} from 'three'
import { sheet } from '../canvas.ts'
import { p, random, taehwaRoadBridge, taehwaru } from '../world.ts'
import { Batch, color, v } from './mesh.ts'
import { Structure } from './structure.ts'

const sides = [-1, 1]
const stone = '#e1d9c6',
  lacquer = '#ab3925',
  timber = '#842918',
  jade = '#266154'
const terrace = 4.05,
  floor = 5.65,
  beam = 8.44

// Seven open bays facing the river. The white piers carry the timber deck.
// Leave daylight between the columns, including through the short sides.
function gallery(m: Structure) {
  m.box(0, terrace - 0.18, 0, 18.1, 0.36, 8.05, stone)
  m.box(0, terrace + 0.06, 0, 17.6, 0.13, 7.76, '#c2b9ab')
  m.box(0, 4.73, 0, 15.6, 1.22, 2.1, '#362324')
  m.box(0, floor - 0.16, 0, 16.93, 0.32, 6.96, '#67231d')
  m.box(0, floor, 0, 17.08, 0.1, 7.13, lacquer)
  m.box(0, beam + 0.41, 0, 17.45, 0.27, 7.42, '#292d25')
  const post = (x: number, z: number) => {
    m.box(x, terrace + 0.19, z, 0.67, 0.18, 0.63, stone)
    // Octagonal stone supports and a gentle entasis on the painted posts.
    m.pole(v(x, terrace + 0.23, z), v(x, floor - 0.405, z), 0.308, 0.262, '#f1ece3', 8, 0.85)
    m.box(x, floor - 0.43, z, 0.57, 0.18, 0.59, '#b8b4aa')
    const base = v(x, floor, z),
      belly = v(x, floor + 0.95, z)
    const tint = z < 2 ? timber : lacquer
    m.pole(base, belly, 0.15, 0.18, tint, 10, 0.79)
    m.pole(belly, v(x, beam, z), 0.18, 0.137, tint, 10, 1)
    m.pole(v(x, beam - 0.3, z), v(x, beam, z), 0.15, 0.16, jade, 8)
    m.box(x, beam - 0.13, z, 0.48, 0.12, 0.52, '#ad7943')
    for (let i = 0; i < 3; i++) {
      const y = beam + i * 0.17
      m.box(x, y, z, 0.53 + 0.27 * i, 0.17, 0.35, i === 1 ? '#488570' : '#174c47')
      m.box(x, y + 0.05, z, 0.28, 0.15, 0.71 + 0.39 * i, i === 1 ? '#9b4e30' : jade)
      m.box(x, y + 0.05, z + 0.37 + 0.2 * i, 0.15, 0.095, 0.056, '#edcb86')
    }
  }
  for (let k = 0; k < 8; k++) {
    const x = (k - 3.5) * 2.22
    for (const side of sides) post(x, side * 3.08)
    if (k === 0 || k === 7) for (let j = -1; j <= 1; j++) post(x, j * 1.54)
    else if (k === 1 || k === 6) post(x, 0)
    m.box(x, beam + 0.35, 0, 0.29, 0.18, 8.6, jade)
  }
  // Balusters sit outside the columns. The darker grilles are recessed.
  for (const side of sides) {
    for (const [y, h, w, tint] of [
      [floor - 0.12, 0.17, 0.18, '#c64326'],
      [floor + 0.09, 0.095, 0.112, '#a53720'],
      [floor + 0.38, 0.079, 0.1, '#cd6644'],
      [floor + 0.57, 0.078, 0.12, '#561f18'],
      [beam + 0.05, 0.22, 0.3, jade],
      [beam + 0.18, 0.064, 0.32, '#b2743c'],
      [beam + 0.32, 0.18, 0.38, '#214d45'],
    ] as const) {
      const z = y < beam ? 3.49 : 3.11
      const x = y < beam ? 8.45 : 7.85
      m.box(0, y, side * z, x * 2 + 0.15, h, w, tint)
      m.box(side * x, y, 0, w, h, z * 2, tint)
    }
    for (let i = 0; i <= 84; i++) {
      const x = 8.45 * (i / 42 - 1)
      const major = i % 6 === 0
      m.box(
        x,
        floor + 0.28,
        side * 3.49,
        major ? 0.094 : 0.043,
        major ? 0.7 : 0.56,
        0.073,
        major ? timber : lacquer,
      )
      if (major) m.box(x, floor + 0.63, side * 3.49, 0.111, 0.065, 0.104, '#d4a866')
      if (i % 3 === 0) {
        m.box(x * 0.92, terrace + 0.75, side * 2.1, 0.102, 1.24, 0.085, '#761d17')
        m.box(x * 0.92, beam + 0.34, side * 3.42, 0.14, 0.12, 0.3, '#c39256')
      }
    }
    for (let i = 1; i < 36; i++)
      m.box(side * 8.45, floor + 0.28, (i - 18) * 0.194, 0.075, 0.57, i % 6 ? 0.047 : 0.09, lacquer)
    for (const y of [4.36, 4.56, 5.08]) m.box(0, y, side * 2.1, 15.8, 0.09, 0.09, timber)
    // Flights to the deck at the two ends.
    for (let i = 0; i < 10; i++) {
      const height = 0.16 * (10 - i)
      m.box(side * (8.53 + i * 0.198), terrace + height / 2, -0.38, 0.215, height, 2.1, stone)
    }
  }
  const sign = sheet(384, 120)
  sign.fillStyle = '#132827'
  sign.fillRect(0, 0, 384, 120)
  sign.strokeStyle = '#d8bd80'
  sign.lineWidth = 6
  sign.strokeRect(5, 5, 374, 110)
  sign.fillStyle = '#ffedbc'
  sign.font = '750 91px GardenSans'
  sign.textAlign = 'center'
  sign.fillText('樓 和 太', 192, 94)
  m.panel(sign.canvas, 0, 8.32, 3.96, 2.13, 0.67)
}

// A paljak roof has a short gable above each hip. Both slopes share
// the same outermost tile courses so that the curved hips meet cleanly.
function paljak(m: Structure) {
  const hip = 4 / 9,
    half = 7.43,
    spread = 2.88,
    depth = 4.98
  const slope = (u: number, t: number, s: number) => {
    const flare = Math.max(0, (t - hip) / (1 - hip))
    const lift = 0.21 * u ** 6 + (0.34 * u ** 4 + 0.37 * u ** 10) * t
    return v(u * (half + flare * spread), 9.22 + 3.18 * (1 - t) ** 1.86 + lift, s * depth * t)
  }
  const end = (u: number, t: number, s: number) => {
    const row = hip + (1 - hip) * t
    const edge = slope(s, row, u)
    edge.y -= (1 - u ** 4) * (0.51 * t + 0.16)
    return edge
  }
  function ridge(path: (t: number) => Vector3, r: number) {
    for (let i = 0; i < 12; i++) {
      const a = path(i / 12),
        b = path((i + 1) / 12)
      m.pole(a, b, r, r, '#d4c8b2', 7)
      m.pole(a.add(v(0, r, 0)), b.add(v(0, r, 0)), r * 0.49, r * 0.49, '#5a5651', 6)
    }
  }
  // A mipmapped tile profile keeps the overlapping rolls visible at 3×
  // without shimmering when each roll is less than two pixels wide.
  const surface = new Batch()
  const tile = sheet(128)
  const roll = tile.createLinearGradient(0, 0, 128, 0)
  for (const [offset, tone] of [
    [0, '#868987'],
    [0.14, '#c3c4c1'],
    [0.22, '#ffffff'],
    [0.34, '#bec1c4'],
    [0.47, '#696e73'],
    [0.59, '#686b70'],
    [0.8, '#a4a8a9'],
    [1, '#868987'],
  ] as const)
    roll.addColorStop(offset, tone)
  tile.fillStyle = roll
  tile.fillRect(0, 0, 128, 128)
  tile.fillStyle = '#181e2359'
  tile.fillRect(0, 1, 128, 8)
  tile.fillRect(0, 65, 128, 7)
  const map = new CanvasTexture(tile.canvas)
  map.colorSpace = SRGBColorSpace
  map.wrapS = map.wrapT = RepeatWrapping
  map.repeat.set(4, 4)
  map.anisotropy = 4
  const rand = random(204)
  function tiles(face: (u: number, t: number) => Vector3, n: number, rows: number, axis: Vector3) {
    const course = (i: number, t: number) => face((2 * i) / n - 1, t)
    const down = v(0, -0.16, 0)
    for (let i = 0; i < n; i++) {
      const tint = color('#626771', 0.94 + rand() * 0.12)
      for (let j = 0; j < rows; j++) {
        const t = j / rows,
          k = (j + 1) / rows
        const a = course(i, t),
          b = course(i + 1, t),
          c = course(i + 1, k),
          d = course(i, k)
        surface.quad(a, b, c, d, color(tint, 1.21 - t * 0.31), color(tint, 1.21 - k * 0.31))
      }
      const a = course(i, 1),
        b = course(i + 1, 1)
      m.quad(a, b, b.clone().add(down), a.clone().add(down), color('#99958a'), color('#393632'))
      const e = a.clone().addScaledVector(axis, 0.052)
      m.pole(a, e, 0.064, 0.069, '#282f34', 6)
      m.pole(e, e.clone().addScaledVector(axis, 0.025), 0.063, 0.004, '#6d7376', 6)
      const r = a.clone().add(down)
      const inside = r.clone().addScaledVector(axis, -1.97)
      inside.y = 8.85
      m.pole(inside, r, 0.084, 0.078, i % 2 ? '#275048' : '#733521', 5)
      m.quad(r, b.clone().add(down), inside.clone().add(b.clone().sub(a)), inside, color('#30322a'))
    }
  }
  for (const side of sides) {
    tiles((u, t) => slope(u, t, side), 106, 9, v(0, 0, side))
    tiles((u, t) => end(u, t, side), 52, 5, v(side, 0, 0))
    const gable = end(0, 0, side)
    for (const s of sides) {
      const top = (u: number) => slope(side, u * hip, s)
      for (let j = 0; j < 12; j++) {
        const a = top(j / 12),
          b = top((j + 1) / 12)
        const bottom = (z: number) => v(gable.x, gable.y, z)
        m.quad(bottom(a.z), bottom(b.z), b, a, color('#8d2d1d'), color('#541d15'))
      }
      ridge(top, 0.096)
      ridge((t) => slope(side, hip + (1 - hip) * t, s), 0.089)
    }
    m.box(side * half, gable.y, 0, 0.25, 0.12, 2 * depth * hip, '#b9aa90')
    m.box(side * (half + 0.01), gable.y + 0.91, 0, 0.16, 1.86, 0.15, timber)
  }
  ridge((t) => slope(t * 2 - 1, 0, 1), 0.137)
  m.root.add(surface.build(new MeshBasicMaterial({ map, side: DoubleSide, vertexColors: true })))
}

// Tile-capped white courtyard walls and two smaller flanking gate roofs.
function wings(m: Structure) {
  m.box(0, 4.72, -6.99, 32, 1.8, 0.37, '#e9d8b9')
  m.box(0, 5.65, -6.99, 32, 0.22, 0.67, '#48464a')
  for (const s of sides) {
    const x = 13.23 * s
    m.box(x, 4.03, -3.69, 6.4, 0.34, 4.96, stone)
    for (const a of sides) {
      for (let i = -1; i <= 1; i++) {
        const u = x + 2.24 * i,
          z = -3.42 + 1.24 * a
        m.box(u, 4.38, z, 0.31, 0.36, 0.31, stone)
        m.pole(v(u, 4.48, z), v(u, 6.7, z), 0.11, 0.1, timber, 7)
      }
      m.box(x, 6.39, -3.42 + 1.24 * a, 5.18, 0.24, 0.19, jade)
      const surface = (i: number, t: number) => {
        const u = i / 15 - 1
        return v(
          x + u * (2.35 + 0.98 * t),
          6.67 + 1.48 * (1 - t) ** 1.66 + 0.36 * u ** 4 * t,
          -3.42 + a * 2 * t,
        )
      }
      for (let i = 0; i < 30; i++)
        for (let j = 0; j < 5; j++) {
          const lo = j / 5,
            hi = (j + 1) / 5
          m.quad(
            surface(i, lo),
            surface(i + 1, lo),
            surface(i + 1, hi),
            surface(i, hi),
            color(i % 2 ? '#4c5354' : '#36373b'),
          )
          m.pole(surface(i, lo), surface(i, hi), 0.036, 0.036, '#73767a', 4)
        }
      m.pole(surface(0, 0), surface(30, 0), 0.09, 0.09, stone, 6)
      const u = x + 2.98 * a
      m.box(u, 5.07, -3.61, 0.22, 1.75, 5.4, '#efdec3')
      m.box(u, 6, -3.61, 0.52, 0.17, 5.49, '#514d46')
    }
  }
}

// The pavilion sits above a wooded outcrop, broken by patches of bare rock.
// Keep the plants below the balcony in the middle of the river-facing slope.
function bluff(m: Structure, leaves: Batch) {
  const rand = random(27518)
  m.box(0, 2.68, -1.86, 33.1, 2.56, 13.58, '#a18667')
  m.box(0, 3.93, -1.86, 33.3, 0.12, 13.7, '#bfb285')
  const plant = (x: number, y: number, z: number, h: number) => {
    const shade = color(
      ['#527634', '#73772f', '#23543b', '#547936', '#4b6425', '#24633a', '#879b43'][Math.floor(rand() * 7)],
      0.69 + rand() * 0.62,
    )
    for (let i = 0; i < 6; i++) {
      const theta = i * 2.39,
        dx = Math.sin(theta) * h,
        dz = Math.cos(theta) * h
      leaves.card(
        x + dx * 0.3,
        y + (rand() - 0.47) * 0.21 * h,
        z + dz * 0.22,
        h * (1.03 + rand() * 0.4),
        h * (0.74 + rand() * 0.47),
        theta,
        8 + (i % 3),
        shade,
        dz * 0.22,
        0.24,
      )
    }
  }
  const cliff = (j: number) => {
    const u = j / 34
    const x = 20.8 * u
    const z = 6.26 + Math.sin(3.6 * u) * 0.36 - 1.76 * u ** 6
    const y = 3.96 * (1 - 0.69 * u ** 12)
    const strip = []
    for (let i = 0; i <= 6; i++) {
      const t = i / 6
      strip.push(
        v(
          x + rand() * 0.3,
          y - (y + 0.86) * t + rand() * 0.19,
          z + rand() * 0.66 + 2.32 * t + 0.74 * Math.sin(j * 1.04 + t),
        ),
      )
    }
    strip.unshift(v(x, y, -9.22))
    return strip
  }
  let last = cliff(-34)
  for (let j = -33; j <= 34; j++) {
    const next = cliff(j)
    for (let i = 0; i < next.length - 1; i++) {
      const a = last[i],
        b = next[i],
        c = next[i + 1],
        d = last[i + 1]
      const tone = color(
        i === 0
          ? '#778348'
          : i === 6
            ? '#605743'
            : ['#9a805d', '#b59674', '#776552', '#ad926a'][Math.floor(rand() * 4)],
        0.69 + rand() * 0.41,
      )
      m.quad(a, b, c, d, tone, color(tone, 0.63))
      if (i === 0) continue
      if (rand() < 0.78)
        m.ellipsoid(
          a.clone().add(v(0, -0.24, 0)),
          0.31 + rand() * 0.82,
          0.21 + rand() * (i === 1 ? 0.13 : 0.69),
          0.39 + rand() * 0.54,
          tone,
          5,
          3,
        )
      if (rand() < 0.41 || i === 1) {
        const h = 0.77 + rand() * 1.48 + (Math.abs(a.x) > 9 ? rand() * 1.41 : 0)
        const crown =
          Math.abs(a.x) < 11 && i <= 2 ? Math.min(h, 0.62 + 0.24 * (1 - Math.cos(a.x * 0.67)) ** 2) : h
        plant(a.x, a.y - 0.88, a.z + 0.67, crown)
      }
    }
    last = next
  }
  for (const s of sides) {
    // Turn the slope back to meet the tree line and close the terrace ends.
    for (let i = 0; i < 50; i++) {
      const x = (16.8 + rand() * 7) * s,
        z = -10 + rand() * 14
      const h = 2.25 + rand() * 3.25
      m.ellipsoid(v(x, h * 0.25, z), 2.29, h * 0.6, 2.35, color('#5c6c44'), 6, 3)
      plant(x, h * 0.5, z, 2.16 + rand() * 3.9)
    }
    for (let j = 0; j < 12; j++)
      plant(s * (8.8 + rand() * 7), 3.86, 1.49 + rand() * 3.32, 0.46 + rand() * 1.36)
  }
  for (const side of sides) {
    for (let i = 0; i < 35; i++) plant(side * (19 + rand() * 6), -0.24, -6 + rand() * 10, 2.36 + rand() * 2.5)
  }
  for (let i = 0; i < 26; i++) plant(-16 + rand() * 32, 1.28, -8 - rand() * 3, 4.01 + rand() * 3.78)
  for (let i = 0; i < 95; i++) {
    const x = i * 0.33 - 15.5
    m.box(x, 4.04, 5.21, 0.325, 0.21, 0.44, color('#d4c4a8', 0.73 + rand() * 0.4))
  }
}

// The low road bridge downstream sits behind the bluff, outside the walk.
function downstream(scene: Scene) {
  const m = new Structure(),
    { x, north, south } = taehwaRoadBridge
  const length = south - north
  m.box(0, 1.85, 0, 3.83, 0.6, length, '#b49b7d')
  m.box(0, 2.18, 0, 4.16, 0.15, length, '#c6b6a5')
  for (let i = -3; i <= 3; i++) {
    const z = i * 4.8
    m.box(0, 1.34, z, 3.81, 0.4, 0.87, '#9b9184')
    m.box(0, -0.09, z, 3.59, 0.51, 1.12, '#947e6c')
    for (const s of sides) m.pole(v(1.11 * s, 0, z), v(1.11 * s, 1.44, z), 0.41, 0.33, '#9c917c', 8)
  }
  for (const s of sides) {
    const u = 1.98 * s
    m.box(u, 2.49, 0, 0.08, 0.06, length, '#aea7a0')
    for (let j = 0; j <= 90; j++) m.box(u, 2.36, 0.4 * j - length / 2, 0.053, 0.28, 0.059, '#73584a')
    for (let j = -3; j <= 3; j++) {
      const z = j * 5.6
      m.pole(v(u, 2.2, z), v(u, 4.88, z), 0.046, 0.032, '#858884', 5)
      m.pole(v(u, 4.88, z), v(1.52 * s, 5.16, z), 0.042, 0.051, stone, 5)
    }
  }
  m.show(scene, p(x, (north + south) / 2), 0, 96)
  m.riverHaze()
}

export function addTaehwaru(scene: Scene, canopy: MeshBasicMaterial) {
  const m = new Structure(),
    leaves = new Batch()
  bluff(m, leaves)
  gallery(m)
  wings(m)
  paljak(m)
  m.root.add(leaves.build(canopy))
  m.show(scene, taehwaru, 0.31, 94)
  m.riverHaze()
  downstream(scene)
}
