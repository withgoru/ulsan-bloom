import { isSilver, motifs, type Destination, type Motif } from './silver.ts'
import { silverMedal } from './engravings.ts'
import {
  bounds,
  bridges,
  center,
  clamp,
  creek,
  distance,
  garden,
  groves,
  inGarden,
  inside,
  labels,
  land,
  onPath,
  p,
  paths,
  random,
  taehwaRoadBridge,
  taehwaru,
  type Path,
  type Point,
  type Pose,
} from './world.ts'
import { stage } from './journey.ts'
import type { Bloom } from './storage.ts'
import { passable, trailTo, trees } from './walk.ts'
import { places, type Place } from './places.ts'
import { dot, fitCanvas, flowerIcon, sheet, trace, type Pen } from './canvas.ts'

const margin = 72
const artWidth = bounds.width + margin * 2,
  artHeight = bounds.height + margin * 2
function baseLayer() {
  const s = 6
  const c = sheet(artWidth * s, artHeight * s)
  const rand = random(430)
  c.scale(s, s)
  c.translate(margin, margin)
  c.lineJoin = c.lineCap = 'round'
  c.fillStyle = '#80cdd6'
  c.fillRect(-margin, -margin, artWidth, artHeight)
  c.strokeStyle = '#a5e1e5'
  c.lineWidth = 0.33
  for (let i = 0; i < 1400; i++) {
    const x = rand() * artWidth - margin,
      z = rand() * artHeight - margin
    trace(c, [p(x, z), p(x + rand() * 4, z)])
    c.stroke()
  }
  for (const bank of land) {
    trace(c, bank, true)
    c.lineWidth = 3
    c.strokeStyle = '#b7e6dc'
    c.stroke()
    c.fillStyle = garden.includes(bank) ? '#badb8a' : '#dbe7c9'
    c.fill()
    if (!garden.includes(bank)) {
      c.save()
      c.clip()
      for (let i = 0; i < 1000; i++) {
        dot(
          c,
          rand() * artWidth - margin,
          rand() * artHeight - margin,
          1 + rand() * 8,
          rand() > 0.5 ? '#a1ca9626' : '#73ae8424',
        )
      }
      c.restore()
    }
  }
  // The distant road bridge is part of the scenery, not a walkable route.
  const { x, north, south } = taehwaRoadBridge
  c.fillStyle = '#9caca5'
  c.fillRect(x - 2, north, 4, south - north)
  c.fillStyle = '#ded9c1'
  c.fillRect(x - 1.4, north, 2.8, south - north)
  for (const area of groves) {
    trace(c, area, true)
    c.fillStyle = '#589a69'
    c.fill()
  }
  for (let i = 0; i < 4500; i++) {
    const pt = p(rand() * 350, rand() * 145)
    if (!inGarden(pt)) continue
    if (groves.some((g) => inside(pt, g))) {
      dot(c, pt.x, pt.z, 1.2 + rand(), rand() > 0.5 ? '#36785d' : '#68ab69')
    } else if (!onPath(pt, paths)) {
      const color = ['#f5ca6b', '#f49a94', '#edb3ce', '#a5ce69'][i % 4]
      dot(c, pt.x, pt.z, 1 + rand() * 1.2, color)
    }
  }
  for (const tree of trees) {
    dot(c, tree.x + 0.5, tree.z + 0.4, 1.85, '#6aa267')
    dot(c, tree.x, tree.z, 1.6, '#89bc64')
    dot(c, tree.x - 0.3, tree.z - 0.5, 0.86, '#a4d46c')
  }
  for (const path of paths) {
    trace(c, path.points)
    c.lineWidth = path.width * 0.58
    c.strokeStyle = '#fff7d6'
    c.stroke()
  }
  trace(c, creek, true)
  c.fillStyle = '#7ccacf'
  c.fill()
  c.lineCap = 'butt'
  for (const bridge of bridges) {
    trace(c, bridge.points)
    c.lineWidth = bridge.width * 0.8
    c.strokeStyle = '#996e48'
    c.stroke()
    c.strokeStyle = '#f1c894'
    c.lineWidth -= 0.8
    c.stroke()
  }
  return c.canvas
}

export function project(at: Point, focus: Point, w: number, h: number, scale: number) {
  return p((at.x - focus.x) * scale + w / 2, (at.z - focus.z) * scale + h / 2)
}

