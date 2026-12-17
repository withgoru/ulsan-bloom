import { Group, MeshBasicMaterial, DoubleSide } from 'three'
import { mint } from '../medal.ts'
import { sheet } from '../canvas.ts'
import { tokenBody } from '../scene/coins.ts'
import { Batch, color, tau, v } from '../scene/mesh.ts'
import { clamp, distance, p, type Point } from '../world.ts'
import {
  allIds,
  arrivalHeight,
  available,
  isGold,
  position,
  type Gold,
  type Mark,
  type MemorialRecord,
  type Route,
  type Silk,
} from './plan.ts'
import { colours } from './stories.ts'

const reliefs: Record<Gold, string> = {
  base: 'M128 165Q130 116 83 103M128 158Q93 150 78 132Q67 117 63 87Q98 85 115 101Q129 116 126 134M128 143Q125 81 193 81Q191 146 130 139L169 101M77 174Q128 154 179 174',
  ship: 'M59 132L194 124L182 151H78ZM78 129L94 114H156L163 125M159 124V95H184V124M154 95H189M96 113V89M113 112V96H142V110M67 167q10 -8 20 0t20 0t20 0t20 0t20 0t20 0',
  car: 'M78 149H63V121L87 114L107 92H151L173 114L195 123V148H180M108 149H148M95 114H172M129 94V113M107 149a14 14 0 1 1 -28 0a14 14 0 0 1 28 0M177 149a14 14 0 1 1 -28 0a14 14 0 0 1 28 0',
  petro:
    'M65 166H192M77 166V108H98V166M80 126H96M114 166V91Q123 78 134 91V166M114 111H134M114 131H134M151 166V124Q170 103 185 124V166M151 138H185M88 109V96H111M135 104H168V114',
  data: 'M83 83H173V173H83ZM105 105H151V151H105ZM108 72V82M128 72V82M148 72V82M108 174V184M128 174V184M148 174V184M70 107H83M70 128H83M70 149H83M173 107H186M173 128H186M173 149H186',
  munsu:
    'M60 105Q128 72 196 105L181 153Q128 183 75 153ZM60 105Q128 144 196 105M82 116L91 157M107 122L113 163M148 122L143 163M173 116L164 157M89 113Q128 95 167 113',
  battery:
    'M79 166V88H120V113M91 87V79H108V87M79 166H114M142 107V91H182V166H145M153 90V82H171V90M132 104L103 142H125L117 174L152 128H130Z',
  hydrogen:
    'M117 104a21 21 0 1 1 -42 0a21 21 0 1 1 42 0M181 152a21 21 0 1 1 -42 0a21 21 0 1 1 42 0M113 117L144 140M140 101H167M154 87V115M81 156H109',
  wind: 'M136 124a9 9 0 1 1 -18 0a9 9 0 1 1 18 0M120 117L85 83Q111 90 127 114M136 122L188 107Q173 125 135 129M120 131L93 164Q93 144 116 126M127 136V167M79 173q12 -6 24 0t24 0t24 0t24 0',
}
const cache = new Map<Mark, HTMLCanvasElement>()
export function stamp(id: Mark) {
  let art = cache.get(id)
  if (!art) {
    art = isGold(id) ? mint(reliefs[id]) : enamel(id)
    cache.set(id, art)
  }
  return art
}
function enamel(id: Silk) {
  const c = sheet(384)
  c.scale(1.5, 1.5)
  c.translate(128, 128)
  function round(r: number, hue: string) {
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.fillStyle = hue
    c.fill()
  }
  round(128, '#1b3442')
  round(125, '#f7eed6')
  round(119, '#283e45')
  for (let i = 0; i < 24; i++) {
    c.rotate(tau / 24)
    c.fillStyle = i % 2 ? '#fef4d3' : colours[id]
    c.beginPath()
    c.ellipse(0, 108, 9, 7, 0, 0, tau)
    c.fill()
  }
  round(101, '#fff8da')
  round(96, colours[id])
  c.fillStyle = c.strokeStyle = id === 'yellow' || id === 'white' ? '#312940' : '#fff6da'
  c.lineWidth = 4.4
  c.lineCap = 'round'
  c.lineJoin = 'round'
  // Pick up the arch of peaches, flowered cap, whiskers and extended jaw
  // of the mask the visitor will see on the island.
  c.stroke(
    new Path2D(
      'M-43 -10 Q-40 -54 -23 -50 C-22 -67 22 -67 23 -50 Q40 -54 43 -10 Z M-8 -12 V-44 H8 V-12 M-7 -33 H7 M-7 -23 H7 M-44 -26 C-80 -25 -90 0 -69 -2 L-44 -9 M44 -26 C80 -25 90 0 69 -2 L44 -9 M-40 -30 C-46 -94 46 -94 40 -30',
    ),
  )
  c.stroke(
    new Path2D(
      'M-41 -9 C-42 5 -49 23 -34 38 Q-23 48 -21 60 C-19 81 19 81 21 60 Q23 48 34 38 C49 23 42 5 41 -9 M-3 5 Q-17 28 5 20 M-14 40 Q0 51 14 40 M-4 58 H4',
    ),
  )
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    c.fill(
      new Path2D(
        'M5 5 Q21 -7 33 5 L31 10 Q22 5 6 10 Z M11 16 Q20 8 29 17 Q19 20 11 16 M0 28 Q31 21 25 42 Q19 31 0 34',
      ),
    )
    c.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6,
        x = 41 + 8.2 * Math.cos(a),
        y = -31 + 8.2 * Math.sin(a)
      c.moveTo(x + 5, y)
      c.arc(x, y, 5, 0, tau)
    }
    c.fill()
    for (const [x, y] of [
      [15, -74],
      [36, -59],
    ]) {
      c.beginPath()
      c.arc(x, y, 5.9, 0, tau)
      c.fill()
    }
    c.restore()
  }
  return c.canvas
}

