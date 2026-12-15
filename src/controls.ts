import { $, button } from './ui.ts'
import { advance, turn } from './walk.ts'
import { clamp, distance, p, type Point, type Pose } from './world.ts'
import type { Place } from './places.ts'
import type { GardenMap } from './map.ts'

type Look = { id: number; x: number; y: number; travel: number }

export class Controls {
  private keys = new Set<string>()
  private stick?: number
  private move = p(0, 0)
  private look?: Look
  private touches = new Map<number, Point>()
  private keysEnabled: () => boolean

  constructor(active: () => boolean, pose: () => Pose, tap: (x: number, y: number) => void) {
    this.keysEnabled = active
    const view = $('view'),
      pad = $('pad')
    const movement = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'KeyW', 'KeyA', 'KeyS', 'KeyD']
    window.addEventListener('keydown', (e) => {
      if (!active() || !movement.includes(e.code) || e.altKey || e.metaKey || e.ctrlKey) return
      e.preventDefault()
      if (!e.repeat) this.keys.add(e.code)
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))

    const movePad = (e: PointerEvent) => {
      if (this.stick !== e.pointerId) return
      const b = pad.getBoundingClientRect(),
        r = 0.33 * b.width
      const x = e.clientX - b.x - b.width / 2,
        z = e.clientY - b.y - b.height / 2
      const scale = 1 / Math.max(r, Math.hypot(x, z))
      this.move = p(x * scale, -z * scale)
      $('stick').style.transform = `translate(${this.move.x * r}px,${-this.move.z * r}px)`
    }
    pad.onpointerdown = (e) => {
      if (!active() || this.stick !== undefined || e.button !== 0) return
      e.preventDefault()
      this.stick = e.pointerId
      pad.setPointerCapture(e.pointerId)
      movePad(e)
    }
    pad.onpointermove = movePad
    view.onpointerdown = (e) => {
      if (!active() || this.look || e.button !== 0) return
      e.preventDefault()
      view.setPointerCapture(e.pointerId)
      this.look = { id: e.pointerId, x: e.clientX, y: e.clientY, travel: 0 }
    }
    view.onpointermove = (e) => {
      if (!active() || this.look?.id !== e.pointerId) return
      const dx = e.clientX - this.look.x,
        dy = e.clientY - this.look.y
      this.look.travel += Math.hypot(dx, dy)
      this.look.x = e.clientX
      this.look.y = e.clientY
      turn(pose(), dx, dy, clamp(2.85 / view.clientWidth, 0.0025, 0.0075))
    }
    view.onpointerup = (e) => {
      if (this.look?.id !== e.pointerId) return
      const isTap = this.look.travel < 9
      this.look = undefined
      if (isTap && active()) tap(e.clientX, e.clientY)
    }
    for (const name of ['lostpointercapture', 'pointercancel', 'pointerup'] as const) {
      pad.addEventListener(name, (e) => {
        if (this.stick === e.pointerId) this.resetPad()
      })
      view.addEventListener(name, (e) => {
        if (this.look?.id === e.pointerId) this.look = undefined
      })
    }
    view.oncontextmenu = (e) => e.preventDefault()
  }
  private resetPad() {
    this.stick = undefined
    this.move = p(0, 0)
    $('stick').style.transform = ''
  }
  stop() {
    this.resetPad()
    this.look = undefined
    this.keys.clear()
    this.touches.clear()
  }
  update(pose: Pose, seconds: number, elevated = false) {
    if (!this.keysEnabled()) return
    const axis = (key: string, arrow: string) => Number(this.keys.has(key) || this.keys.has(arrow))
    const right = axis('KeyD', 'ArrowRight') - axis('KeyA', 'ArrowLeft') + this.move.x
    const forward = axis('KeyW', 'ArrowUp') - axis('KeyS', 'ArrowDown') + this.move.z
    if (elevated) turn(pose, right, -forward, Math.min(0.18, seconds) * 1.31)
    else advance(pose, right, forward, seconds)
  }
  setupMap(getMap: () => GardenMap, paint: () => void, select: (place: Place) => void) {
    let tap: Point | undefined
    const chart = $('chart')
    button('plus').onclick = () => {
      getMap().magnify(1.4)
      paint()
    }
    button('minus').onclick = () => {
      getMap().magnify(1 / 1.4)
      paint()
    }
    button('fit').onclick = () => {
      getMap().reset()
      paint()
    }
    chart.onwheel = (e) => {
      e.preventDefault()
      const b = chart.getBoundingClientRect()
      getMap().magnify(
        Math.exp(-e.deltaY * 0.0018),
        e.clientX - b.left - b.width / 2,
        e.clientY - b.top - b.height / 2,
      )
      paint()
    }
    chart.onpointerdown = (e) => {
      if (e.button !== 0) return
      tap = this.touches.size ? undefined : p(e.clientX, e.clientY)
      chart.setPointerCapture(e.pointerId)
      this.touches.set(e.pointerId, p(e.clientX, e.clientY))
    }
    chart.onpointermove = (e) => {
      const prev = this.touches.get(e.pointerId)
      if (!prev) return
      const now = p(e.clientX, e.clientY)
      if (tap && distance(tap, now) > 6) tap = undefined
      if (this.touches.size === 1) getMap().pan(now.x - prev.x, now.z - prev.z)
      else if (this.touches.size === 2) {
        const other = [...this.touches.values()].find((at) => at !== prev)!
        const b = chart.getBoundingClientRect()
        getMap().magnify(
          distance(now, other) / Math.max(1, distance(prev, other)),
          (now.x + other.x - b.width) / 2 - b.left,
          (now.z + other.z - b.height) / 2 - b.top,
        )
      }
      this.touches.set(e.pointerId, now)
      paint()
    }
    chart.onpointerup = (e) => {
      if (!tap || !this.touches.has(e.pointerId)) return
      tap = undefined
      const b = chart.getBoundingClientRect()
      const place = getMap().pinAt(e.clientX - b.left, e.clientY - b.top)
      if (place) select(place)
    }
    chart.onlostpointercapture = (e) => this.touches.delete(e.pointerId)
  }
}