function marker(c: Pen, pt: Point, size: number, yaw?: number) {
  c.save()
  c.translate(pt.x, pt.z)
  c.scale(size, size)
  c.shadowColor = '#112f3655'
  c.shadowBlur = 5
  c.shadowOffsetY = 2
  if (yaw === undefined) {
    flowerIcon(c, 0, 0, 1.22, '#fff')
    c.shadowColor = 'transparent'
    flowerIcon(c, 0, 0, 1)
  } else {
    c.rotate(yaw)
    trace(c, [p(0, -1.1), p(0.76, 0.78), p(0, 0.43), p(-0.76, 0.78)], true)
    c.strokeStyle = 'white'
    c.lineWidth = 0.4
    c.stroke()
    c.shadowColor = 'transparent'
    c.fillStyle = '#2069ce'
    c.fill()
  }
  c.restore()
}

function hallMarker(c: Pen, at: Point, size: number) {
  c.save()
  c.translate(at.x, at.z)
  c.scale(size, size)
  c.fillStyle = '#fff5dd'
  c.strokeStyle = '#fffdf5'
  c.lineWidth = 0.26
  c.beginPath()
  c.rect(-0.74, -0.12, 1.48, 0.71)
  c.fill()
  c.stroke()
  c.fillStyle = '#ad3723'
  for (let i = -2; i <= 2; i++) c.fillRect(i * 0.32, -0.15, 0.098, 0.64)
  c.fillRect(-0.8, 0.26, 1.6, 0.21)
  c.fillStyle = '#805031'
  c.fillRect(-0.85, 0.51, 1.7, 0.13)
  c.beginPath()
  c.moveTo(-1.11, -0.25)
  c.quadraticCurveTo(-0.7, -0.33, -0.6, -0.76)
  c.quadraticCurveTo(0, -0.61, 0.6, -0.76)
  c.quadraticCurveTo(0.7, -0.33, 1.11, -0.25)
  c.quadraticCurveTo(0, 0.11, -1.11, -0.25)
  c.stroke()
  c.fillStyle = '#203e41'
  c.fill()
  c.font = '760 1.1px GardenSans'
  c.textAlign = 'right'
  c.textBaseline = 'middle'
  c.strokeText('태화루', -1.39, -0.21)
  c.fillStyle = '#663423'
  c.fillText('태화루', -1.39, -0.21)
  c.restore()
}

export class GardenMap {
  private art = baseLayer()
  private zoom = 1
  private focus: Point = { ...center }
  private scale = 1
  private route?: (from: Point) => Path
  private bloom: Bloom

  target?: Place
  silver?: Motif
  private pins: { point: Point; place: Destination }[] = []
  constructor(bloom: Bloom) {
    this.bloom = bloom
  }
  select(place?: Destination) {
    this.target = isSilver(place) ? undefined : place
    this.silver = isSilver(place) ? place : undefined
    const destination = place?.approach ?? this.bloom.site
    this.route = destination ? trailTo(destination) : undefined
    this.reset()
  }
  path(from: Point) {
    return this.route?.(from).points
  }
  // Point to a reachable leg, so a heading won't lead straight through an
  // intervening grove or across the river.
  waypoint(from: Point, points = this.path(from)) {
    if (!points) return
    for (let i = Math.min(6, points.length - 1); i >= 1; i--)
      if (passable(from, points[i])) return points[i]
  }
  pinAt(x: number, y: number) {
    let nearest: Destination | undefined
    let limit = 17
    for (const { point, place } of this.pins) {
      const d = Math.hypot(point.x - x, point.z - y)
      if (d < limit) {
        limit = d
        nearest = place
      }
    }
    return nearest
  }

  reset() {
    this.zoom = 1
    this.focus = { ...center }
  }

  magnify(factor: number, dx = 0, dy = 0) {
    const prev = this.zoom
    this.zoom = clamp(this.zoom * factor, 1, 5)
    if (this.zoom === 1) return this.reset()
    this.pan(dx * (prev / this.zoom - 1), dy * (prev / this.zoom - 1))
  }
  pan(dx: number, dy: number) {
    if (this.zoom === 1) return
    const rx = center.x / this.zoom,
      rz = center.z / this.zoom
    this.focus.x = clamp(this.focus.x - dx / this.scale, rx, bounds.width - rx)
    this.focus.z = clamp(this.focus.z - dy / this.scale, rz, bounds.height - rz)
  }

