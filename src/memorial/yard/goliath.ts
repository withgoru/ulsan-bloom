import type { Group } from 'three'
import { sheet } from '../../canvas.ts'
import { color, v } from '../../scene/mesh.ts'
import { Structure } from '../../scene/structure.ts'
import {
  assembly,
  fittings,
  coal,
  glass,
  handrail,
  iron,
  pipe,
  sides,
  signal,
  skin,
  steel,
  white,
} from '../steel.ts'

export const craneX = 1.79
export const gauge = 2.87
export const railTop = 0.586
const beamY = 4.586
const travel = 1.037
const hookLevel = 2.406
const upperSheave = 4.226

// Both hoists move together. Only the reeved cables change length. The
// block, slings, hooks and pulleys keep their proportions during travel.
export function moveLift(root: Group, t: number) {
  const dy = travel * t
  root.getObjectByName('lifted')!.position.y = dy
  root.getObjectByName('sheaves')!.position.y = dy
  root.getObjectByName('falls')!.scale.y = 1 - dy / (upperSheave - hookLevel - 0.063)
}
const gold = '#f4b939'

// The crane can travel along x. The two hoists are independent along z.
// Dimensions are scaled relative to the carrier, not surveyed yard dimensions.
function bogie(b: Structure, x: number, z: number, paint: string) {
  const y = railTop + 0.037
  b.box(x, y + 0.143, z, 0.674, 0.091, 0.225, paint)
  for (const s of sides) {
    const at = x + 0.17 * s
    b.box(at, y + 0.07, z, 0.31, 0.071, 0.172, iron)
    for (let i = -1; i <= 1; i++) {
      const w = at + i * 0.092
      b.pole(v(w, y, z - 0.072), v(w, y, z + 0.072), 0.044, 0.044, coal, 10)
      for (const side of sides) {
        const p = z + 0.075 * side
        b.ellipsoid(v(w, y, p), 0.028, 0.028, 0.012, color(steel), 7, 4)
      }
    }
    b.box(at, y + 0.13, z + 0.116, 0.142, 0.109, 0.071, white)
    b.box(x + 0.338 * s, y + 0.112, z, 0.044, 0.129, 0.201, gold)
  }
}

function nameplate(label: string, historic: boolean) {
  const c = sheet(1536, 140)
  c.fillStyle = historic ? '#203643' : '#fff7e8'
  c.font = 'bold 118px Arial, sans-serif'
  const text = label.split('').join(' ')
  c.translate(162, 0)
  c.scale(1212 / c.measureText(text).width, 1)
  c.fillText(text, 0, 112)
  return c.canvas
}

