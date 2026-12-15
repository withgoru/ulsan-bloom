import { sheet, dot, flowerIcon } from './canvas.ts'
import { encode } from './drawing.ts'
import { clamp, coords, type Site } from './world.ts'

export function postcard(frame: HTMLCanvasElement, original: HTMLCanvasElement, site: Site) {
  const width = 1600,
    height = Math.round((width * frame.height) / frame.width)
  const c = sheet(width, height + 228)
  // The WebGL buffer is copied synchronously, in the same task as the render.
  c.drawImage(frame, 0, 0, width, height)
  c.translate(0, height)
  c.fillStyle = '#fffdf2'
  c.fillRect(0, 0, width, 228)
  c.fillStyle = '#176249'
  c.fillRect(0, 0, width, 6)
  dot(c, 128, 117, 87, '#ecf0da')
  dot(c, 128, 117, 81, '#e5efe7')
  const size = clamp(132 / Math.max(original.width, original.height), 0.05, 100)
  const w = original.width * size,
    h = original.height * size
  c.drawImage(original, 128 - w / 2, 117 - h / 2, w, h)
  c.fillStyle = '#164938'
  c.font = '68px Yeon,serif'
  c.fillText('나의 꽃을 찾아서', 260, 112)
  flowerIcon(c, 260 + c.measureText('나의 꽃을 찾아서').width + 39, 78, 25)
  c.font = '560 29px GardenSans,sans-serif'
  c.fillStyle = '#4f6c5d'
  c.fillText('2028 울산국제정원박람회  ·  태화강국가정원', 263, 168)
  c.textAlign = 'right'
  c.fillStyle = '#184e3c'
  c.font = '740 39px GardenSans,sans-serif'
  c.fillText(site.name, width - 68, 101)
  c.font = '550 30px GardenSans,sans-serif'
  c.fillText('가상정원 좌표   ' + coords(site), width - 68, 161)
  return encode(c.canvas, 'image/jpeg', 0.93)
}
