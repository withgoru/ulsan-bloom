import { color, v } from '../../scene/mesh.ts'
import { Structure } from '../../scene/structure.ts'
import { drum } from '../craft.ts'
import { assembly, coal, edge, handrail, iron, pipe, sides, steel, tubing, white } from '../steel.ts'
import { shell } from './hull.ts'

// A display section through a single empty cargo hold. The exterior follows
// the carrier's midship station. Enlarge the layers so the corrugations and
// the secondary barrier remain legible from the visitor's camera.
const cut = -0.764
const end = 0.733
const floor = 0.528
const crown = 0.347
const lining = '#a7b6c2'
const fore = -0.645

function section(b: Structure) {
  const rail = shell(0.5, 1, 1)
  const keel = shell(0.5, 0, 1)
  const hull = [
    [-keel.z, keel.y],
    [keel.z, keel.y],
    [rail.z, 0],
    [rail.z, rail.y],
    [0.458, 0.966],
    [-0.458, 0.966],
    [-rail.z, rail.y],
    [-rail.z, 0],
  ]
  const point = (i: number, x: number, factor: number) => {
    const [z, y] = hull[i % 8]
    return v(x, floor + crown + (y - crown) * factor, z * factor)
  }
  // A radial cut exposes the frames in the double hull, followed by the
  // load-bearing inner skin, two foam panels, composite barrier and metal.
  const layers: [number, number, string][] = [
    [1, cut, iron],
    [0.984, cut, '#162031'],
    [0.866, cut, steel],
    [0.851, cut, '#c08a4f'],
    [0.837, cut + 0.016, '#efb951'],
    [0.749, cut + 0.031, '#633d30'],
    [0.732, cut + 0.044, '#ffe095'],
    [0.678, cut + 0.073, '#c7ccce'],
    [0.663, fore, lining],
  ]
  for (let i = 0; i < 8; i++) {
    const next = i + 1
    const outer =
      i === 0 || i === 1 || i === 7 ? '#932b2a' : i === 2 || i === 6 ? '#172333' : i === 4 ? edge : white
    const a = point(i, cut, 1),
      c = point(next, cut, 1)
    b.quad(a, point(i, end, 1), point(next, end, 1), c, color(outer, 0.742), color(outer))
    if (i === 2 || i === 6) {
      const z = a.z * 1.002
      b.box((cut + end) / 2, floor + 0.092, z, end - cut, 0.184, 0.006, '#822124')
      for (const k of [-0.541, 0.466]) {
        for (let j = 0; j < 14; j++)
          b.box(k, floor + 0.075 + j * 0.023, z * 1.006, j % 4 === 0 ? 0.039 : 0.017, 0.005, 0.004, edge)
      }
    }
    for (let j = 0; j < layers.length - 1; j++) {
      const [r, x, tone] = layers[j],
        [q, y] = layers[j + 1]
      const v1 = point(i, x, r),
        v2 = point(next, x, r),
        v3 = point(next, y, q),
        v4 = point(i, y, q)
      b.quad(v1, v2, v3, v4, color(tone, 0.817), color(tone, 1.04))
      if (j === 1 || j === 4 || j === 6) {
        const n = Math.ceil(a.distanceTo(c) / (j === 1 ? 0.111 : 0.211))
        for (let k = 0; k < n; k++) {
          const at = v1.clone().lerp(v2, k / n),
            to = v4.clone().lerp(v3, k / n)
          at.x -= 0.003
          to.x -= 0.003
          pipe(b, j === 1 ? 0.006 : 0.0025, j === 1 ? '#73869c' : '#956132', at, to)
          if (j === 1) {
            const far = to.clone().lerp(v3, 0.441 / n)
            b.quad(at, to, far, far, color('#546478'))
          }
        }
      }
    }
    const f = 0.663
    const p = point(i, fore, f),
      q = point(next, fore, f)
    const r = point(i, end, f),
      t = point(next, end, f)
    // Break the broad sheen into cold-rolled panels with perpendicular
    // folds. Changing the orbit also moves the highlight across the steel.
    const strips = Math.ceil(p.distanceTo(q) / 0.105)
    for (let j = 0; j < strips; j++) {
      const a = p.clone().lerp(q, j / strips),
        d = p.clone().lerp(q, (j + 1) / strips)
      const c = r.clone().lerp(t, j / strips),
        e = r.clone().lerp(t, (j + 1) / strips)
      const tone = 1 + 0.081 * Math.sin(j * 8.3 + i * 7)
      b.quad(a, d, e, c, color('#abbcc9', tone), color('#43576a', tone))
    }
    const back = v(end, floor + crown, 0)
    b.quad(r, t, back, back, color('#556675'), color('#acbfc8'))
    // Crossed corrugations are part of the stainless skin itself.
    for (let j = 0; j <= 12; j++) {
      const x = fore + ((end - fore) * j) / 12
      pipe(
        b,
        j % 3 === 0 ? 0.0068 : 0.0033,
        j % 3 === 0 ? '#d7dfe6' : lining,
        point(i, x, f - 0.003),
        point(next, x, f - 0.003),
      )
    }
    for (let j = 0; j < strips; j++) {
      const start = p.clone().lerp(q, j / strips),
        finish = r.clone().lerp(t, j / strips)
      pipe(b, 0.006, edge, start, finish)
      const off = q.clone().sub(p).setLength(0.006)
      pipe(b, 0.0037, iron, start.add(off), finish.add(off))
    }
  }
  // The rear wall repeats the grid, clipped to its eight chamfers.
  const top = floor + crown + 0.619 * 0.663
  const bottom = floor + crown - 0.637 * 0.663
  for (let i = -5; i <= 5; i++) {
    const z = i * 0.094
    const y1 = bottom + Math.max(0, Math.abs(z) - 0.456) * 3.89
    const y2 = top - Math.max(0, Math.abs(z) - 0.303) * 1.052
    pipe(b, 0.005, i % 2 === 0 ? white : steel, v(end - 0.006, y1, z), v(end - 0.006, y2, z))
  }
  for (let j = 0; j < 9; j++) {
    const y = bottom + 0.027 + j * 0.098
    const z = Math.min(0.503, 0.458 + (y - bottom) * 0.244, 0.303 + (top - y) * 0.937)
    pipe(b, 0.004, '#d3dfe6', v(end - 0.005, y, -z), v(end - 0.005, y, z))
  }
  // Seal the back and keep the section solid in oblique views.
  for (let i = 0; i < 8; i++) {
    const center = v(end + 0.002, floor + crown, 0)
    b.quad(point(i, end + 0.002, 1), point(i + 1, end + 0.002, 1), center, center, color(iron))
  }
}

