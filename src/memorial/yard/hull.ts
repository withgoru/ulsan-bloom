import { CanvasTexture, DoubleSide, Float32BufferAttribute, MeshBasicMaterial, SRGBColorSpace } from 'three'
import { sheet, type Pen } from '../../canvas.ts'
import { clamp, random } from '../../world.ts'
import { color, v } from '../../scene/mesh.ts'
import type { Structure } from '../../scene/structure.ts'
import { profile, surface } from '../sculpt.ts'
import { coal, iron, sides, steel } from '../steel.ts'

// x runs from bow to transom. y = 0 is the loaded water plane in the sea view.
// Loft the half breadths at the keel, waterline and sheer independently. This
// keeps the bulb full below the hollow of the stem and draws in the stern.
const stations = [
  // station    keel    water   sheer   top
  [0, 0, 0, 0, 0.695],
  [0.009, 0.064, 0.082, 0.048, 0.692],
  [0.024, 0.096, 0.115, 0.113, 0.685],
  [0.061, 0.129, 0.149, 0.255, 0.673],
  [0.12, 0.311, 0.36, 0.47, 0.658],
  [0.204, 0.56, 0.624, 0.665, 0.648],
  [0.287, 0.676, 0.756, 0.759, 0.643],
  [0.335, 0.692, 0.765, 0.765, 0.642],
  [0.718, 0.692, 0.765, 0.765, 0.642],
  [0.8, 0.624, 0.73, 0.76, 0.642],
  [0.854, 0.407, 0.635, 0.736, 0.642],
  [0.93, 0.152, 0.326, 0.66, 0.642],
  [0.975, 0.067, 0.204, 0.589, 0.642],
  [1, 0.046, 0.167, 0.527, 0.642],
]
const stem = [
  [-0.29, -4.28],
  [-0.197, -4.483],
  [-0.058, -4.562],
  [0, -4.552],
  [0.057, -4.496],
  [0.101, -4.42],
  [0.177, -4.399],
  [0.313, -4.425],
  [0.54, -4.52],
  [0.695, -4.609],
]
export function shell(t: number, h: number, side: number) {
  const run = clamp((t - 0.84) / 0.16, 0, 1)
  const top = profile(stations, t, 4) - 0.104 * clamp((t - 0.981) * 600, 0, 1)
  const keel = -0.29 + 0.664 * run * run
  const y = keel + (top - keel) * h
  const forward = profile(stem, y, 1)
  const x = -4.609 + 9.163 * t + (forward + 4.609) * Math.pow(1 - t, 6)
  const low = profile(stations, t, 1),
    mid = profile(stations, t, 2),
    high = profile(stations, t, 3)
  // The bilge is a quarter ellipse. Its endpoints meet the vertical side
  // at the waterline and the flat bottom at the keel, without an overhang.
  const z =
    y <= 0
      ? low + (mid - low) * Math.sqrt(Math.max(0, 1 - (y / 0.29) ** 2))
      : mid + (high - mid) * Math.pow(y / top, 1.34)
  return v(x, y, side * z)
}

// The supplied mark spans 500 × 75. On the dark hull the letters are
// white, as in the carrier photo. The H and A have diagonal crossbar cuts.
function hdHyundai(c: Pen) {
  c.save()
  c.translate(1548, 30)
  // The two texture axes represent different lengths on the steel.
  const scale = 1.5
  c.scale(scale, (scale * (9.163 / c.canvas.width)) / (0.972 / c.canvas.height))
  c.fillStyle = '#00ad50'
  c.fill(new Path2D('M0 0H43.3L65 37.5 43.3 75H0L21.65 37.5Z'))
  c.fillStyle = '#00e600'
  c.fill(new Path2D('M0 0H43.3L65 37.5Z'))
  c.fillStyle = '#00803e'
  c.fill(new Path2D('M0 75L21.65 37.5 43.3 75Z'))
  c.fillStyle = '#f6f9ff'
  const h = 'M0 0H10.8V19H25.7L30.8 28V0H41.6V49H30.8V28H10.8V49H0Z'
  const d =
    'M0 0H18.6C34.3 0 41.8 9.1 41.8 24.5S33.7 49 18.6 49H0ZM10.8 8.6V40.4H18C27.5 40.4 31 34.7 31 24.5S27 8.6 18 8.6Z'
  const letter = (x: number, path: string) => {
    c.save()
    c.translate(x, 13)
    c.fill(new Path2D(path), 'evenodd')
    c.restore()
  }
  letter(83.8, h)
  letter(134.9, d)
  letter(195.4, h)
  letter(241.7, 'M0 0H12.4L23.5 21.3 34.6 0H47L28.9 31V49H18.1V31Z')
  letter(293.6, 'M0 0H10.7V29.6Q10.7 41 20.7 41T30.7 29.6V0H41.4V30C41.4 43 33.7 50 20.7 50S0 43 0 30Z')
  letter(344.3, 'M0 0H10.9L31.2 31V0H41.6V49H31L10.4 17.7V49H0Z')
  letter(395, d)
  letter(435.5, 'M0 49L19.3 0H29L48.6 49H37.1L34 40.6H20.5L15.5 32H30.9L24.1 13.7L10.9 49Z')
  letter(489.3, 'M0 0H10.7V49H0Z')
  c.restore()
}

