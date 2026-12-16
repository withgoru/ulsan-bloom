import { fitCanvas } from './canvas.ts'
import { flowerTint } from './drawing.ts'
import {
  entries,
  Focus,
  isSpot,
  nearSpot,
  pages,
  ribbonReady,
  spotInView,
  type Animal,
  type Page,
  type Spot,
} from './field.ts'
import { constellation, inkBorder, star } from './fieldArt.ts'
import type { Look } from './looks.ts'
import type { Garden } from './scene/index.ts'
import type { Sound } from './sound.ts'
import type { Bloom } from './storage.ts'
import { $ } from './ui.ts'
import { bearing, clamp, distance, tower, type Pose } from './world.ts'

const clues = {
  stars: '유리 바닥을 내려다보며 멈춰 보세요',
  chime: '마루 안쪽에서 기둥 사이로 강을 담아 보세요',
  glow: '대나무 사이로 하늘을 올려다보세요',
}
const holding = {
  stars: '강물에 별이 떠올라요',
  chime: '바람이 처마 끝에 닿아요',
  glow: '대숲에 빛이 스며들어요',
}
const duration = { stars: 8.6, chime: 5.5, glow: 8.4 }
type Reaction = { id: Page; age: number; pose: Pose; first: boolean }

export class Fieldwork {
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private overlay = $<HTMLCanvasElement>('field-art')
  private hint = $('field-hint')
  private focus = new Focus()
  private subject?: Animal
  private lastScan = -Infinity
  private zoomHelp = 0
  private latch?: Spot
  private active?: Reaction
  private tint: readonly [string, string] = ['분홍', '#f36183']
  private sound: Sound
  private save: () => void
  latest?: Page
  constructor(sound: Sound, save: () => void) {
    this.sound = sound
    this.save = save
  }
  private counter(bloom: Bloom) {
    const count = pages.filter((id) => bloom.notes?.[id]).length
    $('field-count').textContent = count + ' / ' + pages.length
    $('field-open').setAttribute('aria-label', `관찰 수첩 열기, ${pages.length}개 중 ${count}개 발견`)
  }
  begin(scene: Garden, bloom: Bloom) {
    this.pause()
    this.latest = this.latch = this.active = undefined
    scene.chime.age = scene.lights.age = -1
    if (bloom.flower) this.tint = flowerTint(bloom.flower)
    this.counter(bloom)
  }
  pause() {
    this.lastScan = -Infinity
    this.subject = undefined
    this.zoomHelp = 0
    this.focus.reset()
    this.overlay.hidden = this.hint.hidden = true
    $('field-open').classList.remove('recorded')
  }
  private caption(label: string, progress?: number, direction?: number) {
    if ($('field-text').textContent !== label) $('field-text').textContent = label
    this.hint.hidden = false
    const arrow = $('field-direction')
    arrow.hidden = direction === undefined
    if (direction !== undefined) arrow.style.transform = 'rotate(' + direction + 'rad)'
    $('field-progress').hidden = progress === undefined
    if (progress !== undefined) $('field-progress').style.transform = 'scaleX(' + progress + ')'
    this.hint.classList.toggle('noted', !!this.active)
  }
  private record(id: Page, scene: Garden, bloom: Bloom, look: Look, frame: number) {
    const { pose } = bloom
    const notes = (bloom.notes ??= {})
    const first = !notes[id]
    if (first) {
      notes[id] = {
        pose: { ...pose },
        look,
        frame,
        date: Date.now(),
        aspect: scene.camera.aspect,
        zoom: scene.camera.zoom,
      }
      this.counter(bloom)
      this.save()
    }
    this.latest = id
    this.active = { id, age: 0, pose: { ...pose }, first }
    $('field-open').classList.add('recorded')
    if (isSpot(id)) this.latch = id
    if (id === 'glow') scene.lights.ignite(pose, this.tint[1])
    if (id === 'chime') this.sound.windBell()
    else if (isSpot(id)) this.sound.chime()
    else this.sound.arrival()
    this.subject = undefined
    this.lastScan = -Infinity
  }
  private play(scene: Garden, bloom: Bloom, dt: number) {
    const a = this.active!,
      { id, first, pose: origin } = a
    const { pose } = bloom
    const t = (a.age += clamp(dt, 0, 0.35))
    const still = this.reduced.matches
    const length = isSpot(id) ? duration[id] : 3.14
    if (t >= length || (isSpot(id) && distance(pose, origin) > 5.2)) {
      scene.chime.age = scene.lights.age = -1
      this.active = undefined
      this.pause()
      return
    }
    if (!isSpot(id)) {
      this.overlay.hidden = false
      const { c, w, h } = fitCanvas(this.overlay)
      inkBorder(c, w, h, still ? Math.max(t, 1) : t)
      this.caption(
        t > 1.45 && ribbonReady(bloom.notes)
          ? '네 동물을 만났어요 · 사진에 흔적 띠를 넣을 수 있어요'
          : entries[id].name + ' · 관찰 수첩에 그렸어요',
      )
      return
    }
    // Keep the discovery and its bearing readable even without a travelling
    // particle or swinging pendant. The reaction clock still runs normally.
    if (id === 'chime') scene.chime.age = still ? 1.34 : t
    if (id === 'glow') scene.lights.age = still ? (t < 5.35 ? 3.1 : -1) : t
    const goal = id === 'stars' ? tower : id === 'glow' ? bloom.site : undefined
    const turn = goal ? bearing(pose, goal) - pose.yaw : 0
    if (id === 'stars') {
      this.overlay.hidden = false
      const { c, w, h } = fitCanvas(this.overlay)
      const point = scene.glint(origin)
      if (point.visible && pose.pitch < -0.2 && (!still || t <= 5.38)) {
        constellation(
          c,
          point.x * w,
          point.y * h,
          Math.min(w * 0.47, h * 0.77) * Math.min(scene.camera.zoom, 1.52),
          still ? 3.4 : t,
          turn,
        )
      }
      if (t > 5.38) {
        const r = still ? 1 : clamp((t - 5.38) * 2.3, 0, 1)
        c.globalAlpha = r * clamp((length - t) * 1.7, 0, 1)
        star(c, w * 0.5 + Math.sin(turn) * w * 0.31 * r, h * 0.52 - Math.cos(turn) * h * 0.25 * r, h * 0.035)
      }
    } else this.overlay.hidden = true
    if (goal && t > 5.35) {
      const title = id === 'stars' ? '마지막 별빛 · 태화강 전망대' : '내 꽃 · ' + bloom.site!.name
      this.caption(title + '  ' + Math.round(distance(pose, goal)) + ' m', undefined, turn)
    } else {
      const title = id === 'glow' ? this.tint[0] + ' 꽃빛이 내려요' : entries[id].name
      this.caption(title + (first && t > 1.74 ? ' · 수첩에 담았어요' : ''))
    }
  }
  tick(scene: Garden, bloom: Bloom, look: Look, t: number, dt: number, walking: boolean, changed: boolean) {
    const { pose, found, notes } = bloom
    const zoom = scene.camera.zoom
    const spot = spotInView(pose, found && !!bloom.site)
    if (this.latch && this.latch !== spot) this.latch = undefined
    if (this.active) return this.play(scene, bloom, dt)
    let target: Page | undefined
    if (zoom >= 2 && !ribbonReady(notes)) {
      if (t - this.lastScan >= 94 || changed) {
        this.subject = scene.observe(notes, this.subject)
        this.lastScan = t
      }
      target = this.subject
      this.zoomHelp += Math.min(0.35, dt)
    } else {
      this.subject = undefined
      this.lastScan = -Infinity
      this.zoomHelp = 0
      if (this.focus.id && !isSpot(this.focus.id)) this.focus.reset()
    }
    if (!target && !walking && !this.latch) target = spot
    const completed = this.focus.advance(target, dt)
    if (completed) {
      this.record(completed, scene, bloom, look, t)
      return this.play(scene, bloom, 0)
    }
    const id = this.focus.id
    if (id === 'stars' || (spot === 'stars' && walking)) {
      this.overlay.hidden = false
      const { c, w, h } = fitCanvas(this.overlay)
      const at = scene.glint(pose)
      star(c, w * at.x, h * at.y, h * (this.reduced.matches ? 0.017 : 0.014 + 0.008 * Math.cos(t * 0.005)))
    } else this.overlay.hidden = true
    if (id) {
      this.caption(isSpot(id) ? holding[id] : entries[id].name + ' 관찰 중', this.focus.fraction)
    } else {
      const here = nearSpot(pose, found)
      if (here && !notes?.[here]) this.caption(clues[here])
      else if (zoom >= 2 && this.zoomHelp < 4 && !ribbonReady(notes))
        this.caption('동물이나 물보라를 2초간 바라보세요')
      else this.hint.hidden = true
    }
  }
}
