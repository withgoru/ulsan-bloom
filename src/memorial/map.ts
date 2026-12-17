import { dot, fitCanvas, trace, type Pen } from '../canvas.ts'
import { icon } from '../icons.ts'
import { $ } from '../ui.ts'
import { clamp, distance, p, random } from '../world.ts'
import { planArt } from './ground.ts'
import { stamp } from './medals.ts'
import {
  allIds,
  available,
  bank,
  canDance,
  countGold,
  countSilk,
  crossings,
  depth,
  forest,
  goal,
  goldIds,
  has,
  isGold,
  position,
  railEdge,
  restored,
  silkIds,
  stream,
  width,
  type Mark,
  type MemorialRecord,
  type Route,
} from './plan.ts'
import { names, directions, themes } from './stories.ts'
import type { Feature } from './world.ts'

function background(done: boolean) {
  const canvas = planArt(done, true)
  const c = canvas.getContext('2d')!
  c.setTransform(canvas.width / width, 0, 0, canvas.height / depth, 0, 0)
  const rand = random(288)
  for (const { x, z, height } of forest) {
    dot(c, x, z, height * 0.33, '#31593775')
    dot(c, x - 0.39, z - 0.39, height * 0.29, rand() > 0.5 ? '#719752' : '#648750')
  }
  for (const z of crossings) {
    const a = stream(z) - bank(z) - 1.5
    c.fillStyle = '#7b5736'
    c.fillRect(a, z - 1.82, bank(z) * 2 + 3, 3.64)
    c.fillStyle = '#ffe2af'
    c.fillRect(a, z - 1.46, bank(z) * 2 + 3, 2.92)
  }
  c.lineCap = 'round'
  trace(
    c,
    Array.from({ length: 84 }, (_, i) => p(railEdge(i) + 2, i)),
  )
  c.lineWidth = 1.4
  c.strokeStyle = '#475953'
  c.stroke()
  c.setLineDash([0.5, 0.59])
  c.strokeStyle = '#e3dabb'
  c.lineWidth = 0.99
  c.stroke()
  return canvas
}
function arrow(c: Pen, x: number, y: number, r: number, heading: number) {
  c.save()
  c.translate(x, y)
  c.rotate(heading)
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(0, -r * 1.4)
  c.lineTo(r, r)
  c.lineTo(0, r * 0.52)
  c.lineTo(-r, r)
  c.closePath()
  c.fillStyle = '#12577a'
  c.strokeStyle = 'white'
  c.lineWidth = clamp(0.28 * r, 1.75, 4)
  c.fill()
  c.stroke()
  c.restore()
}

