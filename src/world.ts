// X increases east, Z south. All numbers are virtual garden units, including the map.
export type Point = { x: number; z: number }
export type Pose = Point & { yaw: number; pitch: number }
export type Site = Point & { id: string; name: string }
export const version = 1
export const p = (x: number, z: number): Point => ({ x, z })
export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.z - a.z)
export const bearing = (a: Point, b: Point) => Math.atan2(b.x - a.x, a.z - b.z)
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const coords = (site: Point) => `X ${site.x.toFixed(1)}   Z ${site.z.toFixed(1)}`
// The eastern river bend extends the illustrated map, not the walkable grid.
// Keep the garden texture resolution and the axes of saved poses unchanged.
export const gardenExtent = { left: 0, top: 0, width: 376, height: 154 }
export const bounds = { ...gardenExtent, width: 424 }
export const center = p(bounds.width / 2, bounds.height / 2)
export const eyeHeight = 1.56
export const start: Pose = { x: 272, z: 99, yaw: Math.PI, pitch: -0.09 }
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function line(...coords: number[]) {
  const points: Point[] = []
  for (let i = 0; i < coords.length; i += 2) points.push(p(coords[i], coords[i + 1]))
  return points
}

// Round corners once here. Every consumer gets the identical sampled line.
function curve(pts: Point[], loop = false) {
  for (let pass = 0; pass < 2; pass++) {
    const next: Point[] = loop ? [] : [pts[0]]
    for (let i = 0; i < pts.length - (loop ? 0 : 1); i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length]
      for (const t of [0.2, 0.8]) next.push(p(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t))
    }
    if (!loop) next.push(pts[pts.length - 1])
    pts = next
  }
  return pts
}
const polygon = (...v: number[]) => curve(line(...v), true)

// prettier-ignore
export const taehwa = polygon(
  199, 84, 211, 71, 242, 79, 272, 79, 303, 71, 325, 57, 343, 44,
  346, 90, 349, 109, 337, 124, 307, 132, 265, 136, 227, 122, 211, 106,
)
// prettier-ignore
export const samho = polygon(
  15, 20, 60, 31, 91, 41, 135, 57, 175, 77, 194, 91, 181, 121, 162, 107,
  119, 89, 82, 65, 56, 49, 19, 37,
)
// prettier-ignore
export const bamboo = polygon(
  204, 85, 211, 84, 224, 98, 244, 107, 266, 120, 298, 117, 325, 111, 341, 98,
  343, 110, 334, 120, 302, 126, 268, 131, 247, 126, 223, 115, 212, 102,
)
export const birdGrove = polygon(75, 48, 115, 54, 147, 69, 183, 90, 173, 105, 139, 95, 106, 77, 79, 62)
// prettier-ignore
export const creek = polygon(
  218, 87, 228, 91, 246, 101, 280, 103, 307, 96, 320, 79, 339, 61,
  341, 72, 328, 81, 314, 100, 290, 107, 267, 109, 240, 106, 222, 97,
)
// prettier-ignore
export const northShore = polygon(
  -180, -180, 530, -180, 530, -5, 456, 19, 433, 28, 413, 34, 405, 35,
  396, 34, 390, 28, 380, 23, 370, 26, 361, 32, 350, 39, 317, 56, 292, 69, 250, 76, 209, 67, 185, 59,
  132, 31, 99, 17, 56, 6, 25, 3, -30, -32, -180, -60,
)
// prettier-ignore
export const southShore = polygon(
  -180, 24, 17, 33, 64, 56, 107, 89, 167, 116, 233, 150, 282, 155, 333, 141,
  365, 123, 357, 82, 364, 78, 375, 71, 390, 53, 396, 50, 404, 57,
  423, 60, 460, 74, 540, 62, 540, 350, -180, 350,
)
export const island = polygon(266, 139, 281, 136, 291, 136, 286, 140)
// A walk along the south bank joins the Samho end of the bridge to the old intake tower.
// The axes, flower sites and original routes are compatible with the existing saved garden.
export const riverside = polygon(
  173,
  114,
  182,
  108,
  192,
  115,
  214,
  131,
  226,
  138,
  235,
  144,
  246,
  145,
  250,
  153,
  236,
  153.7,
  214,
  144,
  194,
  133,
  177,
  120,
)
export const garden = [taehwa, samho, riverside]
export const land = [northShore, southShore, island, ...garden]
export const groves = [bamboo, birdGrove]

