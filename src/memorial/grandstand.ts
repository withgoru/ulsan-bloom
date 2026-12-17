import { sheet } from '../canvas.ts'
import { color } from '../scene/mesh.ts'
import type { Structure } from '../scene/structure.ts'
import { outside } from './stadiumPlan.ts'

const cement = '#afaead',
  bright = '#d7d4ca',
  recess = '#31353e'
const rail = '#c2c8c6',
  granite = '#888d94'

// A bay of the exposed concrete grandstand. Two floor beams rest on
// rectangular columns. The sloping raker overhangs the entrances and
// carries the transverse steps of the upper seating deck.
export function concreteFrame(b: Structure, i: number) {
  const at = (d: number, y: number, u = i) => outside(u, d, y)
  const tangent = at(0, 0, i + 0.01)
    .sub(at(0, 0, i - 0.01))
    .normalize()
  const slab = (d: number, y: number, e: number, z: number, c: string, t = c, lo = i, hi = i + 1) =>
    b.quad(at(d, y, lo), at(d, y, hi), at(e, z, hi), at(e, z, lo), color(c), color(t))
  const lintel = (h: number, d: number, depth: number, width: number) => {
    slab(d, h - depth, d, h, '#888681', bright)
    slab(d, h, d + width, h, cement, '#555760')
    slab(d, h - depth, d + width, h - depth, '#565354', recess)
  }
  slab(1.245, 0.084, 1.245, 0.848, '#454747', '#171e28')
  slab(1.25, 0.819, 0.644, 1.461, '#33363d', '#5b5f61')
  for (const h of [0.421, 0.681]) {
    lintel(h, 0.638, 0.063, 0.6)
    slab(0.646, h + 0.061, 0.646, h + 0.069, rail)
    for (const t of [i + 0.24, i + 0.5, i + 0.76]) slab(0.648, h, 0.648, h + 0.069, rail, rail, t, t + 0.012)
  }
  lintel(0.825, 0.705, 0.038, 0.541)
  // Apart from the white roof braces, the uprights are solid, square
  // concrete. The inner colonnade is visible through the open bays.
  b.girder([at(1.124, 0.081), at(1.124, 0.884)], tangent, 0.064, 0.105, '#797977')
  b.girder([at(0.711, 0.079), at(0.711, 0.888), at(0.001, 1.479)], tangent, 0.072, 0.119, bright)
  for (const h of [0.18, 0.591, 0.77])
    slab(0.649, h, 0.649, h + 0.005, granite, granite, i - 0.075, i + 0.075)
  // Meet consecutive treads exactly at their risers. A flat backing
  // across this profile obscures most of the steps from ground level.
  const rise = 0.591 / 13,
    run = 0.695 / 13
  for (let row = 0; row < 13; row++) {
    const y = 0.886 + row * rise,
      d = 0.7 - row * run
    slab(d, y, d, y + rise, '#a69e90', '#4f4c4a')
    slab(d, y, d + run, y, '#b7afa2', '#454341')
  }
  lintel(1.534, 0.008, 0.063, 0.394)
  slab(0.016, 1.532, 0.016, 1.633, '#5b6063', '#60686a')
  slab(0.003, 1.629, 0.003, 1.641, rail)
  for (let j = 0; j < 4; j++) {
    const t = i + j / 4
    slab(0.005, 1.528, 0.005, 1.637, rail, rail, t, t + 0.016)
  }
  if (i >= 29 && i < 43) return
  if (i % 3 === 0) {
    slab(0.936, 0.096, 0.936, 0.31, '#172f49', '#3d5971', i + 0.09, i + 0.91)
    slab(0.745, 0.311, 0.428, 0.3, '#7498b5', '#204e87', i + 0.06, i + 0.94)
    slab(0.428, 0.3, 0.428, 0.265, '#183a64', '#32689e', i + 0.06, i + 0.94)
    for (const k of [i + 0.1, i + 0.9]) b.pole(at(0.45, 0.084, k), at(0.45, 0.293, k), 0.008, 0.008, rail, 4)
  } else if (i % 3 === 1) {
    const south = i > 42 && i < 65
    const paint = south && i < 54 ? '#8c3343' : '#294c6c'
    // Cantilevered landings, flights of stairs and simple railings.
    const d = 0.134
    slab(d, 0.654, 0.684, 0.654, granite, bright)
    slab(d, 0.627, 0.684, 0.627, recess, '#53555c')
    slab(d, 0.627, d, 0.655, cement, bright)
    for (const k of [i + 0.08, i + 0.92]) {
      b.girder([at(0.666, 0.396, k), at(0.218, 0.62, k), at(d, 0.62, k)], tangent, 0.039, 0.045, paint)
      b.girder([at(d, 0.655, k), at(0.706, 0.655, k)], tangent, 0.022, 0.03, paint)
      b.pole(at(d, 0.72, k), at(0.662, 0.72, k), 0.005, 0.005, rail, 4)
    }
    slab(0.342, 0.421, 0.709, 0.421, granite, cement, i - 1.19, i - 0.966)
    slab(0.342, 0.395, 0.342, 0.421, recess, paint, i - 1.19, i - 0.966)
    slab(d, 0.711, d, 0.72, rail)
    for (let k = 0; k < 8; k++) {
      const shift = i + k / 8
      slab(d, 0.654, d, 0.719, rail, rail, shift, shift + 0.013)
      const y = 0.422 + k * 0.029
      slab(0.359, y, 0.609, y, granite, bright, shift - 1, shift - 0.874)
      slab(0.359, y - 0.03, 0.359, y, paint, cement, shift - 1, shift - 0.874)
    }
    for (const inset of [0.348, 0.603]) {
      b.pole(at(inset, 0.405, i - 1), at(inset, 0.637), 0.019, 0.019, paint, 4)
      b.pole(at(inset, 0.486, i - 1), at(inset, 0.718), 0.005, 0.005, rail, 4)
      for (const step of [0, 0.5, 1]) {
        const base = 0.421 + step * 0.232
        const u = i - 1 + step
        b.pole(at(inset, base, u), at(inset, base + 0.065, u), 0.004, 0.004, rail, 4)
      }
    }
  }
}