export function gantry(historic: boolean) {
  const b = new Structure(),
    trim = new Structure()
  const red = historic ? '#d7dddf' : '#c23c19'
  const light = historic ? '#f4f2e9' : '#eb5828'
  const dark = historic ? '#78929d' : '#78291d'
  const x = craneX
  for (const side of sides) {
    const z = gauge * side
    // Tapered fixed frame and the slimmer hinged support at the other end.
    for (const s of sides) {
      const foot = x + s * 0.992
      bogie(trim, foot, z, red)
      const section = (t: number) => {
        const r = 0.061 + (side > 0 ? 0.054 : 0.026) * t
        const w = side > 0 ? 0.102 + t * 0.032 : 0.079
        const h = railTop + 0.204 + 3.556 * t
        const m = foot + s * t * -0.903
        return [v(m - r, h, z - w), v(m + r, h, z - w), v(m + r, h, z + w), v(m - r, h, z + w)]
      }
      skin(b, section(0), section(1), [red, dark, light, red])
      for (const k of [0, 1, 2, 3])
        trim.pole(section(0)[k], section(1)[k], 0.008, 0.008, k % 2 ? dark : light, 4)
      for (const t of [0.213, 0.55, 0.787]) {
        const [a, d] = section(t)
        trim.box((a.x + d.x) / 2, a.y, z, d.x - a.x + 0.013, 0.021, 2 * (z - a.z) + 0.016, red)
      }
    }
    b.box(x, railTop + 0.282, z, 2.139, 0.142, 0.176, red)
    trim.box(x, railTop + 0.219, z, 2.255, 0.026, 0.259, dark)
    handrail(
      trim,
      v(x - 1.14, railTop + 0.371, z + side * 0.134),
      v(x + 1.14, railTop + 0.371, z + side * 0.134),
      0.055,
      gold,
      0.0035,
    )
    b.box(x, 4.264, z, 0.413, 0.2, 0.317, light)
    b.box(x, 4.329, z, 0.49, 0.066, 0.339, dark)
    b.box(x, beamY, z, 0.483, 0.514, 0.101, red)
    for (const n of sides) {
      b.box(x + n * 0.244, beamY, z, 0.043, 0.571, 0.154, light)
      b.box(x + n * 0.244, beamY + 0.321, z, 0.068, 0.079, 0.121, iron)
    }
    // Access ladder and landings follow one upright.
    const leg = (t: number, delta: number) =>
      v(x - 0.992 + t * 0.903 + delta, railTop + 0.204 + t * 3.556, z + side * 0.177)
    for (const n of sides) trim.pole(leg(0, 0.036 * n), leg(1, 0.036 * n), 0.004, 0.004, steel, 4)
    for (let k = 0; k < 84; k++) trim.pole(leg(k / 84, -0.036), leg(k / 84, 0.036), 0.003, 0.003, white, 3)
    for (const t of [0.29, 0.58, 0.87]) {
      const p = leg(t, 0.038)
      trim.box(p.x, p.y, p.z, 0.193, 0.015, 0.172, iron)
      handrail(
        trim,
        v(p.x - 0.098, p.y, p.z + side * 0.084),
        v(p.x + 0.098, p.y, p.z + side * 0.084),
        0.058,
        gold,
      )
    }
  }
  // Continuous box girder with flanges, maintenance walks and trolley rails.
  b.box(x, beamY, 0, 0.43, 0.459, 6.098, red)
  b.box(x, beamY + 0.225, 0, 0.494, 0.03, 6.154, light)
  b.box(x, beamY - 0.234, 0, 0.516, 0.034, 6.146, dark)
  for (const side of sides) {
    const face = x + side * 0.216
    b.box(x + side * 0.174, 4.844, 0, 0.035, 0.041, 6.109, iron)
    trim.box(face + side * 0.044, 4.398, 0, 0.103, 0.014, 6.06, red)
    handrail(
      trim,
      v(face + side * 0.092, 4.41, -3.027),
      v(face + side * 0.092, 4.41, 3.027),
      0.043,
      dark,
      0.0022,
    )
    handrail(trim, v(x + side * 0.236, 4.823, -3.042), v(x + side * 0.236, 4.823, 3.042), 0.047, white)
    for (let i = -12; i <= 12; i++) {
      if (Math.abs(i) < 7) continue
      trim.box(face, beamY, i * 0.231, 0.01, 0.445, 0.011, red)
      trim.box(face + side * 0.047, 4.366, i * 0.231, 0.096, 0.058, 0.016, dark)
    }
    for (let i = -4; i <= 4; i++) {
      trim.box(x + side * 0.231, 4.306, i * 0.64, 0.061, 0.067, 0.121, iron)
      trim.box(x + side * 0.245, 4.274, i * 0.64, 0.048, 0.016, 0.111, '#fbeabd')
    }
  }
  const falls = new Structure(),
    sheaves = new Structure()
  for (const z of [1.82, -1.82]) {
    const level = historic ? (z > 0 ? 2.084 : 2.589) : hookLevel
    b.box(x, 4.914, z, 0.656, 0.117, 0.502, dark)
    b.box(x, 5.023, z, 0.364, 0.136, 0.358, red)
    b.box(x, 5.108, z, 0.419, 0.035, 0.397, white)
    for (const s of sides) {
      b.box(x + 0.294 * s, 4.661, z, 0.056, 0.592, 0.295, red)
      b.box(x + 0.294 * s, 4.347, z, 0.088, 0.105, 0.326, iron)
      handrail(trim, v(x + 0.322 * s, 4.969, z - 0.243), v(x + 0.322 * s, 4.969, z + 0.243), 0.061, gold)
    }
    b.box(x, 4.256, z, 0.67, 0.113, 0.331, red)
    // Multiple falls run between the travelling trolley and the block.
    for (const s of sides) {
      for (let i = -2; i <= 2; i++) {
        const at = z + 0.019 * i
        falls.pole(
          v(x + 0.236 * s, 0, at),
          v(x + 0.143 * s, level + 0.063 - upperSheave, at),
          0.004,
          0.004,
          coal,
          3,
        )
      }
      sheaves.box(x + 0.131 * s, level, z, 0.093, 0.128, 0.19, iron)
      sheaves.pole(
        v(x + 0.195 * s, level, z + 0.076),
        v(x + 0.195 * s, level, z - 0.076),
        0.031,
        0.031,
        steel,
        8,
      )
    }
    sheaves.box(x, level, z, 0.344, 0.084, 0.154, gold)
    for (let j = -3; j <= 3; j++) {
      const m = x + j * 0.044
      sheaves.girder(
        [v(m - 0.012, level - 0.042, z + 0.08), v(m + 0.012, level + 0.042, z + 0.08)],
        v(0, 0, 1),
        0.008,
        0.019,
        coal,
      )
    }
    pipe(
      sheaves,
      0.021,
      coal,
      v(x, level, z),
      v(x, level - 0.081, z),
      v(x, level - 0.159, z - 0.052),
      v(x, level - 0.214, z),
      v(x, level - 0.186, z + 0.057),
      v(x, level - 0.129, z + 0.058),
    )
  }
  const cableSet = assembly(falls, 'falls')
  cableSet.position.y = upperSheave
  b.root.add(cableSet, assembly(sheaves, 'sheaves'))
  b.box(x - 0.071, 4.181, 1.82, 0.216, 0.135, 0.246, white)
  b.box(x - 0.071, 4.183, 1.82, 0.222, 0.079, 0.252, glass)
  trim.box(x - 0.16, 4.266, 1.82, 0.11, 0.021, 0.31, signal)
  trim.pole(v(x - 0.16, 5, 1.82), v(x - 0.16, 5.344, 1.82), 0.007, 0.006, steel, 6)
  trim.ellipsoid(v(x - 0.16, 5.344, 1.82), 0.014, 0.019, 0.014, color(light))
  b.root.add(fittings(trim))
  return b
}

export function goliath(historic = false) {
  const b = gantry(historic)
  const sign = nameplate(historic ? 'KOCKUMS' : 'HYUNDAI', historic)
  for (const side of sides) {
    const plate = b.panel(sign, craneX + side * 0.22, 4.616, 0, 2.956, 0.329, (side * Math.PI) / 2)
    plate.material.alphaTest = 0.38
  }
  return assembly(b, historic ? 'kockums' : 'goliath')
}
