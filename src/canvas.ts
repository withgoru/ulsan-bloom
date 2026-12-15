import type { Point } from './world.ts'

export type Pen = CanvasRenderingContext2D

export function sheet(w: number, h = w) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}

export function trace(c: Pen, pts: Point[], closed = false) {
  c.beginPath()
  c.moveTo(pts[0].x, pts[0].z)
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].z)
  if (closed) c.closePath()
}

export function dot(c: Pen, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

export function fitCanvas(canvas: HTMLCanvasElement) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  const ratio = Math.min(window.devicePixelRatio, 2.5)
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
  }
  const c = canvas.getContext('2d')!
  c.setTransform(ratio, 0, 0, ratio, 0, 0)
  c.clearRect(0, 0, w, h)
  return { c, w, h }
}

export function flowerIcon(c: Pen, x: number, y: number, radius: number, shade = '#ea516d') {
  c.save()
  c.translate(x, y)
  c.scale(radius, radius)
  for (let i = 0; i < 6; i++) {
    dot(c, 0, -0.58, 0.43, shade)
    c.rotate(Math.PI / 3)
  }
  dot(c, 0, 0, 0.35, '#ffdb68')
  c.restore()
}
