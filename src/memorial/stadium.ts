import { type Vector3 } from 'three'
import { color, v } from '../scene/mesh.ts'
import { type Structure } from '../scene/structure.ts'
import { random } from '../world.ts'
import { westStand } from './westStand.ts'
import { bays, outside, quarter, rim, section } from './stadiumPlan.ts'
import { concreteFrame, southEntrance } from './grandstand.ts'

const steel = '#eaf1f6',
  concrete = '#a7afb3',
  shadow = '#263744'
const white = '#f7fbff'
const ground = 0.085

function pitch(b: Structure) {
  const line = (x: number, z: number, w: number, d: number) =>
    b.quad(
      v(x - w / 2, 0.114, z - d / 2),
      v(x + w / 2, 0.114, z - d / 2),
      v(x + w / 2, 0.114, z + d / 2),
      v(x - w / 2, 0.114, z + d / 2),
      color(white),
    )
  function circle(x: number, z: number, r: number, start = 0, end = Math.PI * 2) {
    const point = (theta: number, d: number) => v(x + d * Math.cos(theta), 0.114, z + d * Math.sin(theta))
    const count = Math.ceil((end - start) * 6)
    for (let j = 0; j < count; j++) {
      const a = start + ((end - start) * j) / count,
        c = start + ((end - start) * (j + 1)) / count
      b.quad(point(a, r - 0.007), point(c, r - 0.007), point(c, r + 0.007), point(a, r + 0.007), color(white))
    }
  }
  b.box(0, 0.091, 0, 5.34, 0.02, 3.69, '#34743e')
  for (let j = 0; j < 16; j++) {
    const x = (j - 8) * 0.2975
    b.quad(
      v(x, 0.109, -1.58),
      v(x + 0.298, 0.109, -1.58),
      v(x + 0.298, 0.109, 1.58),
      v(x, 0.109, 1.58),
      color(j % 2 ? '#68ad43' : '#5a9e3d'),
    )
  }
  line(0, 0, 0.014, 3.02)
  line(0, 0, 0.029, 0.029)
  circle(0, 0, 0.403)
  for (const s of [-1, 1]) {
    line(0, s * 1.5, 4.644, 0.017)
    line(s * 2.318, 0, 0.017, 3.02)
    line(s * 1.832, 0, 0.032, 0.032)
    const arc = s > 0 ? Math.PI : 0
    circle(s * 1.832, 0, 0.403, arc - 0.925, arc + 0.925)
    for (const [w, h] of [
      [0.73, 0.89],
      [0.242, 0.406],
    ]) {
      line(s * (2.318 - w), 0, 0.015, h * 2)
      for (const side of [-1, 1]) line(s * (2.318 - w / 2), side * h, w, 0.015)
    }
    for (const k of [-1, 1]) {
      const a = arc - (k * s * Math.PI) / 2
      circle(s * 2.318, k * 1.5, 0.066, Math.min(a, arc), Math.max(a, arc))
      b.pole(v(s * 2.318, 0.11, k * 0.165), v(s * 2.318, 0.23, k * 0.165), 0.01, 0.01, white, 4)
      b.pole(v(s * 2.318, 0.23, k * 0.165), v(s * 2.423, 0.11, k * 0.165), 0.006, 0.006, steel, 4)
    }
    b.pole(v(s * 2.318, 0.23, -0.168), v(s * 2.318, 0.23, 0.168), 0.01, 0.01, white, 4)
    for (let k = -4; k <= 4; k++)
      b.pole(v(s * 2.318, 0.23, k * 0.04), v(s * 2.423, 0.11, k * 0.04), 0.002, 0.002, steel, 3)
  }
}