  paint(el: HTMLCanvasElement, player: Pose, mini: boolean, walkFrom: Point = player) {
    const { c, w, h } = fitCanvas(el)
    if (w < 1 || h < 1) return
    const focus = mini ? player : this.focus
    const scale = mini ? w / 57 : Math.min(w / bounds.width, h / bounds.height) * this.zoom
    if (!mini) this.scale = scale
    const map = (at: Point) => project(at, focus, w, h, scale)
    const origin = map(p(-margin, -margin))
    c.fillStyle = '#dbe7c9'
    c.fillRect(0, 0, w, h)
    c.drawImage(this.art, origin.x, origin.z, artWidth * scale, artHeight * scale)
    c.lineJoin = c.lineCap = 'round'
    // At the lookout the player marker is upstairs but the trail starts at the entrance.
    const route = this.route?.(walkFrom)
    const collected = stage(this.bloom) === 'coins' ? this.bloom.quest!.coins : undefined
    const gold = collected && this.target && !collected.includes(this.target.id)
    if (route && route.points.length > 1) {
      trace(c, route.points.map(map))
      if (gold || this.silver) {
        c.lineWidth = mini ? 4 : 6
        c.strokeStyle = this.silver ? '#f1fcffed' : '#fff7c9db'
        c.stroke()
      }
      c.lineWidth = mini ? 2.7 : 3.4
      c.strokeStyle = this.silver ? '#21489b' : gold ? '#9f5709' : this.target ? '#085747' : '#c5405a'
      c.setLineDash([0.2, mini ? 5 : 6])
      c.stroke()
      c.setLineDash([])
    }
    const here = map(player),
      flower = this.bloom.site ? map(this.bloom.site) : undefined
    const size = mini ? clamp(w / 12, 9, 14) : clamp(w / 74, 11, 18)
    if (!mini) hallMarker(c, map(taehwaru), size)
    const clip = (pt: Point, radius: number) => {
      const d = distance(here, pt)
      if (d <= radius) return pt
      return p(here.x + ((pt.x - here.x) * radius) / d, here.z + ((pt.z - here.z) * radius) / d)
    }
    if (mini && flower) Object.assign(flower, clip(flower, w / 2 - size * 1.45))
    // Reserve the flower's drawn position before placing the landmark pins.
    // When the two overlap, move it outward along the actual bearing and
    // connect it to the true point. At the map edge use the nearest free side.
    let blossom = flower
    if (flower && distance(here, flower) < size * 2.6) {
      const direction = Math.atan2(flower.z - here.z, flower.x - here.x)
      const r = size * 2.6,
        margin = size * 1.28
      for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
        const angle = direction + (turn * Math.PI) / 4
        const x = here.x + r * Math.cos(angle),
          z = here.z + r * Math.sin(angle)
        if (x >= margin && z >= margin && x < w - margin && z < h - margin) {
          blossom = p(x, z)
          break
        }
      }
    }
    const radius = mini ? size * 0.86 : clamp(size * 0.92, 10, 15)
    const boxes: number[][] = [[here.x, here.z, size * 1.18]]
    if (blossom) boxes.push([blossom.x, blossom.z, size * 1.2])
    if (!mini) this.pins = []
    for (const [i, place] of [...places, ...motifs].entries()) {
      const silver = isSilver(place)
      if (silver && this.bloom.silver?.includes(place.id)) continue
      const active = this.target === place || this.silver === place
      const taken = !silver && collected?.includes(place.id)
      const coin = silver || (collected && !taken)
      if (mini && !active && (!coin || distance(player, place.approach) > 22)) continue
      const anchor = map(silver || coin ? place.approach : mini ? place.board : place.center)
      if (!mini && (anchor.x < 0 || anchor.z < 0 || anchor.x > w || anchor.z > h)) continue
      const base = mini ? clip(anchor, w / 2 - radius * 1.6) : anchor
      const d = radius + size * 1.3 + 4
      // Avoid covering the flower, player and nearby landmarks. When a marker
      // is nudged aside its leader still terminates at the original location.
      const offsets = [
        [0, 0],
        [0, -d],
        [-d, 0],
        [d, 0],
        [0, d],
        [-d, -d],
        [d, -d],
        [-d, d],
        [d, d],
      ]
      const pt =
        offsets
          .map(([dx, dy]) => p(base.x + dx, base.z + dy))
          .find((q) => {
            if (mini && distance(q, here) > w / 2 - radius - 2) return false
            if (!mini && (q.x < radius || q.x > w - radius || q.z < radius || q.z > h - radius)) return false
            return !boxes.some(([x, y, s]) => Math.hypot(q.x - x, q.z - y) < radius + s + 2)
          }) ?? base
      boxes.push([pt.x, pt.z, radius])
      if (!mini) this.pins.push({ point: pt, place })
      if (distance(base, pt) > 1) {
        trace(c, [base, pt])
        c.lineWidth = 2
        c.strokeStyle = '#155d51'
        c.stroke()
      }
      if (silver) {
        if (active) dot(c, pt.x, pt.z, radius + 5, '#21489b')
        dot(c, pt.x, pt.z, radius + 2.5, '#f3fbff')
        dot(c, pt.x, pt.z, radius + 1.2, '#1d3c68')
        c.drawImage(silverMedal(place.id), pt.x - radius, pt.z - radius, 2 * radius, 2 * radius)
        continue
      }
      if (coin) {
        if (active) dot(c, pt.x, pt.z, radius + 4, '#185447')
        dot(c, pt.x, pt.z, radius + 2, '#fff8d9')
        dot(c, pt.x, pt.z, radius, '#9c5b1a')
        dot(c, pt.x, pt.z, radius - 1.6, '#ffcd53')
      } else {
        dot(c, pt.x, pt.z, radius + 2, active ? '#ffc565' : '#fffdf3')
        dot(c, pt.x, pt.z, radius, active ? '#113c33' : '#2c7068')
      }
      c.font = '750 ' + radius * 1.23 + 'px GardenSans'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = coin ? '#583407' : active ? '#ffe5a8' : 'white'
      if (taken) {
        c.lineWidth = radius * 0.22
        c.strokeStyle = '#fff'
        trace(c, [
          p(pt.x - radius * 0.48, pt.z),
          p(pt.x - radius * 0.14, pt.z + radius * 0.33),
          p(pt.x + radius * 0.5, pt.z - radius * 0.35),
        ])
        c.stroke()
      } else c.fillText(String(i + 1), pt.x, pt.z - 0.47)
    }
    if (!mini) {
      for (const label of labels) {
        const { x, z } = map(label)
        const fs = clamp(scale * 4.35, 11, 16) + (label.major ? 3 : 0)
        c.font = `750 ${fs}px GardenSans, sans-serif`
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        const half = c.measureText(label.text).width / 2 + 5
        const offsets = [0, -fs * 1.65, fs * 1.65, -fs * 3.2, fs * 3.2]
        const y = offsets
          .map((d) => z + d)
          .find((y) => {
            if (y < 9 || y > h - 9 || x < half || x > w - half) return false
            if (
              (blossom ? [here, blossom] : [here]).some(
                (pt) => Math.abs(x - pt.x) < half + size && Math.abs(y - pt.z) < size + fs * 0.75,
              )
            )
              return false
            return !boxes.some(([bx, by, bw]) => Math.abs(x - bx) < bw + half && Math.abs(y - by) < fs + 5)
          })
        if (y === undefined) continue
        boxes.push([x, y, half])
        c.lineWidth = 4
        c.strokeStyle = '#fffdf1ef'
        c.strokeText(label.text, x, y)
        c.fillStyle = label.text === '태화강' ? '#176084' : '#174f3b'
        c.fillText(label.text, x, y)
      }
    }
    if (flower && blossom && blossom !== flower) {
      trace(c, [flower, blossom])
      c.strokeStyle = '#fff'
      c.lineWidth = 3
      c.stroke()
      c.strokeStyle = '#c5405a'
      c.lineWidth = 1.4
      c.stroke()
    }
    marker(c, here, size, player.yaw)
    if (blossom) marker(c, blossom, size)
    if (mini && (gold || this.silver) && route) return this.waypoint(walkFrom, route.points)
  }
}
