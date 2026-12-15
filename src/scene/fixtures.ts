import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, type Scene } from 'three'
import { benches, signs } from '../walk.ts'
import { arches, bridges, distance, inside, groves, onPath, p, paths, sites } from '../world.ts'
import { shadow } from './terrain.ts'
import { Batches, color, v } from './mesh.ts'
import { sheet, type Pen } from '../canvas.ts'

export function fixtures(scene: Scene, c: Pen) {
  const batches = new Batches()
  for (const bridge of bridges) {
    const a = bridge.points[0],
      b = bridge.points[bridge.points.length - 1],
      length = distance(a, b)
    const mesh = batches.at(a.x, a.z),
      r = bridge.width / 2
    const angle = Math.atan2(b.z - a.z, b.x - a.x)
    const point = (s: number, y: number, t: number) =>
      v(a.x + s * Math.cos(angle) - Math.sin(angle) * t, y, a.z + s * Math.sin(angle) + Math.cos(angle) * t)
    const boards = Math.ceil(length / 0.32),
      white = bridge === arches
    for (let j = 0; j < boards; j++) {
      const start = (j * length) / boards,
        end = ((j + 1) * length) / boards
      const wood = color(['#d6a873', '#e4b880', '#d5a574', '#eaba7d'][j % 4])
      mesh.quad(
        point(start, 0.06, -r),
        point(start, 0.06, r),
        point(end, 0.06, r),
        point(end, 0.06, -r),
        wood,
        color(wood, 0.88),
      )
      mesh.quad(
        point(start, 0.062, -r),
        point(start, 0.062, r),
        point(start + 0.014, 0.062, r),
        point(start + 0.014, 0.062, -r),
        color('#654738'),
      )
    }
    for (const side of [-1, 1]) {
      const z = side * (r - 0.09)
      if (!white) {
        for (let j = 0; j < boards; j++) {
          const t = (j * length) / boards + 0.12
          mesh.ellipsoid(point(t, 0.06, side * (r - 0.28)), 0.024, 0.007, 0.024, color('#826444'), 5, 2)
        }
        const offset = 0.74
        if (side === -1) {
          const line = color('#aa7853')
          mesh.quad(
            point(0.42, 0.065, z + offset - 0.05),
            point(0.42, 0.065, z + offset + 0.05),
            point(length, 0.065, z + offset + 0.05),
            point(length, 0.065, z + offset - 0.05),
            line,
          )
          for (let i = 0; i < Math.ceil(length / 2.5); i++) {
            const t = (length * i) / Math.ceil(length / 2.5)
            mesh.quad(
              point(t - 0.08, 0.066, z),
              point(t + 0.08, 0.066, z),
              point(t + 0.55, 0.066, z + offset + 0.09),
              point(t + 0.39, 0.066, z + offset + 0.09),
              line,
            )
          }
        }
      }
      const rail = white ? '#fffef4' : '#985932'
      mesh.quad(
        point(0, -0.28, r * side),
        point(length, -0.28, r * side),
        point(length, 0.06, r * side),
        point(0, 0.06, r * side),
        color('#523b31'),
        color(rail),
      )
      for (let i = 0; i <= Math.ceil(length / 2.5); i++) {
        const t = (length * i) / Math.ceil(length / 2.5)
        mesh.pole(point(t, 0.04, z), point(t, 0.94, z), 0.079, 0.079, rail)
        mesh.ellipsoid(point(t, 0.96, z), 0.105, 0.063, 0.105, color('#de9d50'), 6, 3)
      }
      for (const y of [0.34, 0.82]) {
        mesh.pole(point(0, y, z), point(length, y, z), 0.057, 0.057, rail)
      }
      if (white) {
        for (let i = 0; i < 40; i++) {
          const pos = (j: number) =>
            point((j * length) / 40, 0.1 + Math.abs(Math.sin((j * Math.PI) / 20)) * 4, z)
          mesh.pole(pos(i), pos(i + 1), 0.2, 0.2, '#fffdf4', 8)
          if (i % 2 === 0) mesh.pole(point((i * length) / 40, 0.12, z), pos(i), 0.028, 0.028, '#fffdf4', 5)
        }
      }
    }
  }
  for (const { x, z } of benches) {
    const mesh = batches.at(x, z)
    for (const sign of [-1, 1]) {
      for (const side of [-1, 1]) {
        mesh.pole(
          v(x + 0.82 * side, 0, z + 0.22 * sign),
          v(x + 0.82 * side, sign === 1 ? 0.5 : 1, z + 0.22 * sign),
          0.055,
          0.055,
          '#415650',
        )
      }
    }
    for (let i = 0; i < 4; i++) {
      const y = 0.56 + i * 0.13
      mesh.pole(v(x - 1, y, z - 0.23), v(x + 1, y, z - 0.23), 0.073, 0.073, '#ba703a', 6)
      mesh.pole(
        v(x - 1, 0.46, z - 0.16 + i * 0.14),
        v(x + 1, 0.46, z - 0.16 + i * 0.14),
        0.075,
        0.075,
        '#dc965d',
        6,
      )
    }
    shadow(c, x, z, 1.7, 0.62)
  }
  for (const sign of signs) {
    const { x, z, north, names, arrows } = sign
    const mesh = batches.at(x, z)
    mesh.pole(v(x, 0, z), v(x, 2.63, z), 0.102, 0.09, '#905635', 8)
    mesh.ellipsoid(v(x, 2.63, z), 0.119, 0.068, 0.119, color('#e2aa58'))
    shadow(c, x, z, 0.68, 0.66)
    for (let i = 0; i < 3; i++) {
      const y = 2.24 - i * 0.478
      mesh.pole(v(x - 1, y, z), v(x + 1, y, z), 0.22, 0.22, '#b18b51', 4)
      const board = sheet(800, 176)
      board.beginPath()
      board.roundRect(0, 0, 800, 176, 24)
      board.fillStyle = i === 0 ? '#15503f' : '#72482b'
      board.fill()
      board.beginPath()
      board.roundRect(9, 9, 782, 158, 17)
      board.lineWidth = 4
      board.strokeStyle = '#e8cd86'
      board.stroke()
      board.fillStyle = '#fffae2'
      board.font = '700 104px GardenSans,sans-serif'
      board.textBaseline = 'middle'
      board.fillText(names[i], 42, 84)
      board.translate(697, 88)
      board.rotate((arrows[i] * Math.PI) / 2)
      board.strokeStyle = '#ffe69f'
      board.lineWidth = 16
      board.lineJoin = board.lineCap = 'round'
      board.beginPath()
      board.moveTo(0, 46)
      board.lineTo(0, -48)
      board.moveTo(-44, -4)
      board.lineTo(0, -48)
      board.lineTo(44, -4)
      board.stroke()
      const map = new CanvasTexture(board.canvas)
      map.colorSpace = SRGBColorSpace
      const face = new Mesh(new PlaneGeometry(2, 0.44), new MeshBasicMaterial({ map, alphaTest: 0.5 }))
      face.position.set(x, y, z + (north ? -0.23 : 0.23))
      face.rotation.y = north ? Math.PI : 0
      scene.add(face)
    }
  }
  fence(batches, c)
  batches.show(scene)
}