export type Path = { points: Point[]; width: number }
const path = (width: number, ...v: number[]): Path => ({ points: curve(line(...v)), width })
// prettier-ignore
export const paths = [
  // Main walks around Taehwa, along the creek, through bamboo and at the river.
  path(3.8, 205,83, 216,77, 242,84, 274,84, 303,77, 325,64, 340,53, 341,80, 341,99, 327,110, 294,118, 271,119, 242,109, 219,98, 205,83),
  path(3.1, 216,77, 225,87, 247,97, 272,99, 304,93, 316,79, 331,62),
  path(3.3, 207,87, 221,106, 242,115, 266,126, 293,123, 312,120, 331,115, 341,104, 341,99),
  path(2.8, 205,83, 211,88, 215,101, 228,117, 260,131, 277,132, 309,128, 334,122, 345,110, 341,94),
  path(3.8, 272,84, 272,99, 272,119, 272,132),
  path(3, 250,84, 241,94, 235,103, 231,110, 228,117),
  path(3, 305,76, 302,94, 307,108, 312,120, 313,127),
  path(3, 341,81, 330,81, 325,91, 319,103, 327,110, 334,122),
  path(3, 312,81, 330,81),
  path(2.4, 227,87, 232,83, 238,89, 250,91, 257,96, 266,90, 272,91, 284,96, 292,87, 302,86),
  path(2.7, 244,107, 267,113, 295,109, 307,108, 322,100, 341,94),
  // Samho bird habitat and the west link.
  path(3.5, 205,83, 182,111, 163,99, 121,81, 84,60, 57,46, 25,34, 24,26, 65,36, 104,51, 141,65, 182,86, 191,100),
  path(3.2, 75,40, 84,53, 103,58, 126,74, 148,81, 175,98, 188,99),
  path(2.7, 119,56, 116,68, 112,76),
  path(2.7, 154,72, 148,81, 140,89),
  path(2.8, 48,32, 49,42),
  path(3.6, 182,111, 190,118, 201,126, 218,138, 229,144, 236,149, 245,149),
  path(3, 225,87, 217,87, 215,92, 211,93),
]
// prettier-ignore
export const bridges = [
  path(4.4, 272,101, 272,111),
  path(3.8, 241,94, 235,103, 232,108),
  path(3.8, 302,93, 305,104),
  path(3.8, 312,81, 332,81),
  path(4.8, 205,83, 182,111),
  path(4, 341,81, 366,81),
]
export function midpoint(path: Path) {
  const a = path.points[0],
    b = path.points.at(-1)!
  return p((a.x + b.x) / 2, (a.z + b.z) / 2)
}
export const milkyWay = bridges[4]
export const arches = bridges[5]
// A distant view from the footbridge. +X is east, −Z is north.
export const taehwaru = p(397, 30)
export const taehwaRoadBridge = { x: 415, north: 28, south: 64 }
export const pavilion = p(208.4, 94.8)
export const tower = p(239, 142.7)

// The three bays run along the river. Local positive depth faces the water.
export function pavilionPoint(u: number, depth: number) {
  return p(pavilion.x + 0.6 * u - 0.8 * depth, pavilion.z + 0.8 * u + 0.6 * depth)
}
export function pavilionLocal(at: Point) {
  const x = at.x - pavilion.x,
    z = at.z - pavilion.z
  return { u: 0.6 * x + 0.8 * z, depth: -0.8 * x + 0.6 * z }
}
export function porch(at: Point) {
  const { u, depth } = pavilionLocal(at)
  return Math.abs(u) <= 3.46 && depth >= -3.5 && depth <= 2.36
}
// A gentle rise toward the central pier opens up the view under the arch.
export const archHeight = (x: number) =>
  0.105 + 1.13 * Math.sin(Math.PI * clamp(x / (arches.points.at(-1)!.x - arches.points[0].x), 0, 1))