// The inside is open all the way down to the grass. Two stepped banks of
// seats are divided by a dark concourse, radial stairs and access tunnels.
function stands(b: Structure) {
  const rand = random(173)
  for (let i = 0; i < bays; i++) {
    const ring = (t: number, f: number, y: number) =>
      section(t, 2.68 + 1.96 * f, 1.83 + 1.96 * f, 0.39 + 1.28 * f, y)
    const strip = (
      lo: number,
      hi: number,
      h: number,
      k: number,
      shade: string,
      top: string,
      from = i,
      to = i + 1,
    ) => {
      b.quad(ring(from, lo, h), ring(to, lo, h), ring(to, hi, k), ring(from, hi, k), color(shade), color(top))
    }
    strip(-0.018, -0.018, 0.073, 0.19, '#182c45', i % 4 === 1 ? '#e5f0ed' : '#09519c')
    strip(-0.018, 0.04, 0.19, 0.19, '#88939d', '#bec7c5')
    strip(0.448, 0.535, 0.747, 0.747, concrete, shadow)
    strip(0.535, 0.535, 0.747, 0.877, '#1c3146', '#344257')
    strip(0.535, 0.55, 0.877, 0.877, '#d0dfeb', '#f2f3e9')
    for (let j = 0; j < 26; j++) {
      const upper = j >= 12
      const f = upper ? 0.55 + (j - 12) * 0.032 : 0.04 + j * 0.034
      const y = upper ? 0.877 + (j - 12) * 0.046 : 0.19 + j * 0.0464
      const high = y + (upper ? 0.046 : 0.0464)
      const stair = i % 2 === 0
      const tunnel = stair && ((j >= 12 && j < 15) || (j >= 7 && j < 10))
      const shade = upper ? '#0a53ae' : '#167ad2'
      const seat = rand() < 0.28 ? '#3373bc' : shade
      const step = tunnel ? 0.35 : stair ? 0.122 : 0
      const back = f + (upper ? 0.032 : 0.034)
      strip(f, f, y - 0.001, high, '#10316c', seat, i + step)
      strip(f, back, high, high, seat, '#174a8a', i + step)
      if (stair)
        strip(f, back, y, high, tunnel ? '#142337' : '#9eaab1', tunnel ? '#192531' : '#bbc7ca', i, i + step)
    }
    strip(1.003, 1.003, 1.505, 1.665, '#1c344a', '#406487')
    strip(0.996, 1.025, 1.665, 1.67, steel, steel)
  }
  pitch(b)
}

// Seats spell out the city on the long stand facing the entrance.
function citySeats(b: Structure) {
  const font = [
    '10001 10000 01111 01110 10001',
    '10001 10000 10000 10001 11001',
    '10001 10000 10000 10001 11001',
    '10001 10000 01110 11111 10101',
    '10001 10000 00001 10001 10011',
    '10001 10000 00001 10001 10011',
    '01110 11111 11110 10001 10001',
  ]
  for (let row = 0; row < 7; row++)
    for (let c = 0; c < 29; c++) {
      if (font[row][c] !== '1') continue
      const x = (14 - c) * 0.124
      const y = 1.482 - row * 0.064
      const z = 1.83 + 1.96 * (0.55 + ((y - 0.877) * 0.032) / 0.046) - 0.069
      b.quad(
        v(x - 0.061, y, z),
        v(x + 0.061, y, z),
        v(x + 0.061, y - 0.061, z - 0.084),
        v(x - 0.061, y - 0.061, z - 0.084),
        color('#98d4ff'),
        color('#4292d9'),
      )
    }
}

function concourse(b: Structure) {
  // Open concrete galleries and dark recesses sit behind the white frames.
  for (let i = 0; i < bays; i++) {
    const panel = (d: number, y: number, e: number, z: number, c: string, t = c, l = i, r = i + 1) =>
      b.quad(outside(l, d, y), outside(r, d, y), outside(r, e, z), outside(l, e, z), color(c), color(t))
    const centre = v(0, ground, 0)
    b.quad(
      outside(i, -0.54, ground),
      outside(i + 1, -0.54, ground),
      centre,
      centre,
      color('#bec4c8'),
      color('#656b75'),
    )
    panel(-0.54, 0.014, -0.54, ground, '#707783', '#e3e4de')
    panel(-0.51, 0.087, -0.47, 0.087, '#d3d8db')
    panel(-0.34, 0.088, -0.22, 0.088, '#adb9c6', '#b2bcc6')
    panel(-0.18, 0.089, 0.32, 0.089, '#a8b1bb', '#393d43')
    panel(0.32, 0.089, 1.12, 0.089, '#393d43', shadow)
    concreteFrame(b, i)
  }
  southEntrance(b)
  westStand(b)
}