// Seen from the south forecourt the S8 gates are on the left, S9 on
// the right. Keep openings in the fence aligned with the turnstiles.
export function southEntrance(b: Structure) {
  const blue = '#164587'
  for (let j = -8; j < 8; j++) {
    if (j === -4 || j === 4) continue
    const z = j * 0.29
    b.box(-5.253, 0.18, z, 0.012, 0.188, 0.012, rail)
    for (const h of [0.112, 0.259]) b.box(-5.253, h, z + 0.145, 0.012, 0.009, 0.29, rail)
    for (let k = 1; k < 10; k++) b.box(-5.253, 0.184, z + k * 0.029, 0.004, 0.149, 0.004, granite)
  }
  for (const [code, start] of [
    ['S8', -1.16],
    ['S9', 1.16],
  ] as const) {
    const sign = start - 0.09
    const gate = start + 0.145
    b.box(-5.28, 0.195, sign, 0.049, 0.219, 0.164, blue)
    b.box(-5.309, 0.304, sign, 0.014, 0.01, 0.174, '#7196ae')
    const c = sheet(160, 190)
    c.fillStyle = blue
    c.fillRect(0, 0, 160, 190)
    c.fillStyle = '#fff'
    c.font = '700 99px sans-serif'
    c.textAlign = 'center'
    c.fillText(code, 80, 105)
    c.fillStyle = '#8ec4dd'
    c.fillRect(12, 128, 136, 5)
    c.fillRect(12, 142, 105, 5)
    b.panel(c.canvas, -5.309, 0.196, sign, 0.154, 0.183, -Math.PI / 2)
    for (const s of [-1, 1]) {
      const z = gate + s * 0.133
      b.box(-5.086, 0.142, z, 0.232, 0.115, 0.042, '#267761')
      b.box(-5.086, 0.201, z, 0.235, 0.009, 0.043, rail)
      b.box(-5.164, 0.208, z, 0.019, 0.246, 0.019, rail)
    }
    b.box(-5.086, 0.331, gate, 0.304, 0.02, 0.39, '#28517d')
    b.box(-5.241, 0.31, gate, 0.018, 0.048, 0.388, '#b44248')
    b.box(-5.252, 0.315, gate, 0.008, 0.008, 0.162, '#f1dcc3')
    b.box(-5.267, 0.09, gate, 0.048, 0.007, 0.272, '#d19e50')
  }
  // Ticket windows, mullions and a narrow counter behind the entry rail.
  for (const z of [-2.07, 2.09]) {
    b.box(-5.336, 0.178, z, 0.192, 0.183, 0.427, blue)
    b.box(-5.336, 0.275, z, 0.229, 0.018, 0.474, '#1c58a0')
    b.box(-5.44, 0.179, z, 0.065, 0.011, 0.356, '#889197')
    for (const side of [-1, 1]) {
      b.box(-5.436, 0.219, z + side * 0.081, 0.011, 0.064, 0.148, '#334857')
      b.box(-5.443, 0.231, z + side * 0.081, 0.006, 0.039, 0.143, '#718b94')
    }
  }
}
