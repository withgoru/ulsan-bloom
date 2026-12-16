import { CanvasTexture, DoubleSide, MeshBasicMaterial, SRGBColorSpace, type Scene } from 'three'
import { dot, sheet, type Pen } from '../canvas.ts'
import { clamp, random } from '../world.ts'
import { Batch, color, tau, v } from './mesh.ts'
import { Structure } from './structure.ts'

// Tileable value noise for one continuous horizon, including the seam due west.
export function cloudField(seed = 247) {
  const rng = random(seed)
  const lattice = Float32Array.from({ length: 256 * 256 }, () => rng())
  const at = (x: number, y: number) => lattice[(y & 255) * 256 + (x & 255)]
  function noise(x: number, y: number, n: number) {
    const i = Math.floor(x),
      j = Math.floor(y)
    const t = x - i,
      s = y - j,
      tx = t * t * (3 - 2 * t),
      ty = s * s * (3 - 2 * s)
    const a = at(i % n, j) * (1 - tx) + at((i + 1) % n, j) * tx
    const b = at(i % n, j + 1) * (1 - tx) + at((i + 1) % n, j + 1) * tx
    return a * (1 - ty) + b * ty
  }
  return (u: number, v: number) => {
    let n = 0
    for (let j = 0; j < 6; j++) {
      const f = 2 ** j
      n += (noise(u * 8 * f, v * 3.7 * f, 8 * f) * 0.5) / f
    }
    return n
  }
}