export function floorHeight(at: Point) {
  if (porch(at)) {
    const { depth } = pavilionLocal(at)
    return 0.72 * clamp((depth + 3.48) / 1.32, 0, 1)
  }
  if (onPath(at, [arches])) return archHeight(at.x - arches.points[0].x)
  if (onPath(at, [milkyWay])) return 0.105
  return 0
}

// Face the open gallery from the player's actual eye level on the arch.
export function viewOfHall(at: Point) {
  if (at.x < arches.points[0].x || at.x > arches.points.at(-1)!.x || !onPath(at, [arches])) return
  return {
    yaw: bearing(at, taehwaru),
    pitch: Math.atan2(7.9 - (floorHeight(at) + eyeHeight), distance(at, taehwaru)),
  }
}

export const sites: Site[] = [
  { id: 'grove', name: '십리대숲', x: 260, z: 124.2 },
  { id: 'stream', name: '실개천 꽃길', x: 286, z: 110.6 },
  { id: 'sun', name: '햇살마당', x: 281, z: 95.7 },
  { id: 'east', name: '십리대밭교 앞', x: 336, z: 82.3 },
  { id: 'river', name: '태화강 강변길', x: 284, z: 131.5 },
  { id: 'meadow', name: '초화정원', x: 245, z: 90.3 },
  { id: 'woods', name: '대숲 산책길', x: 305, z: 120.1 },
  { id: 'willow', name: '버드나무길', x: 229, z: 90 },
  { id: 'cosmos', name: '코스모스 언덕', x: 316, z: 103.7 },
  { id: 'samho', name: '삼호지구 꽃길', x: 53, z: 45 },
  { id: 'birds', name: '삼호대숲', x: 128, z: 74 },
  { id: 'south', name: '남산 강변길', x: 216, z: 137 },
]
export const labels: (Point & { text: string; major?: boolean })[] = [
  { x: 57, z: 39, text: '삼호지구', major: true },
  { x: 137, z: 78, text: '삼호대숲' },
  { x: 270, z: 87, text: '태화지구', major: true },
  { x: 246, z: 97, text: '초화정원' },
  { x: 277, z: 124, text: '십리대숲' },
  { x: 297, z: 102, text: '실개천' },
  { x: 142, z: 47, text: '태화강' },
]
export function district(at: Point) {
  if (onPath(at, [milkyWay])) return '은하수 다리'
  if (distance(at, pavilion) < 6) return '만회정'
  if (distance(at, tower) < 9) return '태화강 전망대'
  if (inside(at, riverside) && at.z > 115) return '남산 강변길'
  if (at.x < 195) return inside(at, birdGrove) ? '삼호대숲' : '삼호지구'
  if (inside(at, bamboo)) return '십리대숲'
  if (at.z > 126 || inside(at, island)) return '태화강 강변길'
  if (at.x > 327 && at.z < 96) return '십리대밭교'
  if (at.z < 97) return '초화정원'
  if (at.z < 114 && at.x > 228) return '실개천 꽃길'
  return '태화지구'
}

export function inside({ x, z }: Point, ring: Point[]) {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i],
      b = ring[j]
    if (a.z > z !== b.z > z && x < a.x + ((z - a.z) * (b.x - a.x)) / (b.z - a.z)) hit = !hit
  }
  return hit
}
export function segmentDistance(pt: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  const t = clamp(((pt.x - a.x) * dx + (pt.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1)
  return Math.hypot(pt.x - (a.x + dx * t), pt.z - (a.z + dz * t))
}
export function onPath(at: Point, pathList: Path[], extra = 0) {
  return pathList.some(({ points, width }) => {
    const r = width / 2 + extra
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i]
      if (
        at.x < Math.min(a.x, b.x) - r ||
        at.x > Math.max(a.x, b.x) + r ||
        at.z < Math.min(a.z, b.z) - r ||
        at.z > Math.max(a.z, b.z) + r
      )
        continue
      if (segmentDistance(at, a, b) < r) return true
    }
    return false
  })
}

export function inGarden(at: Point) {
  return garden.some((poly) => inside(at, poly)) && !inside(at, creek)
}
export function ground(at: Point) {
  if (onPath(at, bridges, -0.36) || porch(at)) return true
  if (!inGarden(at)) return false
  return !groves.some((poly) => inside(at, poly)) || onPath(at, paths, 0.14)
}