function cargoPump(b: Structure) {
  const x = 0.278,
    z = -0.226
  const base = 0.466
  for (const s of sides) {
    const u = x + 0.071 * s
    drum(b, u, base, z, 0.066, 0.073, '#485a65', 10)
    drum(b, u, base + 0.07, z, 0.024, 0.974, '#d4dde0', 9)
    for (const y of [0.594, 0.902, 1.18]) drum(b, u, y, z, 0.032, 0.013, iron, 9)
    tubing(b, 0.023, steel, [v(u, 1.438, z), v(u, 1.64, z), v(u, 1.64, -0.052), v(u + 0.072, 1.586, -0.052)])
    for (const k of sides) {
      const a = z + k * 0.081
      drum(b, u, base, a, 0.011, 0.862, white, 6)
      for (let j = 0; j < 5; j++) {
        const y = base + 0.161 * j
        pipe(b, 0.0065, steel, v(u, y, a), v(x - 0.071 * s, y + 0.158, a))
        pipe(b, 0.0065, white, v(u, y, a), v(x - 0.071 * s, y, a))
      }
    }
  }
  b.box(x, 1.508, z, 0.287, 0.051, 0.241, white)
}

export function holdSection() {
  const b = new Structure()
  section(b)
  cargoPump(b)
  // Twin keel blocks support an actual slice of the ship on the quay.
  b.box(0, 0.058, 0, 1.968, 0.154, 1.874, '#555f68')
  b.box(0, 0.138, 0, 1.946, 0.021, 1.856, '#a4a6a3')
  for (const x of [-0.545, -0.186, 0.18, 0.515]) {
    b.box(x, 0.181, 0, 0.099, 0.075, 1.071, iron)
    b.box(x, 0.221, 0, 0.122, 0.014, 1.026, '#bb9062')
  }
  for (const s of sides) {
    handrail(b, v(cut, 1.494, 0.453 * s), v(end, 1.494, 0.453 * s), 0.046, white)
    b.box(-0.017, 0.149, s * 0.826, 1.809, 0.007, 0.013, '#ffbe3b')
    b.box(-0.8, 0.149, s * 0.618, 0.082, 0.012, 0.124, iron)
    for (let j = 0; j < 7; j++) {
      const z = s * (0.048 + j * 0.093)
      b.girder([v(-0.932, 0.153, z), v(-0.824, 0.153, z + 0.052 * s)], v(0, 1, 0), 0.006, 0.025, '#f5bf53')
    }
  }
  for (let i = -3; i <= 3; i++) {
    const z = i * 0.045
    const h = 1.55 + (i % 2) * 0.012
    tubing(b, 0.012, i % 2 ? white : steel, [
      v(cut, h, z),
      v(-0.414, h, z),
      v(-0.367, h + 0.088, z),
      v(-0.2, h + 0.088, z),
      v(-0.145, h, z),
      v(end, h, z),
    ])
    b.pole(v(cut - 0.001, h, z), v(cut - 0.01, h, z), 0.01, 0.01, coal, 8)
  }
  for (const x of [-0.657, -0.469, -0.041, 0.379, 0.641]) b.box(x, 1.514, 0, 0.027, 0.036, 0.325, iron)
  return assembly(b, 'hold-section')
}
