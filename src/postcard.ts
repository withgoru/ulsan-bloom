import { sheet, dot, flowerIcon } from './canvas.ts'
import { encode } from './drawing.ts'
import { clamp, coords, type Site } from './world.ts'

// Tiny prints in the blank interval between the two captions. Each motif
// is original vector artwork, independent of the 3D rendering and the HUD.
function tracks(c: CanvasRenderingContext2D, left: number, right: number) {
  c.save()
  const scale = clamp((right - left - 52) / 342, 0, 1)
  c.translate((left + right) / 2, 117)
  c.scale(scale, scale)
  c.fillStyle = '#e3eddd'
  c.beginPath()
  c.roundRect(-171, -46, 342, 92, 46)
  c.fill()
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = '#719178'
  c.lineWidth = 1.5
  c.setLineDash([3, 5])
  c.stroke()
  c.setLineDash([])
  const marks = [
    'M-4 20 Q-2 8 1 6 L1 -23 M-20 -12 Q-6 -3 1 6 Q8 -4 19 -13 M-3 6L3 6',
    'M-20 -13 Q-8 -8 0 -22 Q8 -7 20 -13 Q15 7 0 14 Q-15 6 -20 -13Z M0 14 L0 -22 M0 14L-20 -13M0 14L20 -13',
    'M-15 23 L10 -14 M-12 16 Q-15 7 -10 -3 L-6 -4 L-9 -6 Q-6 -16 17 -23 L15 -13 L8 -8 L14 -9 Q11 8 1 8 L-1 8 L3 10 Q-1 13 -12 16Z',
    'M-21 -12 Q-14 8 -7 -12 Q0 8 7 -12 Q14 8 21 -12 M-21 1 Q-16 15 -7 3 Q0 22 7 3 Q16 15 21 1 M-12 14 Q0 29 12 14',
  ]
  for (const [i, path] of marks.entries()) {
    c.save()
    c.translate((i - 1.5) * 77, 0)
    c.rotate([0.12, -0.26, 0, -0.13][i])
    c.strokeStyle = ['#2a695d', '#92603f', '#475878', '#256b82'][i]
    c.lineWidth = i === 2 ? 2.7 : 3.35
    const mark = new Path2D(path)
    if (i === 1 || i === 2) {
      c.fillStyle = i === 2 ? '#899ebc' : '#e2b67e'
      c.fill(mark)
    }
    c.stroke(mark)
    c.restore()
  }
  c.restore()
}

export async function postcard(
  frame: HTMLCanvasElement,
  original: HTMLCanvasElement,
  site: Site,
  ribbon: boolean,
) {
  // The screen's shape, which the camera uses. A capped drawing buffer is
  // rounded to whole pixels and can be a fraction of a percent off it.
  const width = 1600,
    height = Math.round((width * frame.clientHeight) / frame.clientWidth)
  // Bound the longest canvas dimension on tall phones. Scale the photograph
  // and its footer together, never crop the player's frame.
  const ratio = Math.min(1, 4096 / (height + 228))
  const c = sheet(Math.round(width * ratio), Math.round((height + 228) * ratio))
  c.scale(c.canvas.width / width, c.canvas.height / (height + 228))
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
  const iconX = 260 + c.measureText('나의 꽃을 찾아서').width + 39
  flowerIcon(c, iconX, 78, 25)
  c.font = '560 29px GardenSans,sans-serif'
  c.fillStyle = '#4f6c5d'
  const caption = '2028 울산국제정원박람회  ·  태화강국가정원'
  c.fillText(caption, 263, 168)
  const left = Math.max(iconX + 25, 263 + c.measureText(caption).width)
  c.textAlign = 'right'
  c.fillStyle = '#184e3c'
  c.font = '740 39px GardenSans,sans-serif'
  c.fillText(site.name, width - 68, 101)
  const place = c.measureText(site.name).width
  c.font = '550 30px GardenSans,sans-serif'
  const address = '가상정원 좌표   ' + coords(site)
  c.fillText(address, width - 68, 161)
  const right = width - 68 - Math.max(place, c.measureText(address).width)
  const standard = await encode(c.canvas, 'image/jpeg', 0.93)
  if (!ribbon) return [standard]
  tracks(c, left, right)
  return [standard, await encode(c.canvas, 'image/jpeg', 0.93)]
}