export class MemorialMap {
  private art: HTMLCanvasElement[] = []
  private spots: { x: number; z: number; id: Mark }[] = []
  private shelf = $('mem-options')
  private chart = $<HTMLCanvasElement>('mem-chart')
  private record: MemorialRecord
  private choose: (id: Feature | Mark | 'mask') => void
  constructor(record: MemorialRecord, choose: (id: Feature | Mark | 'mask') => void) {
    this.record = record
    this.choose = choose
    this.chart.onclick = (event) => {
      const a = this.chart.getBoundingClientRect(),
        q = p(event.clientX - a.x, event.clientY - a.y)
      const closest = this.spots.reduce((best, next) => (distance(q, best) < distance(q, next) ? best : next))
      if (distance(q, closest) < clamp(a.width * 0.049, 15, 32)) this.choose(closest.id)
    }
  }
  paint(path: Route, mini?: HTMLCanvasElement) {
    const rec = this.record,
      { pose } = rec
    const { c, w, h } = fitCanvas(mini ?? this.chart)
    if (!w || !h) return
    const target = goal(rec)
    const scale = mini ? w / 52 : Math.min(w / width, h / (depth + 4))
    const x0 = w * 0.5 - scale * (mini ? pose.x : width / 2)
    const y0 = h * 0.5 - scale * (mini ? pose.z : depth / 2 + 1.3)
    const x = (u: number) => x0 + u * scale,
      y = (k: number) => y0 + k * scale
    const opened = has(rec, 'base')
    this.art[+opened] ??= background(opened)
    c.fillStyle = '#63979e'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#739265'
    c.fillRect(0, 0, w, y(83))
    c.drawImage(this.art[+opened], x0, y0, width * scale, depth * scale)
    if (!mini) {
      this.spots = []
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '650 ' + clamp(scale * 2.28, 10, 16) + 'px GardenSans,sans-serif'
      c.lineWidth = 3
      c.lineJoin = 'round'
      for (const [text, u, k] of [
        ['전망대', 12, 35],
        ['숲 전망길', 19, 19],
        ['물의 정원', 69, 44],
        ['수변길', 42, 78],
        ['철길', 99, 15],
      ] as const) {
        c.strokeStyle = '#214633bb'
        c.fillStyle = '#fffcef'
        c.strokeText(text, x(u), y(k))
        c.fillText(text, x(u), y(k))
      }
      c.fillStyle = '#1b4f47'
      c.fillText('N', x(6), y(6))
    }
    c.lineJoin = 'round'
    c.lineCap = 'round'
    if (path.length > 1) {
      trace(
        c,
        path.map((a) => p(x(a.x), y(a.z))),
      )
      c.strokeStyle = '#885220'
      c.lineWidth = mini ? 3.9 : 6
      c.stroke()
      c.strokeStyle = '#fff16d'
      c.lineWidth = mini ? 2 : 3.7
      c.setLineDash(mini ? [4, 3] : [8, 5])
      c.stroke()
      c.setLineDash([])
    }
    const r = mini ? clamp(w * 0.034, 3.6, 6) : clamp(scale * 2.27, 7, 18)
    for (const id of allIds) {
      if (!available(rec, id) && !has(rec, id)) continue
      const u = x(position[id].x),
        k = y(position[id].z),
        done = has(rec, id),
        active = id === target
      if (!mini) this.spots.push({ id, x: u, z: k })
      if (active) {
        dot(c, u, k, r * 1.66, '#fff8d4')
        dot(c, u, k, r * 1.49, '#a76513')
        dot(c, u, k, r * 1.31, '#ffea8d')
      }
      if (done) {
        dot(c, u, k, r * 0.95, '#fffce0')
        dot(c, u, k, r * 0.82, '#195546')
        c.strokeStyle = 'white'
        c.lineWidth = r * 0.21
        c.beginPath()
        c.moveTo(u - r * 0.42, k)
        c.lineTo(u - r * 0.08, k + r * 0.31)
        c.lineTo(u + r * 0.46, k - r * 0.36)
        c.stroke()
      } else {
        dot(c, u, k, r * 1.05, isGold(id) ? '#ab6520' : '#203b45')
        c.drawImage(stamp(id), u - r, k - r, 2 * r, 2 * r)
      }
    }
    arrow(c, x(pose.x), y(pose.z), mini ? Math.max(5.7, r * 1.23) : r * 0.93, pose.yaw)
  }
  options() {
    const rec = this.record
    const opened = has(rec, 'base')
    const target = goal(rec)
    $('mem-tally').textContent = '금화 ' + countGold(rec) + '/9  ·  오방색 ' + countSilk(rec) + '/5'
    $('mem-map-tip').textContent = opened
      ? '코인을 눌러 길을 찾으세요. 모은 금화는 이야기를 다시 볼 수 있어요.'
      : '새싹 금화를 먼저 모으세요. 길이 열리면 여덟 곳의 금화와 처용의 오방색을 찾을 수 있어요.'
    this.shelf.replaceChildren()
    const section = (label: string) => {
      const heading = document.createElement('h3')
      heading.textContent = label
      this.shelf.append(heading)
    }
    const replay = (id: 'finish' | 'dance' | 'mask', label: string) => {
      const btn = document.createElement('button')
      btn.append(icon(id === 'mask' ? 'zoom' : 'play'), label)
      btn.className = 'playback'
      btn.onclick = () => this.choose(id)
      btn.dataset.replay = id
      this.shelf.append(btn)
    }
    if (restored(rec)) replay('finish', '완성된 정원 다시 보기')
    if (canDance(rec)) {
      replay('dance', '섬의 처용무 다시 보기')
      replay('mask', '처용탈 살펴보기')
    }
    for (const id of [...goldIds, ...silkIds]) {
      if (!opened && id !== 'base') continue
      if (id === 'base' || id === 'ship' || id === 'data') section(themes[id])
      if (id === 'blue') section('처용의 오방색 · 다섯 빛깔을 모아 공연 열기')
      const btn = document.createElement('button')
      btn.dataset.coin = id
      const done = has(rec, id)
      const badge = new Image()
      badge.src = stamp(id).toDataURL()
      badge.alt = ''
      const label = document.createElement('span')
      const info = document.createElement('small')
      info.textContent = done
        ? isGold(id)
          ? '수집 · 다시 읽기'
          : '수집 완료'
        : target === id
          ? '안내 중'
          : isGold(id)
            ? '길 찾기'
            : directions[id] + ' · 길 찾기'
      label.append(names[id], info)
      btn.append(badge, label)
      btn.classList.toggle('done', done)
      btn.classList.toggle('active', target === id)
      if (!done) btn.setAttribute('aria-pressed', String(id === target))
      if (done && !isGold(id)) btn.disabled = true
      btn.onclick = () => this.choose(id)
      this.shelf.append(btn)
    }
    this.shelf.parentElement!.scrollTop = 0
  }
  dispose() {
    this.chart.onclick = null
    this.shelf.replaceChildren()
  }
}