function spar(b: Structure, i: number) {
  const point = (d: number, y: number) => outside(i, d, y)
  const axis = outside(i + 0.01, 0, 0)
    .sub(outside(i - 0.01, 0, 0))
    .normalize()
  const low = point(-0.012, 1.506),
    tip = point(-0.26, 2.362)
  b.girder([low, point(-0.095, 1.945)], axis, 0.039, 0.083, steel)
  b.pole(point(-0.095, 1.94), tip, 0.036, 0.017, white, 6)
  const stay = point(-0.391, 1.437)
  b.pole(low, stay, 0.016, 0.011, steel, 5)
  b.pole(stay, tip, 0.0032, 0.0027, '#616875', 4)
  b.pole(stay, point(0.711, 0.914), 0.005, 0.006, '#394455', 4)
  b.pole(stay, outside(i + 1, -0.391, 1.437), 0.0035, 0.0035, '#525966', 4)
  b.pole(point(-0.397, 1.424), point(-0.385, 1.455), 0.018, 0.012, steel, 5)
  b.pole(tip, rim(i, 2.127), 0.009, 0.008, '#a0b1bf', 4)
  b.pole(tip, point(0.514, 2.031), 0.014, 0.011, '#a5b5c0', 4)
  b.pole(point(-0.25, 2.35), point(-0.28, 2.41), 0.021, 0.018, '#82939c', 5)
  b.pole(low, point(-0.119, 1.51), 0.031, 0.026, white, 6)
}

function canopy(b: Structure) {
  for (let i = 0; i < bays; i++) {
    const edge = (t: number) => outside(t, 0, 1.987)
    const a = edge(i),
      d = edge(i + 1),
      r = rim(i, 2.118),
      s = rim(i + 1, 2.118)
    const bay = i % quarter
    const corner = Math.floor(i / quarter) % 2 ? bay >= 5 && bay < 11 : bay >= 7 && bay < 13
    const mid = (x: Vector3, y: Vector3) => x.clone().lerp(y, corner ? 0.64 : 0.78)
    const ra = mid(a, r),
      rb = mid(d, s)
    b.quad(a, d, rb, ra, color(i % 2 ? '#dde4ed' : '#e6eaf0'), color('#fafbfc'))
    b.quad(ra, rb, s, r, color(corner ? '#60737f' : '#e9edf2'), color(corner ? '#9caab2' : '#f2f6f8'))
    const lower = (q: Vector3) => v(q.x, q.y - 0.049, q.z)
    b.quad(a, d, lower(d), lower(a), color('#9da9b2'), color('#677987'))
    b.quad(r, s, lower(s), lower(r), color('#cdd2d3'), color('#435875'))
    b.quad(lower(a), lower(d), lower(s), lower(r), color('#51606e'), color('#354553'))
    b.pole(a, r, 0.022, corner ? 0.022 : 0.014, white, 5)
    b.pole(lower(a), lower(r), 0.032, 0.019, '#536172', 4)
    // The dark soffit and open web sit behind the bright perimeter masts.
    const chord = outside(i, 0.084, 1.804)
    b.pole(chord, lower(r), 0.009, 0.007, '#303d4a', 4)
    for (let k = 0; k < 3; k++) {
      const web = chord.clone().lerp(lower(r), (k + 0.5) / 3)
      for (const t of [k, k + 1]) b.pole(lower(a).lerp(lower(r), t / 3), web, 0.006, 0.006, '#536272', 3)
    }
    b.pole(lower(r), lower(s), 0.018, 0.018, shadow, 4)
    b.pole(a, d, 0.021, 0.021, steel, 4)
    b.pole(r, s, 0.019, 0.019, steel, 4)
    if (i >= 8 && i < 64) {
      // Leave the upper deck open at the ends and below the west roof.
      b.quad(
        outside(i, 0.301, 1.503),
        outside(i + 1, 0.301, 1.503),
        outside(i + 1, 0.301, 1.68),
        outside(i, 0.301, 1.68),
        color('#182737'),
        color('#142634'),
      )
      b.pole(outside(i, 0.142, 1.641), outside(i + 1, 0.142, 1.641), 0.012, 0.012, concrete, 5)
      b.pole(outside(i, 0.167, 1.642), outside(i, 0.084, 1.957), 0.011, 0.011, '#697983', 5)
      spar(b, i)
      continue
    }
    b.quad(
      outside(i, 0.139, 1.509),
      outside(i + 1, 0.139, 1.509),
      outside(i + 1, 0.134, 1.638),
      outside(i, 0.134, 1.638),
      color('#193f69'),
      color('#2868ac'),
    )
    const top = outside(i, 0.009, 1.948),
      foot = outside(i, 0.134, 1.634)
    b.quad(
      foot,
      outside(i + 1, 0.134, 1.634),
      outside(i + 1, 0.009, 1.948),
      top,
      color('#c0d1dc'),
      color(white),
    )
    b.pole(foot, top, 0.017, 0.023, steel, 4)
    b.pole(top, outside(i + 1, 0.134, 1.634), 0.006, 0.006, '#bdcbd4', 4)
    spar(b, i)
  }
}

export function bigCrown(b: Structure) {
  concourse(b)
  stands(b)
  citySeats(b)
  canopy(b)
}