function arrow() {
  const g = new Batch()
  for (const s of [-1, 1]) {
    const x = s * 0.21
    g.quad(v(0, 0, -0.2), v(0, 0, -0.04), v(x, 0, 0.135), v(x, 0, -0.025), color('#ffe27b'), color('#fffddd'))
  }
  return g.build(
    new MeshBasicMaterial({ side: DoubleSide, vertexColors: true, transparent: true, depthWrite: false }),
  )
}
export class Trail {
  root = new Group()
  private markers = allIds.map((id) => {
    const at = position[id]
    const token = tokenBody(at, stamp(id))
    token.group.position.y = arrivalHeight(at)
    if (!isGold(id)) token.halo.material.color.set(colours[id])
    return { id, at, ...token }
  })
  private track = Array.from({ length: 12 }, arrow)
  constructor() {
    this.root.add(...this.markers.map((m) => m.group), ...this.track)
  }
  update(record: MemorialRecord, selected: Mark | undefined, path: Route, seconds: number) {
    const pose = record.pose
    this.markers.forEach(({ id, at, group, item, stars, halo }, i) => {
      const d = distance(pose, at)
      group.visible = available(record, id) && (d < 41 || id === selected)
      if (!group.visible) return
      const t = seconds * 1.92 + i
      group.rotation.y = Math.atan2(pose.x - at.x, pose.z - at.z)
      item.position.y = 1.38 + Math.sin(t) * 0.115
      item.rotation.y = 0.54 * Math.sin(t * 0.7)
      item.scale.setScalar((selected === id ? 1.11 : 1) * clamp(d / 15, 1, 1.62))
      halo.scale.setScalar(1 + 0.07 * Math.cos(t))
      stars.rotation.z = t * 0.22
      stars.material.opacity = 0.74 + 0.26 * Math.sin(t * 2)
    })
    let next = 1
    let start: Point = pose
    let gap = 1.24 + ((seconds * 0.75) % 1.27)
    for (const arrow of this.track) arrow.visible = false
    for (const arrow of this.track) {
      while (next < path.length && gap > distance(start, path[next])) {
        gap -= distance(start, path[next])
        start = path[next++]
      }
      if (next >= path.length) break
      const b = path[next],
        len = distance(start, b)
      if (next === path.length - 1 && len - gap < 0.89) break
      const step = p(start.x + ((b.x - start.x) * gap) / len, start.z + ((b.z - start.z) * gap) / len)
      const drop = (arrivalHeight(b) - arrivalHeight(start)) / len
      arrow.position.set(step.x, arrivalHeight(step) + 0.071, step.z)
      arrow.rotation.set(Math.atan(drop), Math.atan2(start.x - b.x, start.z - b.z), 0, 'YXZ')
      arrow.visible = true
      gap += 1.27
    }
    for (const arrow of this.track)
      if (!selected || distance(arrow.position, pose) > 16) arrow.visible = false
  }
}
