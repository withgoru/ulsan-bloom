import { sheet, type Pen } from './canvas.ts'
import {
  blank,
  templates,
  palette,
  validFlower,
  type Flower,
  type Paint,
  type Template,
} from './templates.ts'

export function encode(canvas: HTMLCanvasElement, format = 'image/png', quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob?.type === format) resolve(blob)
        else reject(new Error('이미지를 만들 수 없어요.'))
      },
      format,
      quality,
    )
  })
}

// Crop only the transparent margin. Leave a guard band for mipmaps in 3D.
export function trim(img: HTMLCanvasElement) {
  const { width, height } = img
  const c = sheet(width, height)
  c.drawImage(img, 0, 0)
  const bytes = c.getImageData(0, 0, width, height).data
  let x0 = width,
    y0 = height,
    x1 = -1,
    y1 = -1
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (!bytes[(y * width + x) * 4 + 3]) continue
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
    }
  if (x1 < 0) return null
  const out = sheet(x1 - x0 + 5, y1 - y0 + 5)
  out.drawImage(img, 2 - x0, 2 - y0)
  return out.canvas
}

// Both hit testing and rasterization use exactly the same closed paths in a
// 512-unit coordinate system. Veins are decorative and never split an area.
const size = 512
function compile(template: Template) {
  return template.areas.map(({ path, lines, axis, center, rotate }) => {
    const [x, y, s] = center ?? [0, 0, 1]
    const transform = new DOMMatrix()
      .translate(x, y)
      .rotate(rotate ?? 0)
      .scale(s)
    const shape = (data: string) => {
      const out = new Path2D()
      out.addPath(new Path2D(data), transform)
      return out
    }
    const [ax, ay, bx, by] = axis
    return {
      outline: shape(path),
      veins: lines && shape(lines),
      a: transform.transformPoint({ x: ax, y: ay }),
      b: transform.transformPoint({ x: bx, y: by }),
      radial: ax === 0 && ay === 0,
    }
  })
}
const shapes = new Map<string, ReturnType<typeof compile>>()
function regions(id: string) {
  if (!shapes.has(id)) shapes.set(id, compile(templates.find((t) => t.id === id)!))
  return shapes.get(id)!
}
function ink(c: Pen, region: ReturnType<typeof compile>[number], paint: Paint | null) {
  if (!paint) return '#fffefa'
  const [start, end] = paint
  if (end === undefined) return palette[start][1]
  const { a, b, radial } = region
  const gradient = radial
    ? c.createRadialGradient(a.x, a.y, 0, a.x, a.y, Math.hypot(b.x - a.x, b.y - a.y))
    : c.createLinearGradient(a.x, a.y, b.x, b.y)
  gradient.addColorStop(0, palette[start][1])
  gradient.addColorStop(1, palette[end][1])
  return gradient
}

export function renderFlower(c: Pen, flower: Flower, focus = -1) {
  c.save()
  c.setTransform(c.canvas.width / size, 0, 0, c.canvas.height / size, 0, 0)
  c.clearRect(0, 0, size, size)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  regions(flower.template).forEach((region, i) => {
    const { outline, veins } = region
    const paint = flower.fills[i]
    c.fillStyle = ink(c, region, paint)
    c.fill(outline)
    if (veins) {
      c.save()
      c.clip(outline)
      c.strokeStyle = paint?.includes(11) ? 'rgba(255,254,231,.48)' : 'rgba(81,69,50,.28)'
      c.lineWidth = 2.1
      c.stroke(veins)
      c.restore()
    }
    c.lineWidth = paint ? 3.2 : 3.6
    c.strokeStyle = paint ? 'rgba(60,46,39,.64)' : '#51695f'
    c.stroke(outline)
    if (focus === i) {
      c.lineWidth = 8
      c.strokeStyle = '#fff'
      c.stroke(outline)
      c.lineWidth = 5
      c.strokeStyle = '#00675c'
      c.setLineDash([11, 7])
      c.stroke(outline)
      c.setLineDash([])
    }
  })
  c.restore()
}

// Rasterize the closed shapes as region IDs, so a tiny centre and a large
// petal do not have the same weight. A gradient splits its area equally.
export function flowerTint(flower: Flower) {
  const c = sheet(128)
  c.scale(128 / size, 128 / size)
  regions(flower.template).forEach(({ outline }, i) => {
    c.fillStyle = 'rgb(' + (i + 1) + ',0,0)'
    c.fill(outline)
  })
  const data = c.getImageData(0, 0, 128, 128).data
  const area = flower.fills.map(() => 0)
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 200 && data[i]) area[data[i] - 1]++
  const weights = new Map<number, number>()
  flower.fills.forEach((paint, i) => {
    if (paint) for (const id of paint) weights.set(id, (weights.get(id) ?? 0) + area[i] / paint.length)
  })
  const key = [...weights].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
  return palette[key]
}

// The editable canvas, thumbnail, and saved PNG are never inputs to the
// garden or postcard. Reconstruct from whitelisted areas and colors only.
export async function artwork(flower?: Flower) {
  if (!validFlower(flower)) return null
  const c = sheet(size * 2)
  renderFlower(c, flower)
  const image = trim(c.canvas)
  return image && { flower, image, art: await encode(c.canvas) }
}
type Draft = { current: Flower; past: Flower[]; future: Flower[] }

