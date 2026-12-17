import {
  BackSide,
  CanvasTexture,
  CylinderGeometry,
  Mesh,
  MeshBasicMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'
import { sheet } from '../canvas.ts'
import { Batch, color, tau, v } from '../scene/mesh.ts'
import { Structure } from '../scene/structure.ts'
import { random } from '../world.ts'
import { bays, outside } from './stadiumPlan.ts'

// A low skyline behind the miniature. The mountains and windows are painted
// from a fixed seed so switching on the lights keeps the city in place.
export function skyline(dusk: boolean) {
  const rand = random(2707)
  const c = sheet(4096, 640)
  const sky = c.createLinearGradient(0, 0, 0, 545)
  const palette = dusk
    ? ['#18253e', '#704764', '#ff9a67', '#fd5a40']
    : ['#79a8ca', '#acd5ed', '#ddeaf1', '#f2eeeb']
  ;[0, 0.5, 0.743, 0.854].forEach((s, i) => sky.addColorStop(s, palette[i]))
  c.fillStyle = sky
  c.fillRect(0, 0, 4096, 640)
  for (let i = 0; i < 88; i++) {
    const x = rand() * 4096,
      y = 210 + rand() * 270
    c.save()
    c.translate(x, y)
    c.scale(11 + rand() * 19, 1)
    const tint = c.createRadialGradient(0, 0, 0, 0, 0, 12)
    tint.addColorStop(0, dusk ? '#59446550' : '#fffce67d')
    tint.addColorStop(1, '#fff0')
    c.fillStyle = tint
    c.fillRect(-12, -12, 24, 24)
    c.restore()
  }
  for (let j = 0; j < 4; j++) {
    c.fillStyle = (
      dusk ? ['#6e4555', '#533846', '#343044', '#212639'] : ['#a7c0d4', '#98b0c3', '#7e96a7', '#678691']
    )[j]
    c.beginPath()
    c.moveTo(0, 640)
    for (let i = 0; i <= 4096; i++) {
      const t = (i * tau) / 4096
      const y =
        505 +
        19 * j +
        Math.sin(9 * t + j) * 18 +
        Math.sin(22 * t + j * 5) * 10 +
        Math.cos(48 * t - j) * 5 +
        Math.sin(103 * t) * 1.74
      c.lineTo(i, y + rand() * 2)
    }
    c.lineTo(4096, 640)
    c.fill()
  }
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 181; i++) {
      const x = Math.round(rand() * 4096),
        w = 9 + Math.floor(rand() * 5) * 4,
        h = 10 + Math.round(rand() * 42),
        y = 585 + j * 19 - h
      c.fillStyle = (dusk ? ['#2a2a39', '#232535', '#1e202a'] : ['#c9d1de', '#bac5cf', '#a7b4bf'])[j]
      c.fillRect(x, y, w, 128)
      c.fillRect(x + 3, y - 3, w * 0.61, 4)
      c.fillStyle = dusk ? '#181d2c' : '#778fa5'
      c.fillRect(x + w * 0.77, y, w * 0.23, 128)
      for (let u = 2; u < w - 1; u += 4)
        for (let k = 4; k < h + 5; k += 4) {
          const a = rand()
          c.fillStyle = dusk
            ? a > 0.86
              ? '#ffd590'
              : a > 0.68
                ? '#938578'
                : '#151d26'
            : a > 0.3
              ? '#677d90'
              : '#9cabbc'
          c.fillRect(x + u, y + k, 2.36, 1.57)
        }
    }
  }
  const foothills = c.createLinearGradient(0, 536, 0, 614)
  foothills.addColorStop(0, dusk ? '#151c2a00' : '#a0b4c200')
  foothills.addColorStop(0.75, dusk ? '#202c40' : '#aec2cc')
  foothills.addColorStop(1, dusk ? '#253047' : '#bdcbd1')
  c.fillStyle = foothills
  c.fillRect(0, 536, 4096, 104)
  const map = new CanvasTexture(c.canvas)
  map.colorSpace = SRGBColorSpace
  map.wrapS = RepeatWrapping
  map.repeat.x = 2
  return map
}
export function panorama() {
  const mesh = new Mesh(
    new CylinderGeometry(53, 53, 26.1, 96, 1, true),
    new MeshBasicMaterial({ side: BackSide, fog: false, map: skyline(false) }),
  )
  mesh.position.y = 11.74
  return mesh
}