// Low bamboo rails only at closed edges of the forest. Leave every crossing open.
function fence(batches: Batches, floor: Pen) {
  const walk = paths[2]
  for (const side of [-1, 1]) {
    let previous: ReturnType<typeof p> | undefined
    for (let i = 1; i < walk.points.length; i++) {
      const a = walk.points[i - 1],
        b = walk.points[i],
        len = distance(a, b)
      const dx = (b.x - a.x) / len,
        dz = (b.z - a.z) / len
      const count = Math.max(1, Math.round(len / 1.86))
      for (let j = 0; j < count; j++) {
        const u = (j * len) / count
        const at = p(a.x + dx * u - side * dz * 1.96, a.z + dz * u + side * dx * 1.96)
        if (
          !inside(at, groves[0]) ||
          onPath(at, paths, 0.18) ||
          onPath(
            at,
            paths.filter((route) => route !== walk),
            0.86,
          ) ||
          sites.some((s) => distance(at, s) < 1.22)
        ) {
          previous = undefined
          continue
        }
        if (previous && distance(previous, at) < 0.85) continue
        const { x, z } = at,
          mesh = batches.at(x, z)
        mesh.pole(v(x, 0, z), v(x, 0.69, z), 0.053, 0.049, '#b2904d')
        mesh.ellipsoid(v(x, 0.69, z), 0.049, 0.016, 0.049, color('#f8dd9f'))
        shadow(floor, x, z, 0.3, 0.48)
        if (previous && distance(previous, at) < 2.8) {
          for (const y of [0.25, 0.55]) {
            mesh.pole(v(x, y, z), v(previous.x, y, previous.z), 0.034, 0.034, '#dfbd74')
            mesh.pole(v(x, y - 0.042, z), v(x, y + 0.042, z), 0.065, 0.065, '#67432a')
          }
        }
        previous = at
      }
    }
  }
}