export class Drawing {
  color: Paint = [0]
  erase = false
  private canvas: HTMLCanvasElement
  private drafts = new Map<string, Draft>()
  private template = templates[0]
  private pointer?: { id: number; x: number; y: number; area: number }
  private focus = -1
  private state: () => void

  constructor(canvas: HTMLCanvasElement, state: () => void) {
    this.canvas = canvas
    this.state = state
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary || this.pointer) return
      e.preventDefault()
      const area = this.hit(e)
      if (this.focus !== -1) this.blur()
      if (area < 0) return
      this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, area }
      canvas.setPointerCapture(e.pointerId)
    })
    canvas.addEventListener('pointermove', (e) => {
      if (this.pointer?.id === e.pointerId && this.dragged(e)) this.stop()
      if (e.pointerType === 'mouse') canvas.style.cursor = this.hit(e) < 0 ? 'default' : 'pointer'
    })
    canvas.addEventListener('pointerup', (e) => {
      const down = this.pointer
      if (down?.id !== e.pointerId) return
      const tap = !this.dragged(e) && down.area === this.hit(e)
      this.stop()
      if (tap) this.apply(down.area)
    })
    for (const type of ['lostpointercapture', 'pointercancel'] as const) {
      canvas.addEventListener(type, (e) => {
        if (e.pointerId === this.pointer?.id) this.stop()
      })
    }
    canvas.addEventListener('focus', () => {
      this.focus = 0
      this.refresh()
    })
    canvas.addEventListener('blur', () => this.blur())
    canvas.addEventListener('keydown', (e) => {
      const count = this.template.areas.length
      if (e.key === 'Enter' || e.key === ' ') this.apply(Math.max(0, this.focus))
      else if (e.key.startsWith('Arrow')) {
        const back = e.key === 'ArrowLeft' || e.key === 'ArrowUp'
        this.focus = (this.focus + (back ? -1 : 1) + count) % count
        this.refresh()
      } else return
      e.preventDefault()
      e.stopPropagation()
    })
  }
  private blur() {
    this.focus = -1
    this.refresh()
  }
  private get draft() {
    const id = this.template.id
    if (!this.drafts.has(id)) this.drafts.set(id, { current: blank(this.template), past: [], future: [] })
    return this.drafts.get(id)!
  }
  get flower() {
    return this.draft.current
  }
  get dirty() {
    return [...this.drafts.values()].some((d) => d.current.fills.some(Boolean))
  }
  get canUndo() {
    return !!this.draft.past.length
  }
  get canRedo() {
    return !!this.draft.future.length
  }
  private refresh() {
    this.canvas.setAttribute(
      'aria-label',
      this.template.name + ' 색칠 도안' + (this.focus < 0 ? '' : ' · ' + (this.focus + 1) + '번 면'),
    )
    renderFlower(this.canvas.getContext('2d')!, this.flower, this.focus)
    this.state()
  }
  private hit(e: PointerEvent) {
    const b = this.canvas.getBoundingClientRect()
    const x = ((e.clientX - b.left) * size) / b.width,
      y = ((e.clientY - b.top) * size) / b.height
    const c = this.canvas.getContext('2d')!
    const areas = regions(this.template.id)
    for (let i = areas.length - 1; i >= 0; i--) if (c.isPointInPath(areas[i].outline, x, y)) return i
    return -1
  }
  private dragged(e: PointerEvent) {
    return Math.hypot(e.clientX - this.pointer!.x, e.clientY - this.pointer!.y) > 10
  }
  stop() {
    const id = this.pointer?.id
    this.pointer = undefined
    if (id !== undefined && this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id)
  }
  private apply(index: number) {
    const paint = this.erase ? null : this.color
    const fills = this.flower.fills.slice()
    const before = fills[index]
    if (before?.[0] === paint?.[0] && before?.[1] === paint?.[1]) return
    fills[index] = paint
    this.change(fills)
  }
  private change(fills: Flower['fills']) {
    this.stop()
    const d = this.draft
    d.past.push(d.current)
    if (d.past.length > 40) d.past.shift()
    d.future = []
    d.current = { ...d.current, fills }
    this.refresh()
  }
  undo(redo = false) {
    this.stop()
    const d = this.draft
    const previous = (redo ? d.future : d.past).pop()
    if (!previous) return
    const dest = redo ? d.past : d.future
    dest.push(d.current)
    d.current = previous
    this.refresh()
  }
  clear() {
    if (this.flower.fills.some(Boolean)) this.change(blank(this.template).fills)
  }
  fillEmpty() {
    this.erase = false
    if (this.flower.fills.includes(null)) this.change(this.flower.fills.map((p) => p ?? this.color))
  }
  choose(template: Template) {
    this.stop()
    this.focus = -1
    this.template = template
    this.refresh()
  }
  reset(restore?: Flower) {
    this.drafts.clear()
    this.erase = false
    this.color = [0]
    const t = templates.find((t) => t.id === restore?.template) ?? templates[0]
    if (validFlower(restore)) this.drafts.set(t.id, { current: restore, past: [], future: [] })
    this.choose(t)
  }
  finish() {
    this.stop()
    return artwork(this.flower)
  }
}
