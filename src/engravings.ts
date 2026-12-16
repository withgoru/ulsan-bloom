import { sheet, type Pen } from './canvas.ts'
import { random } from './world.ts'
import type { SilverId } from './silver.ts'

// Freehand interpretations of stone silhouettes, not tracings. The filled
// and incised parts use the same coordinates on the medal and on the rock.
const forms: Record<SilverId, { silhouette: string; cuts?: string; lines?: string }> = {
  deer: {
    silhouette:
      'M12 54L29 63Q55 58 84 64L101 39L109 33L132 42L126 49L110 48L95 76L86 89L87 127L79 128L73 92L62 91L42 87L30 104L26 129L20 129L18 102L25 84L22 68ZM43 81L50 84L42 101L51 121L45 124L33 104ZM85 84L91 81L105 115L100 118Z',
    cuts: 'M36 72l1 3m11 -5v2m11 3v1m12 -4v2m41 -32h1',
    lines: 'M108 38L95 21L91 8M99 26L84 19L80 10M105 31L114 16L130 10M115 17L112 7M108 39L89 34L80 29',
  },
  tiger: {
    silhouette:
      'M18 52Q46 42 91 49L110 39L115 32L123 39L135 40L140 57L124 65L112 58L101 72L105 97L121 106L114 111L94 105L84 80L82 105L73 115L65 112L72 101L70 80L43 76L35 98L43 108L35 113L22 100L24 78L16 94L21 111L13 110L6 94L15 72Z',
    cuts: 'M28 50l7 13m8 -16l6 15m9 -15l6 14m8 -13l7 13m11 -13l2 10M39 76l3 -7m11 10l3 -11m13 11l3 -9m15 7l3 -10M126 48h1',
    lines: 'M23 59Q1 46 11 29Q17 20 27 24Q35 29 26 36',
  },
  whale: {
    silhouette:
      'M68 34L33 14L31 27L56 46L44 65L35 67L19 86L41 82L45 106L55 125L69 134L82 130L99 112L105 80L124 87L115 68L104 63L86 45L111 26L115 11L77 34Z',
    cuts: 'M55 87L55 105L65 119M65 80L65 103L70 123M76 86L76 121M88 80L86 105L80 119M54 79h1M89 73h1M62 56l8 -5l10 5',
  },
  net: {
    silhouette: '',
    lines:
      'M19 23L125 17L120 87L97 119L66 127L31 103L18 75ZM20 31L103 110M20 58L84 121M48 23L120 90M77 21L123 63M97 19L124 42M29 93L57 119M116 19L36 103M85 20L23 84M56 22L20 60M31 24L20 37M123 42L52 116M120 67L68 126M22 23L14 11M124 17L130 8M67 128L67 137',
  },
  boat: {
    silhouette: 'M4 62L25 72L113 72L139 54L121 87Q74 100 18 86Z',
    lines:
      'M25 71L25 48M22 45l3 -4l3 3l-3 4Z M42 73L42 46M39 43l3 -4l3 3l-3 4Z M59 73V45M56 42l3 -4l3 3l-3 4Z M78 73V45M75 42l3 -4l3 3l-3 4Z M97 73V47M94 44l3 -4l3 3l-3 4Z M114 73V43M111 40l3 -4l3 3l-3 4Z M29 61L14 105M45 61L32 112M63 61L51 110M83 61L69 116M100 61L89 110M114 63L109 105',
  },
  person: {
    silhouette:
      'M73 7L84 14L85 28L75 34L78 40L93 41L109 29L116 15L121 21L115 35L98 53L85 55L80 78L94 102L94 122L105 129L91 131L84 121L80 106L69 93L51 109L42 132L30 125L39 119L43 104L57 80L55 54L33 64L15 50L16 42L35 52L56 39L63 39L65 32L59 25L61 14Z',
    cuts: 'M64 47L74 58L64 72',
  },
  fish: {
    silhouette:
      'M6 70Q27 42 62 46L87 31L78 48Q99 51 112 64L139 45L133 71L140 99L112 84L77 98L82 113L59 99Q28 98 6 76Z',
    cuts: 'M24 65h2M39 54Q51 71 38 90M49 51L72 93M65 52L85 87M80 56L98 82M52 88L70 54M69 92L86 59M87 87L99 67',
  },
  calf: {
    silhouette:
      'M70 26L52 8L46 17L59 40L46 59L22 78L21 86L40 82L41 99L55 125L73 134L91 125L104 102L106 75L125 86L118 69L98 57L85 37L101 19L98 8L76 27Z',
    cuts: 'M71 67L60 55L70 79L56 91L69 89L74 108L82 98L83 88L94 93L82 78L85 57L75 68ZM54 104l10 11M92 102l-6 11',
  },
}
const stamps = new Map<SilverId, HTMLCanvasElement>()
const etched = new Map<SilverId, HTMLCanvasElement>()
export function carving(id: SilverId, incised = false) {
  const cache = incised ? etched : stamps
  const saved = cache.get(id)
  if (saved) return saved
  const f = forms[id],
    c = sheet(432)
  c.scale(3, 3)
  c.lineCap = c.lineJoin = 'round'
  c.fillStyle = c.strokeStyle = '#ffffff'
  c.lineWidth = incised ? 4.2 : 2.1
  const outline = new Path2D(f.silhouette)
  if (!incised) c.fill(outline)
  c.stroke(outline)
  if (f.lines) {
    c.lineWidth = id === 'net' ? 4.8 : 5.8
    c.stroke(new Path2D(f.lines))
  }
  if (f.cuts) {
    if (!incised) c.globalCompositeOperation = 'destination-out'
    c.lineWidth = id === 'calf' ? 4.5 : 3.8
    c.stroke(new Path2D(f.cuts))
  }
  cache.set(id, c.canvas)
  return c.canvas
}
function press(c: Pen, id: SilverId, ink: string) {
  c.drawImage(carving(id), 0, 0)
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = ink
  c.fillRect(0, 0, 432, 432)
  c.globalCompositeOperation = 'source-over'
}

