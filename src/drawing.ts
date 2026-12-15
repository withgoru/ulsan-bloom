import { sheet } from './canvas.ts'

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

export async function imageFrom(blob: Blob) {
  const img = new Image()
  const url = URL.createObjectURL(blob)
  try {
    img.src = url
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Crop only the transparent margin. Leave a guard band for mipmaps in 3D.
export function trim(img: HTMLImageElement | HTMLCanvasElement) {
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

export class Drawing {
  color = '#f36183'
  size = 26
  erase = false
  private canvas: HTMLCanvasElement
  private undoList: ImageData[] = []
  private redoList: ImageData[] = []
  private pointer?: number
  private last = { x: 0, y: 0 }
  private state: () => void

  constructor(canvas: HTMLCanvasElement, state: () => void) {
    this.canvas = canvas
    this.state = state
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || this.pointer !== undefined) return
      e.preventDefault()
      this.remember()
      this.pointer = e.pointerId
      canvas.setPointerCapture(e.pointerId)
      this.last = this.point(e)
      this.stroke(e)
      this.state()
    })
    canvas.addEventListener('pointermove', (e) => {
      if (this.pointer !== e.pointerId) return
      const events = e.getCoalescedEvents?.()
      for (const ev of events?.length ? events : [e]) this.stroke(ev)
    })
    canvas.addEventListener('pointerup', (e) => {
      if (this.pointer !== e.pointerId) return
      this.stroke(e)
      this.stop()
    })
    for (const type of ['lostpointercapture', 'pointercancel'] as const) {
      canvas.addEventListener(type, (e) => {
        if (e.pointerId === this.pointer) this.stop()
      })
    }
  }

  private get pen() {
    return this.canvas.getContext('2d', { willReadFrequently: true })!
  }
  private point(e: PointerEvent) {
    const b = this.canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - b.x) * this.canvas.width) / b.width,
      y: ((e.clientY - b.y) * this.canvas.height) / b.height,
    }
  }
  private stroke(e: PointerEvent) {
    const pt = this.point(e),
      c = this.pen
    c.globalCompositeOperation = this.erase ? 'destination-out' : 'source-over'
    c.lineWidth = this.size
    c.lineCap = 'round'
    c.strokeStyle = this.color
    c.beginPath()
    if (pt.x === this.last.x && pt.y === this.last.y) {
      // A tap has no segment, and a zero-length stroke is not portable.
      c.arc(pt.x, pt.y, this.size / 2, 0, Math.PI * 2)
      c.fillStyle = this.color
      c.fill()
    } else {
      c.moveTo(this.last.x, this.last.y)
      c.lineTo(pt.x, pt.y)
      c.stroke()
    }
    this.last = pt
  }
  stop() {
    const id = this.pointer
    this.pointer = undefined
    if (id !== undefined && this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id)
  }
  get canUndo() {
    return !!this.undoList.length
  }
  get canRedo() {
    return !!this.redoList.length
  }
  private snapshot() {
    return this.pen.getImageData(0, 0, this.canvas.width, this.canvas.height)
  }
  private remember() {
    this.undoList.push(this.snapshot())
    if (this.undoList.length > 22) this.undoList.shift()
    this.redoList = []
  }
  undo(redo = false) {
    this.stop()
    const old = (redo ? this.redoList : this.undoList).pop()
    if (!old) return
    ;(redo ? this.undoList : this.redoList).push(this.snapshot())
    this.pen.putImageData(old, 0, 0)
    this.state()
  }
  clear() {
    this.stop()
    this.remember()
    this.pen.clearRect(0, 0, this.canvas.width, this.canvas.height)
    this.state()
  }
  reset() {
    this.stop()
    this.pen.clearRect(0, 0, this.canvas.width, this.canvas.height)
    this.erase = false
    this.undoList = []
    this.redoList = []
    this.state()
  }
  async restore(art: Blob) {
    const img = await imageFrom(art)
    this.reset()
    this.pen.globalCompositeOperation = 'source-over'
    this.pen.drawImage(img, 0, 0, this.canvas.width, this.canvas.height)
  }
  async finish() {
    this.stop()
    const cut = trim(this.canvas)
    return cut && { image: cut, art: await encode(this.canvas) }
  }
}
