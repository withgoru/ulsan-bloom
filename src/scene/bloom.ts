import {
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three'
import { sheet } from '../canvas.ts'
import { random, type Point } from '../world.ts'
import { Batch, color, tau, v } from './mesh.ts'
import { shadow } from './terrain.ts'

export const flowerHeight = 1.23

export function createBloom(at: Point, art: HTMLCanvasElement) {
  const group = new Group()
  group.position.set(at.x, 0, at.z)
  const scale = 1.08 / Math.max(art.width, art.height)
  const height = scale * art.height
  // Join the stem to the lower petal outline, including uneven and lobed shapes.
  const pixels = art.getContext('2d')!.getImageData(0, 0, art.width, art.height).data
  let endX = 0,
    endY = flowerHeight - height / 2,
    score = Infinity
  for (let x = 0; x < art.width; x++) {
    for (let y = art.height - 1; y >= 0; y--) {
      if (pixels[(y * art.width + x) * 4 + 3] === 0) continue
      const dx = x - art.width / 2,
        gap = art.height - y
      if (Math.abs(dx) + gap * 0.72 < score) {
        endX = dx * scale
        endY = flowerHeight - height / 2 + (gap + 2) * scale
        score = Math.abs(dx) + gap * 0.72
      }
      break
    }
  }
  const petal = new CanvasTexture(art)
  petal.colorSpace = SRGBColorSpace
  const top = new Mesh(
    new PlaneGeometry(scale * art.width, height),
    new MeshBasicMaterial({
      map: petal,
      side: DoubleSide,
      transparent: true,
      alphaTest: 0.015,
      depthWrite: false,
    }),
  )
  top.position.y = flowerHeight
  top.renderOrder = 3
  const plant = new Batch()
  const stemTop = Math.min(endY, flowerHeight + height * 0.48)
  let from = v(0, 0, 0)
  for (let j = 1; j <= 8; j++) {
    const to = v(Math.sin((Math.PI * j) / 8) * 0.05 + endX * (j / 8) ** 3, (stemTop * j) / 8, -0.046)
    plant.pole(from, to, 0.036 - j * 0.001, 0.035 - j * 0.001, '#55a432', 10)
    from = to
  }
  for (const side of [-1, 1]) {
    const base = side === 1 ? 0.4 : 0.22
    const ridge = (t: number) => v(0.04 + side * 0.5 * t, base + Math.sin(t * 2.1) * 0.24, t * 0.05)
    for (const face of [-1, 1]) {
      const edge = (t: number) =>
        ridge(t).add(
          v(0, -Math.sin(t * Math.PI) * (0.06 + face * 0.047), face * 0.144 * Math.sin(t * Math.PI)),
        )
      for (let j = 0; j < 10; j++) {
        const a = j * 0.1,
          b = (j + 1) * 0.1
        plant.quad(
          ridge(a),
          edge(a),
          edge(b),
          ridge(b),
          color(face === 1 ? '#479e3b' : '#79c72f', 0.72 + a * 0.4),
        )
        if (face === 1) plant.pole(ridge(a), ridge(b), 0.007, 0.006, '#b6db58', 4)
      }
    }
  }
  const disc = sheet(128)
  shadow(disc, 64, 64, 63, 0.66)
  shadow(disc, 64, 64, 23, 0.84)
  const mat = new MeshBasicMaterial({
    map: new CanvasTexture(disc.canvas),
    transparent: true,
    depthWrite: false,
  })
  const contact = new Mesh(new PlaneGeometry(1.92, 1.42), mat)
  contact.rotation.x = -Math.PI / 2
  contact.position.y = 0.017
  group.add(contact, plant.build(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })), top)
  rootBed(group)
  return { group, top }
}

function rootBed(group: Group) {
  // A low planting pocket joins the stem to the ground, including at wide path edges.
  const soil = new Batch(),
    rand = random(925)
  soil.ellipsoid(v(0, 0.008, 0), 0.53, 0.052, 0.39, color('#728d36'), 17, 5)
  for (let i = 0; i < 86; i++) {
    const angle = rand() * tau
    const radius = 0.15 + Math.sqrt(rand()) * 0.44
    const root = v(Math.cos(angle) * radius, 0.025, Math.sin(angle) * radius * 0.78)
    const w = 0.014 + 0.027 * rand(),
      h = 0.05 + rand() * 0.138
    const tip = root.clone().add(v(0.075 * Math.cos(angle), h, 0.075 * Math.sin(angle)))
    const base = color('#48803f')
    const green = color(['#78b541', '#a3cd46', '#5eaf5e', '#94c932'][i % 4])
    soil.quad(root.clone().add(v(-w, 0, 0)), root.clone().add(v(w, 0, 0)), tip, tip, base, green)
    if (i % 8 === 2) {
      const center = tip.clone().add(v(0, 0.04, 0))
      soil.pole(root, center, 0.006, 0.005, '#5b9d23', 3)
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5
        const pt = center.clone().add(v(Math.cos(a) * 0.033, Math.sin(a) * 0.018, Math.sin(a) * 0.026))
        soil.ellipsoid(pt, 0.024, 0.015, 0.019, color('#fffbe4'), 6, 3)
      }
      soil.ellipsoid(center, 0.022, 0.023, 0.023, color('#ffd331'), 6, 3)
    }
  }
  group.add(soil.build(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })))
}