// Detailed clouds and flooded washes are painted once per sky, off the render loop.
export function horizon(ink: boolean) {
  const c = sheet(3072, 1536)
  const rng = random(281)
  c.scale(0.75, 0.75)
  const gradient = c.createLinearGradient(0, 230, 0, 1050)
  gradient.addColorStop(0, ink ? '#eee7d3' : '#305e86')
  gradient.addColorStop(0.58, ink ? '#edeadf' : '#81aece')
  gradient.addColorStop(0.83, ink ? '#f9f5e6' : '#c1d7df')
  gradient.addColorStop(1, ink ? '#ede8d8' : '#f3e4cb')
  c.fillStyle = gradient
  c.fillRect(0, 0, 4096, 2048)
  const haze = sheet(1536, 344)
  const pixels = haze.createImageData(1536, 344)
  const noise = cloudField()
  for (let y = 0; y < 344; y++) {
    const dy = y / 344
    for (let x = 0; x < 1536; x++) {
      const u = x / 1536
      const t = noise(u, dy * dy * 1.34 + 0.61)
      const wisps = noise(u, 4 * dy * dy + 1.2)
      const a = ink
        ? 0.25 * clamp((t - 0.32) * 1.4, 0, 0.85)
        : clamp((t + 0.21 * wisps - 0.55) * 4.83, 0, 0.89)
      const j = (y * 1536 + x) * 4
      pixels.data[j] = ink ? 173 : 255
      pixels.data[j + 1] = ink ? 181 : 251
      pixels.data[j + 2] = ink ? 169 : 241
      pixels.data[j + 3] = 255 * a * Math.sin(Math.PI * dy) ** 0.65
    }
  }
  haze.putImageData(pixels, 0, 0)
  c.imageSmoothingQuality = 'high'
  c.drawImage(haze.canvas, 0, 205, 4096, 846)
  const sx = 706,
    sy = ink ? 834 : 731
  if (!ink) {
    const sun = c.createRadialGradient(sx, sy, 3, sx, sy, 620)
    sun.addColorStop(0, '#fffcea')
    sun.addColorStop(0.09, '#ffe9bbaa')
    sun.addColorStop(0.29, '#ffedcb6e')
    sun.addColorStop(1, '#ffe8c700')
    c.fillStyle = sun
    c.fillRect(0, 0, 4096, 1150)
  }
  dot(c, sx, sy, ink ? 41 : 13, ink ? '#c97253' : '#fffef4')
  // Layered silhouettes are lower in the direction of the dense urban bank.
  for (let k = 0; k < 4; k++) {
    const shade = ink
      ? ['#c7c9b9', '#adb9ad', '#839e97', '#527974']
      : ['#a2b7bf', '#879fae', '#608692', '#426e75']
    const wash = c.createLinearGradient(0, 799, 0, 1047)
    wash.addColorStop(0, shade[k])
    wash.addColorStop(0.42, shade[k])
    wash.addColorStop(1, ink ? '#d4d8ca' : '#aec5c8')
    c.fillStyle = wash
    c.beginPath()
    c.moveTo(0, 1220)
    for (let x = 0; x <= 4096; x += 2) {
      const u = x / 4096,
        t = tau * u
      const height = 127 + 63 * Math.sin(t) - k * 27
      const outline =
        height * (0.99 + 0.16 * Math.sin(9 * t + k * 1.6) + 0.11 * Math.cos(17 * t + k * 1.3)) +
        (noise(u, 0.35 * k + 2) - 0.5) * 105
      const y = 1024 - outline + rng() * (k + 1)
      c.lineTo(x, y)
    }
    c.lineTo(4096, 1220)
    c.fill()
    if (ink) {
      for (let i = 0; i < 24; i++) {
        const x = rng() * 4096,
          y = 887 + k * 31 + rng() * 37
        const fog = c.createRadialGradient(x, y, 0, x, y, 270)
        fog.addColorStop(0, '#fff9ea46')
        fog.addColorStop(1, '#fff9ea00')
        c.save()
        c.translate(0, y * 0.86)
        c.scale(1, 0.14)
        c.fillStyle = fog
        c.fillRect(x - 270, y - 270, 540, 540)
        c.restore()
      }
    }
  }
  // Small skeins of birds give the mountains a sense of scale.
  for (const x of [516, 1202, 1950, 2938, 3840]) {
    const y = 713 + rng() * 110
    for (let j = 0; j < 7; j++) {
      const w = 4 + rng() * 7
      c.save()
      c.translate(x + j * 24, y + Math.abs(j - 3) * 8 + rng() * 12)
      c.rotate(rng() * 0.44 - 0.22)
      c.strokeStyle = ink ? '#495856c9' : '#404e538c'
      c.lineWidth = ink ? 2 : 1.34
      c.beginPath()
      c.moveTo(-w, -0.42 * w)
      c.quadraticCurveTo(-w * 0.44, -w * 0.53, 0, 0)
      c.quadraticCurveTo(w * 0.36, -w * 0.65, w, -w * 0.48)
      c.stroke()
      c.restore()
    }
  }
  const map = new CanvasTexture(c.canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

function facade(c: Pen, tile: number) {
  const rng = random(tile + 91)
  c.save()
  c.translate((tile % 4) * 256, Math.floor(tile / 4) * 256)
  c.fillStyle = ['#e0e0d8', '#dad9cf', '#d2d7dc', '#cfd3cf'][tile % 4]
  c.fillRect(0, 0, 256, 256)
  c.fillStyle = '#a0acb2'
  c.fillRect(0, 7, 256, 2)
  const floors = 13 + (tile % 8)
  const step = 237 / floors
  for (let i = 0; i < floors; i++) {
    const y = 12 + step * i
    c.fillStyle = '#bfcbca'
    c.fillRect(0, y, 256, step * 0.82)
    for (let j = 0; j < 11; j++) {
      if (j === 5 || (tile % 2 === 0 && (j === 1 || j === 9))) continue
      const x = 6 + j * 22.4
      c.fillStyle = ['#8d9fac', '#788995', '#576e7e', '#849ea9', '#bbc6c1'][Math.floor(rng() * 5)]
      c.fillRect(x, y + 1, 20, step * 0.64)
      c.fillStyle = '#d7dad4'
      c.fillRect(x + 8, y + 1, 1, step * 0.64)
      c.fillStyle = '#edf0e5'
      c.fillRect(x - 1, y + step * 0.73, 22, 1.2)
    }
  }
  c.fillStyle = '#b7bab0'
  c.fillRect(122, 10, 11, 246)
  c.restore()
}

// Apartment silhouettes on the city side of the river, not survey footprints.
export function skyline(scene: Scene) {
  const c = sheet(1024)
  for (let i = 0; i < 16; i++) facade(c, i)
  const texture = new CanvasTexture(c.canvas)
  texture.colorSpace = SRGBColorSpace
  const windows = new Batch(),
    frame = new Structure(),
    rng = random(148)
  function block(
    x: number,
    z: number,
    h: number,
    w: number,
    angle: number,
    idx: number,
    wall = frame,
    glass = windows,
  ) {
    const point = (u: number, y: number, t: number) =>
      v(x + Math.cos(angle) * u - Math.sin(angle) * t, y, z + Math.sin(angle) * u + Math.cos(angle) * t)
    for (const s of [-1, 1]) {
      glass.quad(
        point(-w, 0, s * 1.45),
        point(w, 0, s * 1.45),
        point(w, h, s * 1.45),
        point(-w, h, s * 1.45),
        color('#a1b4c2'),
        color('#f6f3e9'),
        idx % 16,
      )
      wall.quad(
        point(s * w, 0, -1.45),
        point(s * w, 0, 1.45),
        point(s * w, h, 1.45),
        point(s * w, h, -1.45),
        color('#637785'),
        color('#b5c1ca'),
      )
    }
    wall.box(x, h + 0.36, z, 1.57, 0.75, 1.55, '#d3d4ce')
    if (idx % 3 === 1) wall.pole(v(x, h, z), v(x, h + 1.96, z), 0.052, 0.024, '#98a2aa', 4)
  }
  for (let i = 0; i < 24; i++) {
    const x = 164 + i * 8.21 + rng() * 1.4
    const z = 54 - 11 * rng() - Math.max(0, x - 292) * 0.37 - Math.max(0, 221 - x) * 0.45
    block(x, z, 8 + rng() * 11, 2.4 + rng() * 1.23, 0.15 - rng() * 0.56, i)
  }
  for (let i = 0; i < 12; i++)
    block(
      (i < 4 ? 407 : 378) + rng() * 12,
      i < 4 ? 68 + i * 6 : 44 + i * 7.7,
      11 + rng() * 13,
      2.25 + 0.84 * rng(),
      1.2 + rng() * 0.56,
      i,
    )
  for (let i = 0; i < 7; i++) block(140 + i * 8, 10 + rng() * 7, 10 + rng() * 8, 2.56, 0.44, i)
  frame.root.add(windows.build(new MeshBasicMaterial({ map: texture, side: DoubleSide, vertexColors: true })))
  frame.show(scene, { x: 0, z: 0 }, 0, 0)
  // A softer second row beyond Taehwaru. Give the roof room against the
  // sky while grounding both ends of the river view in the city.
  const blocks = new Structure(),
    glass = new Batch()
  for (const [i, [x, z, h, w, angle]] of [
    [362, 12, 12, 3.2, 0.18],
    [371, 11, 14, 3.6, -0.23],
    [375, 8, 17, 2.5, 0.17],
    [384, 7, 13, 3.3, 0.21],
    [389, 10, 21, 2.7, 0.32],
    [395, 9, 23.5, 3.1, 0.46],
    [400, 6, 18.5, 3.2, 0.46],
    [404, 11, 11.8, 2.83, -0.17],
    [410, 6, 9.5, 3.6, 0.14],
    [418, 14, 8.8, 3.1, 0.26],
    [422, 10, 16, 2.6, 0.12],
    [427, 14, 19, 2.6, 0.17],
    [435, 16, 12, 3.4, -0.21],
    [442, 19, 10.5, 3.8, -0.33],
  ].entries())
    block(x, z, h, w, angle, i, blocks, glass)
  blocks.root.add(glass.build(new MeshBasicMaterial({ map: texture, side: DoubleSide, vertexColors: true })))
  blocks.show(scene, { x: 0, z: 0 }, 0, 0)
  blocks.riverHaze(true)
  frame.root.add(blocks.root)
  frame.root.visible = false
  return frame.root
}
