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
  type Path,
  type Point,
  type Pose,
} from './world.ts'
import { trees } from './walk.ts'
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

export class GardenMap {
  private art = baseLayer()
  private zoom = 1
  private focus: Point = { ...center }
  private scale = 1
  private route: (from: Point) => Path
  private flower: Point

  constructor(flower: Point, route: (from: Point) => Path) {
    this.flower = flower
    this.route = route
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

  paint(el: HTMLCanvasElement, player: Pose, mini: boolean) {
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
    const route = this.route(player)
    if (route.points.length > 1) {
      trace(c, route.points.map(map))
      c.lineWidth = mini ? 2.7 : 3.4
      c.strokeStyle = '#c5405a'
      c.setLineDash([0.2, mini ? 5 : 6])
      c.stroke()
      c.setLineDash([])
    }
    const here = map(player),
      flower = map(this.flower)
    const size = mini ? clamp(w / 12, 9, 14) : clamp(w / 74, 11, 18)
    if (!mini) {
      const boxes: number[][] = []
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
              [here, flower].some(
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
    } else {
      const d = distance(here, flower)
      const r = w / 2 - size * 1.45
      if (d > r) {
        flower.x = here.x + ((flower.x - here.x) * r) / d
        flower.z = here.z + ((flower.z - here.z) * r) / d
      }
    }
    marker(c, here, size, player.yaw)
    if (distance(here, flower) < size * 1.85) {
      // At the flower, retain both symbols without changing the indicated anchor.
      const x = flower.x + size * 1.5,
        y = flower.z - size * 1.8
      trace(c, [flower, p(x, y)])
      c.strokeStyle = '#fff'
      c.lineWidth = 2
      c.stroke()
      marker(c, p(x, y), size)
    } else marker(c, flower, size)
  }
}
