import type { Scene } from 'three'
import { sheet, type Pen } from '../canvas.ts'
import { drawPlace } from '../elevations.ts'
import { places } from '../places.ts'
import { Structure } from './structure.ts'
import { shadow } from './terrain.ts'

export function placeSigns(scene: Scene, floor: Pen) {
  return places.map((place, i) => {
    const { id, board, approach, name } = place
    const sign = new Structure(),
      paper = sheet(800, 550)
    paper.fillStyle = '#123e37'
    paper.fillRect(0, 0, 800, 550)
    paper.strokeStyle = '#e1ba78'
    paper.lineWidth = 5
    paper.strokeRect(17, 17, 766, 516)
    paper.fillStyle = '#efc881'
    paper.font = '600 54px GardenSans'
    paper.fillText('0' + (i + 1), 62, 112)
    paper.fillStyle = '#ffffed'
    paper.font = '750 74px GardenSans'
    paper.fillText(name, 169, 115, 568)
    paper.save()
    paper.translate(50, 153)
    paper.scale(700 / 600, 285 / 280)
    drawPlace(paper, id)
    paper.restore()
    paper.fillStyle = '#ffedc8'
    paper.font = '600 39px GardenSans'
    paper.fillText('태화강국가정원', 55, 505)
    paper.fillText('안내  ↗', 607, 505)
    for (const s of [-1, 1]) {
      sign.box(s * 0.442, 0.513, 0, 0.062, 1.026, 0.066, '#363e39')
      sign.box(s * 0.442, 0.068, 0, 0.157, 0.136, 0.175, '#7d8077')
    }
    sign.box(0, 1.25, 0, 1.38, 0.972, 0.084, '#755b36')
    sign.box(0, 1.729, 0, 1.419, 0.036, 0.155, '#a98656')
    const faces = [0, Math.PI].map((a) =>
      sign.panel(paper.canvas, 0, 1.25, Math.cos(a) * 0.046, 1.356, 0.939, a),
    )
    const angle = Math.atan2(board.x - approach.x, approach.z - board.z)
    sign.show(scene, board, angle, 43)
    shadow(floor, board.x, board.z, 1.18, 0.69)
    return { place, faces }
  })
}