export function plaza() {
  const b = new Structure(),
    branches = new Batch(),
    leaves = new Batch(),
    rand = random(842)
  const strip = (i: number, d: number, e: number, y: number, paint: string, to = paint) =>
    b.quad(
      outside(i, d, y),
      outside(i + 1, d, y),
      outside(i + 1, e, y),
      outside(i, e, y),
      color(paint),
      color(to),
    )
  for (let i = 0; i < bays; i++) {
    strip(i, -0.02, -0.565, 0.034, '#576370', '#b7bfcc')
    strip(i, -0.565, -0.82, 0.034, '#9ea8b2', '#d3d3cc')
    strip(i, -0.82, -1.46, 0.034, '#c2c6c8', '#b7bcb6')
    strip(i, -1.46, -1.52, 0.034, '#717d8a')
    strip(i, -1.52, -2, 0.035, '#8f9fab')
    strip(i, -2, -2.07, 0.035, '#ced0c7')
    strip(i, -2.07, -2.926, 0.035, '#616e78')
    strip(i, -2.926, -3.06, 0.035, '#e7dfce')
    strip(i, -3.06, -8, 0.021, '#658057', '#506646')
    strip(i, -8, -51, 0, '#526745', '#223843')
    b.quad(
      outside(i, -2.48, 0.04),
      outside(i + 0.4, -2.48, 0.04),
      outside(i + 0.4, -2.51, 0.04),
      outside(i, -2.51, 0.04),
      color('#efe7d6'),
    )
    for (let j = 0; j < 8; j++) {
      const p = outside(i + rand(), -3.45 - rand() * 14.2, 0)
      if (Math.abs(p.x) < (p.z > 0 ? 2.66 : 3.78) || (p.x < 0 && Math.abs(p.z) < 3.7)) continue
      const h = (0.65 + rand() * 0.84) * (Math.abs(p.x) < 6 && p.z > 0 ? 0.68 : 1.05)
      const fork = v(p.x + 0.03, h * 0.59, p.z)
      branches.pole(p, fork, 0.037, 0.019, '#5a4d3a', 5)
      const tint = rand() > 0.27 ? '#75984f' : '#547658'
      for (let k = 0; k < 5; k++) {
        const a = k * 2.41 + p.x
        const w = h * (0.24 + rand() * 0.15)
        const end = v(p.x + Math.cos(a) * w * 0.81, h * (0.51 + k * 0.092), p.z + Math.sin(a) * w * 0.81)
        branches.pole(fork, end, 0.016, 0.008, '#64584a', 4)
        const tone = color(tint, 0.74 + k * 0.135 + rand() * 0.27)
        for (const delta of [0, 1.56])
          leaves.card(
            end.x,
            end.y - w * 0.48,
            end.z,
            w * 2.4,
            w * 1.48,
            a + delta,
            8 + (k % 3),
            tone,
            w * 0.5,
          )
      }
      branches.ellipsoid(v(p.x + 0.14, 0.025, p.z - 0.21), 0.45, 0.014, 0.53, color('#395433'), 7, 2)
    }
  }
  // The blue apron and paving outside the south turnstiles.
  b.box(-8.82, 0.046, 0, 6.21, 0.019, 7.12, '#847e77')
  b.box(-6.286, 0.061, 0, 1.15, 0.017, 7.12, '#507998')
  for (const x of [-6.89, -6.96, -7.02]) b.box(x, 0.06, 0, 0.023, 0.005, 7.12, '#d9d1ba')
  for (let i = -3; i <= 3; i++) {
    const z = i * 0.977
    b.box(-8.31, 0.059, z, 2.51, 0.003, 0.012, '#716f6a')
  }
  // Football-shaped bollards on the blue pedestrian apron.
  for (let i = 0; i < 5; i++) {
    const z = -1.04 + 0.255 * i
    const point = (y: number) => v(-6.46, y, z)
    b.pole(point(0.07), point(0.117), 0.018, 0.029, '#253340', 8)
    b.pole(point(0.102), point(0.117), 0.03, 0.042, '#c8c7bd', 10)
    b.pole(point(0.117), point(0.126), 0.042, 0.044, '#f4f2e9', 10)
    b.pole(point(0.126), point(0.128), 0.044, 0.041, '#f2f1e8', 10)
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5
      b.ellipsoid(
        v(-6.46 + 0.037 * Math.sin(a), 0.115, z + 0.037 * Math.cos(a)),
        0.008,
        0.008,
        0.008,
        color('#152638'),
        5,
        3,
      )
    }
  }
  b.box(0, 0.034, -8.95, 7.43, 0.044, 7.98, '#b5b1a7')
  b.box(0, 0.055, -9.92, 7.43, 0.009, 1.98, '#c49a81')
  for (const side of [-1, 1]) {
    b.box(side * 1.79, 0.059, -7.124, 0.018, 0.003, 3.55, '#877d74')
    b.box(side * 2.33, 0.059, -6.61, 0.028, 0.004, 2.47, '#e4b953')
  }
  b.box(0, 0.059, -7.74, 7.43, 0.003, 0.021, '#86847e')
  b.box(0, 0.06, -8.48, 7.43, 0.004, 0.018, '#86847e')
  b.box(0, 0.035, 10, 4.91, 0.035, 5.3, '#b79583')
  for (let k = -4; k <= 4; k++) b.box(k * 0.58, 0.057, 10, 0.025, 0.005, 5.29, '#d4b598')
  for (let j = 0; j < 10; j++) b.box(0, 0.057, 7.37 + j * 0.58, 4.9, 0.005, 0.025, '#d4b598')
  for (const x of [-1, 1])
    for (let j = 0; j < 9; j++) b.box(x * 0.54 * j * 0.23, 0.047, 6.97, 0.078, 0.01, 0.61, '#e2ddd0')
  // The football monument and its three bronze arms mark the forecourt.
  b.pole(v(0, 0.055, 9.4), v(0, 0.14, 9.4), 0.47, 0.428, '#5b544e', 24)
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3
    b.pole(
      v(0.43 * Math.sin(a), 0.094, 9.4 + 0.43 * Math.cos(a)),
      v(0.061 * Math.sin(a), 0.505, 9.4 + 0.061 * Math.cos(a)),
      0.062,
      0.048,
      '#ac8347',
      4,
    )
  }
  b.ellipsoid(v(0, 0.621, 9.4), 0.173, 0.173, 0.173, color('#70636b'), 10, 7)
  b.pole(v(-0.033, 0.768, 9.4), v(0.11, 1.003, 9.4), 0.052, 0.015, '#dfb763', 4)
  b.pole(v(0.054, 0.796, 9.4), v(-0.073, 0.969, 9.4), 0.044, 0.013, '#af813b', 4)
  return { paving: b, branches, leaves }
}