// Painted directly into the shell's UVs, so the lettering foreshortens with
// the sides and never floats above the steel. No remote artwork or fonts.
function livery() {
  const c = sheet(3072, 384)
  const paint = c.createLinearGradient(0, 0, 0, 384)
  paint.addColorStop(0, '#353e52')
  paint.addColorStop(0.05, '#222c3e')
  paint.addColorStop(0.44, '#141d2c')
  paint.addColorStop(0.504, '#171f2c')
  paint.addColorStop(0.506, '#691821')
  paint.addColorStop(0.633, '#8a2424')
  paint.addColorStop(0.651, '#671e22')
  paint.addColorStop(1, '#48151d')
  c.fillStyle = paint
  c.fillRect(0, 0, 3072, 384)
  const rand = random(5915)
  for (let row = 0; row < 11; row++) {
    const y = 37 * row
    for (let x = -60 * (row % 2); x < 3072; x += 135) {
      c.fillStyle = 'rgba(255,247,223,' + 0.018 * rand() + ')'
      c.fillRect(x, y, 134, 36)
    }
  }
  for (let i = 0; i < 1550; i++) {
    const x = rand() * 3072,
      y = rand() * 384
    c.fillStyle = i % 2 ? '#bf91650a' : '#06101c18'
    c.fillRect(x, y, 1 + rand() * 2.5, rand() * 36)
  }
  // Redraw the two hull markings from the supplied broadside photograph.
  c.save()
  c.translate(1240, 33)
  c.scale(1.27, 1.08)
  c.fillStyle = '#e7ecf5'
  c.fill(
    new Path2D(
      'M21 0Q40 -3 40 18Q40 34 26 41Q42 40 40 55L36 69L31 61Q39 42 18 44Q29 33 30 20Q31 5 21 0M6 6L14 6Q18 7 18 15V55L11 59V13Q11 7 6 6M0 62Q10 53 20 59L31 97L40 62Q49 58 54 62Q49 63 46 73L34 119H30L18 72L12 68L19 112L16 118L12 115L3 65Z',
    ),
  )
  c.restore()
  hdHyundai(c)
  c.fillStyle = '#ced8dc'
  for (const x of [345, 1494, 2733])
    for (let i = 0; i < 15; i++) c.fillRect(x, 153 + i * 7, i % 5 ? 3 : 9, 1.14)
  c.strokeStyle = '#e5dcbf'
  c.lineWidth = 1.5
  c.beginPath()
  c.arc(1516, 199, 8, 0, Math.PI * 2)
  c.moveTo(1499, 199)
  c.lineTo(1533, 199)
  c.stroke()
  const map = new CanvasTexture(c.canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return new MeshBasicMaterial({ map, vertexColors: true, side: DoubleSide })
}

export function hull(b: Structure) {
  const mat = livery()
  mat.userData.smoothShell = true
  const sections = 176
  for (const side of sides) {
    const m = surface(
      sections,
      28,
      mat,
      (u, t) => shell(u, 1 - t, side),
      (p, u) => [side > 0 ? u : 1 - u, (p.y + 0.29) / 0.972],
    )
    const position = m.geometry.getAttribute('position')
    const tone = []
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i)
      const sun = clamp(1 - 0.276 * Math.max(-2.1 - x, 0) - 0.16 * Math.max(x - 3.22, 0), 0.34, 1)
      const f = sun * (0.88 + 0.14 * y) * (side > 0 ? 1 : 0.88)
      tone.push(f, f, f)
    }
    m.geometry.setAttribute('color', new Float32BufferAttribute(tone, 3))
    b.root.add(m)
  }
  for (let i = 0; i < sections; i++) {
    const at = (side: number, end: number, h: number) => shell((i + end) / sections, h, side)
    for (const h of [0, 1])
      b.quad(at(-1, 0, h), at(1, 0, h), at(1, 1, h), at(-1, 1, h), color(h ? '#485464' : '#511922'))
    for (const side of sides) {
      const a = at(side, 0, 1),
        c = at(side, 1, 1)
      if (a.x < -2.62 || a.x > 2.84) {
        b.pole(a, c, 0.008, 0.008, coal, 4)
        if (i % 2 === 0) b.pole(a, a.clone().add(v(0, 0.043, 0)), 0.003, 0.003, steel, 3)
        b.pole(a.add(v(0, 0.043, 0)), c.add(v(0, 0.043, 0)), 0.002, 0.002, iron, 4)
      }
    }
  }
  b.quad(shell(1, 0, -1), shell(1, 0, 1), shell(1, 1, 1), shell(1, 1, -1), color(coal))
  // Twin skegs run into two bronze screws and spade rudders. Only the
  // upper stocks break the waterline. The blades are visible on the blocks.
  for (const side of sides) {
    const z = side * 0.312
    b.box(4.38, 0.014, z, 0.102, 0.467, 0.029, '#45121b')
    b.pole(v(4.367, 0.083, z), v(4.367, 0.466, z), 0.024, 0.021, '#42121a', 10)
    b.pole(v(3.322, 0.016, z), v(4.079, -0.101, z), 0.123, 0.038, '#762323', 14)
    b.pole(v(3.56, 0.291, z), v(3.858, -0.07, z), 0.048, 0.039, '#751a1e', 10)
    b.pole(v(3.997, -0.101, z), v(4.119, -0.101, z), 0.044, 0.021, '#ba8451', 11)
    for (let i = 0; i < 5; i++) {
      const blade = (r: number, d: number, offset: number) => {
        const a = (i * 2 * Math.PI) / 5 + side * d
        return v(4.057 + offset, -0.101 + r * Math.sin(a), z + r * Math.cos(a))
      }
      const leading = blade(0.162, 0.312, -0.014),
        trailing = blade(0.134, 0.779, 0.026)
      b.quad(
        blade(0.021, -0.178, -0.012),
        leading,
        trailing,
        blade(0.038, 0.601, 0.021),
        color('#996738'),
        color('#ddad60'),
      )
      b.quad(
        leading,
        blade(0.179, 0.467, -0.003),
        blade(0.168, 0.693, 0.018),
        trailing,
        color('#b88742'),
        color('#e0b06d'),
      )
    }
  }
}
