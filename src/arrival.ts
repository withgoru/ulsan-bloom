import { fitCanvas, dot } from './canvas.ts'
import type { Garden } from './scene/index.ts'
import { clamp } from './world.ts'

type Projection = ReturnType<Garden['projection']>

// Keep the effect in screen space, following the flower's projected scale.
// The camera and the original transparent drawing remain clean for the JPG.
export class Arrival {
  private canvas: HTMLCanvasElement
  private age = 0
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
  }
  begin() {
    this.age = 0
    this.canvas.hidden = false
  }
  end() {
    if (this.canvas.hidden) return
    this.canvas.hidden = true
    // Release the full-screen backing store after the one-off greeting.
    this.canvas.width = this.canvas.height = 1
  }
  paint(seconds: number, flower: Projection) {
    if (this.canvas.hidden) return
    this.age += Math.min(seconds, 0.14)
    if (this.age >= 2.25 || !flower.visible) return this.end()
    const { c } = fitCanvas(this.canvas)
    const r = Math.max(24, flower.radius)
    const t = this.reduced.matches ? 0.41 : this.age / 2.25
    const alpha = clamp((1 - t) * 3, 0, 1)
    c.translate(flower.x, flower.y)
    const halo = c.createRadialGradient(0, 0, r * 0.55, 0, 0, r * 1.94)
    halo.addColorStop(0, '#fff2a800')
    halo.addColorStop(0.28, '#fff5bdbf')
    halo.addColorStop(0.59, '#ffd67368')
    halo.addColorStop(1, '#fadb8200')
    c.fillStyle = halo
    c.globalAlpha = alpha
    c.fillRect(-2 * r, -2 * r, 4 * r, 4 * r)
    c.lineWidth = clamp(r * 0.027, 1.45, 4)
    for (const delay of [0, 0.18]) {
      const f = clamp((t - delay) * 1.6, 0, 1)
      if (!f) continue
      c.globalAlpha = (1 - f) * 0.88
      c.strokeStyle = '#fffdde'
      c.beginPath()
      c.arc(0, 0, r * (1.01 + 1.31 * (1 - (1 - f) ** 2)), 0, 2 * Math.PI)
      c.stroke()
    }
    c.shadowBlur = 9
    c.shadowColor = '#ffd96a'
    for (let i = 0; i < 32; i++) {
      const progress = clamp((t - (i % 6) * 0.034) * 1.2, 0, 1)
      const angle = i * 2.4 + progress * 0.31
      const dist = r * (0.96 + progress * (0.69 + (i % 5) * 0.29))
      const x = Math.cos(angle) * dist,
        y = Math.sin(angle) * dist - r * progress * 0.66
      c.globalAlpha = Math.min(1, Math.sin(progress * Math.PI) * 2.6) * alpha
      if (i % 3) {
        dot(c, x, y, clamp(r * 0.032, 1.8, 4) * (1 - progress * 0.5), i % 2 ? '#fff9c8' : '#ffda73')
      } else {
        const s = clamp(r * 0.157, 6, 19) * (0.77 + 0.28 * Math.sin(i + progress * 16))
        c.save()
        c.translate(x, y)
        c.rotate(Math.sin(i) * 0.23)
        c.scale(s * 0.77, s)
        c.beginPath()
        c.moveTo(0, -1)
        c.quadraticCurveTo(0.1, -0.09, 1, 0)
        c.quadraticCurveTo(0.1, 0.08, 0, 1)
        c.quadraticCurveTo(-0.1, 0.08, -1, 0)
        c.quadraticCurveTo(-0.1, -0.09, 0, -1)
        c.fillStyle = '#ffffee'
        c.fill()
        c.restore()
      }
    }
    c.globalAlpha = 1
    c.shadowBlur = 0
  }
}
