import { sheet } from '../canvas.ts'
import { color, v } from '../scene/mesh.ts'
import type { Structure } from '../scene/structure.ts'
import { random } from '../world.ts'

const floor = 0.085
const stone = '#e0dfd9'
const frame = '#a6b4ae'
const glazing = '#325554'

// Looking at the W stand from the forecourt, positive X is to the left.
// Keep the lobby out in front of the lower trusses and the lift shafts
// clear of the upper seats. Both towers run from the paving to the mast tips.
export function westStand(b: Structure) {
  const rand = random(719)
  const face = (x: number, y: number, z: number, w: number, h: number, tint: string, top = tint, d = 1) =>
    b.quad(
      v(x - w / 2, y, z),
      v(x + w / 2, y, z),
      v(x + w / 2, y + h, z),
      v(x - w / 2, y + h, z),
      color(tint, d),
      color(top, d),
    )
  const glazingGrid = (
    x: number,
    z: number,
    w: number,
    h: number,
    cols: number,
    rows: number,
    lift = false,
  ) => {
    const dx = w / cols,
      dy = h / rows
    face(x, floor, z, w, h, frame)
    const seam = lift ? 0.008 : 0.011
    for (let col = 0; col < cols; col++) {
      const cx = x - w / 2 + dx * (col + 0.5)
      for (let row = 0; row < rows; row++) {
        // The upper panes catch the sky. The ground floor reflects trees.
        const light = lift ? 0.97 + row * 0.042 : 1.13 - 0.064 * row
        const tint = lift ? '#487371' : row < 3 ? '#36533f' : '#193936'
        const upper = lift ? '#679397' : row < 3 ? '#213c35' : '#365552'
        face(
          cx,
          floor + row * dy + seam * 0.5,
          z - 0.004,
          dx - seam,
          dy - seam,
          tint,
          upper,
          light * (0.85 + rand() * 0.3),
        )
        if ((col + row) % 5 === 1)
          face(cx - dx * 0.27, floor + row * dy + seam, z - 0.006, 0.006, dy - seam * 2, '#59766e')
      }
    }
  }
  function pier(x: number, w: number, top: number, z: number, depth: number, cols: number, rows: number) {
    const h = top - floor
    b.box(x, floor + h * 0.5, z + depth / 2, w, h, depth, stone)
    face(x, floor, z - 0.002, w, h, '#c4c3bb', '#d9d9d4')
    for (let i = 1; i < cols; i++) face(x - w / 2 + (i * w) / cols, floor, z - 0.005, 0.005, h, '#a0a39f')
    for (let i = 1; i < rows; i++) {
      const y = floor + (i * h) / rows
      face(x, y, z - 0.005, w, 0.005, '#acafa9')
      for (const s of [-1, 1]) {
        const px = x + s * (w / 2 + 0.002)
        b.quad(
          v(px, y, z),
          v(px, y, z + depth),
          v(px, y + 0.005, z + depth),
          v(px, y + 0.005, z),
          color('#999f9c'),
        )
      }
    }
    b.box(x, top + 0.009, z + depth / 2, w + 0.013, 0.018, depth + 0.012, '#b9c0bf')
    b.box(x, top + 0.023, z + depth / 2, w - 0.048, 0.012, depth - 0.045, '#899295')
    // Paired wall sconces on each of the stone piers.
    for (const s of [-1, 1]) {
      b.box(x + 0.047 * s, 0.324, z - 0.021, 0.021, 0.03, 0.038, '#353f47')
      b.box(x + 0.047 * s, 0.329, z - 0.043, 0.037, 0.024, 0.021, '#eef2ec')
    }
  }
  b.box(0, 0.486, -4.294, 5.72, 0.795, 0.68, glazing)
  glazingGrid(0, -4.644, 5.72, 0.786, 50, 7)
  b.box(0, 0.908, -4.317, 5.766, 0.079, 0.7, '#e0e3dd')
  b.box(0, 0.958, -4.312, 5.77, 0.027, 0.731, frame)
  for (const s of [-1, 1]) {
    const x = 2.035 * s
    pier(x, 0.714, 2.407, -4.964, 0.839, 6, 15)
    // Green-glass elevator shafts flank the limestone faces and wrap the
    // outward corner, so the same detail is visible in the aerial view.
    glazingGrid(x + s * 0.265, -4.976, 0.163, 2.318, 2, 15, true)
    const outer = x + s * 0.361
    for (let j = 0; j < 15; j++) {
      const low = floor + j * 0.1546
      b.quad(
        v(outer, low, -4.954),
        v(outer, low, -4.72),
        v(outer, low + 0.148, -4.72),
        v(outer, low + 0.148, -4.954),
        color('#3c5c58'),
        color('#4a777c'),
      )
    }
    b.box(outer, 1.236, -4.726, 0.024, 2.286, 0.023, frame)
    b.box(x, 2.444, -4.538, 0.512, 0.034, 0.532, concreteRoof)
    for (let j = 0; j < 3; j++) b.box(x, 2.465, -4.54 + j * 0.071, 0.42, 0.023, 0.035, '#7c8c97')
    pier(s * 0.696, 0.391, 1.182, -4.878, 0.785, 3, 7)
    // Glazed return of the two lower wings.
    for (let col = 0; col < 6; col++)
      for (let row = 0; row < 7; row++) {
        const z = -4.637 + col * 0.113,
          y = floor + 0.113 * row
        b.quad(
          v(2.864 * s, y, z),
          v(2.864 * s, y, z + 0.105),
          v(2.864 * s, y + 0.105, z + 0.105),
          v(2.864 * s, y + 0.105, z),
          color('#214043'),
          color('#365655'),
        )
      }
    b.box(2.651 * s, 0.836, -4.623, 0.438, 0.024, 0.079, steelTrim)
    for (const y of [0.458, 0.795]) {
      const x = 3.24 * s
      b.pole(v(x - 0.21, y - 0.34, -4.12), v(x + 0.21, y, -4.12), 0.052, 0.052, '#929fa6', 4)
      b.pole(v(x - 0.21, y - 0.224, -4.156), v(x + 0.21, y + 0.112, -4.156), 0.012, 0.012, '#e5ae43', 5)
    }
  }
  for (let k = -1; k <= 1; k++) {
    const x = k * 1.273
    face(x, 0.087, -4.659, 0.571, 0.218, '#142427')
    for (let i = -2; i <= 2; i++) {
      const dx = x + 0.101 * i
      face(dx, 0.097, -4.667, 0.092, 0.185, '#203535', '#487376')
      face(dx - 0.028, 0.156, -4.669, 0.006, 0.061, '#c5b083')
      face(dx + 0.046, 0.092, -4.671, 0.008, 0.21, '#bcbfb3')
    }
    b.box(x, 0.095, -4.759, 0.657, 0.018, 0.236, stone)
    b.box(x, 0.302, -4.752, 0.701, 0.047, 0.264, steelTrim)
    b.box(x, 0.325, -4.752, 0.682, 0.009, 0.257, '#63847a')
    face(x, 0.287, -4.888, 0.676, 0.035, '#d9d4c2')
    face(x, 0.29, -4.891, 0.229, 0.025, '#305863')
    for (const s of [-1, 1]) {
      b.pole(v(x + s * 0.306, 0.305, -4.85), v(x + s * 0.306, 0.401, -4.632), 0.005, 0.005, frame, 4)
      b.pole(v(x + s * 0.301, 0.097, -4.796), v(x + s * 0.301, 0.292, -4.796), 0.008, 0.008, frame, 4)
    }
  }
  const c = sheet(1024, 64)
  c.fillStyle = '#d8d9d5'
  c.fillRect(0, 0, 1024, 64)
  c.textAlign = 'center'
  c.fillStyle = '#29465a'
  c.font = '700 45px sans-serif'
  c.fillText('MUNSU FOOTBALL STADIUM', 512, 48, 982)
  b.panel(c.canvas, 0, 0.911, -4.678, 0.938, 0.061, Math.PI)
}

const steelTrim = '#bccbc7',
  concreteRoof = '#b0b9bd'
