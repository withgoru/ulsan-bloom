import { sheet } from './canvas.ts'
import type { Place } from './places.ts'

// The same relief is used for the physical token and its stamp in the journal.
const engravings: Record<Place['id'], string> = {
  arch: 'M58 150 Q130 138 198 150M61 144Q56 87 79 83Q103 79 126 142Q157 49 195 145 M84 86Q98 115 91 145M110 108V141 M140 116V138 M156 102V135 M175 110V136 M120 151L128 167L136 151 M78 169h27m42 0h28',
  pavilion:
    'M58 91 Q83 105 128 77Q167 104 198 91Q191 102 174 111H82Q64 105 58 91Z M76 118H180 M87 119V160 M115 119V160M141 119V160M169 119V160 M70 163H186M83 175H173 M105 93Q93 104 82 111 M151 93Q163 104 174 111',
  milky:
    'M66 85H190M63 96H193 M80 97V155M176 97V155 M101 97V140M155 97V140 M117 97V132H139V97 M117 132L74 175M139 132L182 175 M125 143L112 171M131 143L144 171 M68 124L112 119M188 124L144 119 M82 155L116 128M174 155L140 128',
  tower:
    'M91 80H151L164 75L159 133H95L91 80Z M91 99H157 M93 116H158 M108 101V113M128 101V113M146 101V113M97 136L105 149H152L158 136 M117 150V174M138 150V174M84 176H172 M160 132H197 M181 135V158',
}
const designs = new Map<string, HTMLCanvasElement>()
export function medal(id: Place['id']) {
  const ready = designs.get(id)
  if (ready) return ready
  const canvas = mint(engravings[id])
  designs.set(id, canvas)
  return canvas
}

export function mint(symbol: string) {
  const c = sheet(512)
  c.scale(2, 2)
  const gradient = (a: string, b: string, d: string) => {
    const g = c.createLinearGradient(71, 15, 185, 234)
    g.addColorStop(0, a)
    g.addColorStop(0.51, b)
    g.addColorStop(1, d)
    return g
  }
  const circle = (r: number, fill: string | CanvasGradient) => {
    c.beginPath()
    c.arc(128, 128, r, 0, Math.PI * 2)
    c.fillStyle = fill
    c.fill()
  }
  circle(128, '#a95d0b')
  circle(124, gradient('#ffed81', '#fcba28', '#d78012'))
  circle(120, gradient('#fffece', '#ffce50', '#fff299'))
  circle(114, gradient('#af6113', '#ffde57', '#d38c16'))
  circle(102, '#ae6112')
  circle(99, gradient('#ffdc65', '#ffefaa', '#ffc239'))
  c.lineJoin = c.lineCap = 'round'
  for (let i = 0; i < 48; i++) {
    c.save()
    c.translate(128, 128)
    c.rotate((i / 24) * Math.PI)
    c.fillStyle = '#8c4b15'
    c.beginPath()
    c.arc(0, 109, i % 3 ? 1.4 : 2.3, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }
  const relief = new Path2D(symbol)
  const star = new Path2D('M128 39L132 50L143 54L132 58L128 69L124 58L113 54L124 50Z')
  for (let j = 0; j < 2; j++) {
    c.save()
    if (!j) c.translate(0, 3)
    c.strokeStyle = c.fillStyle = j ? '#a4510a' : '#ffffce'
    c.lineWidth = 5.8
    c.stroke(relief)
    c.fill(star)
    c.lineWidth = 3
    c.stroke(new Path2D('M98 194q8 -5 15 0t15 0t15 0t15 0M112 204q7 -5 15 0t15 0'))
    c.restore()
  }
  return c.canvas
}