const coins = new Map<SilverId, HTMLCanvasElement>()
export function silverMedal(id: SilverId) {
  const ready = coins.get(id)
  if (ready) return ready
  const c = sheet(512)
  const rng = random(583)
  function alloy(r: number, ...tints: string[]) {
    const g = c.createLinearGradient(256 - r, 256 - r * 0.55, 256 + r, 256 + r * 0.6)
    tints.forEach((ink, i) => g.addColorStop(i / (tints.length - 1), ink))
    c.fillStyle = g
    c.beginPath()
    c.arc(256, 256, r, 0, Math.PI * 2)
    c.fill()
  }
  alloy(256, '#436280', '#e2efff', '#294464')
  alloy(249, '#e0ecff', '#fff', '#6787a4', '#f1f9ff')
  alloy(238, '#768ea5', '#cfe3ee', '#95b5d6', '#3b577c')
  alloy(218, '#456388', '#f0fbff', '#7192ae')
  alloy(212, '#b2c9dd', '#e9f5fa', '#fcfeff', '#c0d4ed', '#fafbfc')
  for (let i = 0; i < 64; i++) {
    c.save()
    c.translate(256, 256)
    c.rotate((Math.PI * i) / 32)
    c.fillStyle = i % 4 ? '#f4fdff' : '#3a5675'
    c.fillRect(-2, -233, 4, i % 4 ? 8 : 12)
    c.restore()
  }
  for (let i = 0; i < 4800; i++) {
    const x = rng() * 512,
      y = rng() * 512
    if (Math.hypot(x - 256, y - 256) > 250) continue
    c.fillStyle = i % 2 ? '#20274b1a' : '#ffffff48'
    c.fillRect(x, y, 1.23, 1.2)
  }
  const relief = sheet(432)
  press(relief, id, '#ffffff')
  c.drawImage(relief.canvas, 83, 89, 346, 346)
  press(relief, id, '#2c4d6e')
  c.drawImage(relief.canvas, 83, 83, 346, 346)
  coins.set(id, c.canvas)
  return c.canvas
}
