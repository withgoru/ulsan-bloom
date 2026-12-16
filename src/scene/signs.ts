import type { Scene } from 'three'
import { sheet, type Pen } from '../canvas.ts'
import { drawPlace } from '../elevations.ts'
import { hallSign, places } from '../places.ts'
import { floorHeight } from '../world.ts'
import { Structure } from './structure.ts'
import { shadow } from './terrain.ts'

export function placeSigns(scene: Scene, floor: Pen) {
  const signs = places.map((place, i) => {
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
  return [...signs, northRailSign(scene)]
}

function northRailSign(scene: Scene) {
  const { board } = hallSign
  const sign = new Structure(),
    c = sheet(960, 524)
  const y = floorHeight(board) + 1.204
  // The shallow display is fixed on the handrail. A dark bronze lip and
  // the two clamps stay below the line of sight across the river.
  for (const x of [-0.326, 0.326]) {
    sign.box(x, y - 0.303, -0.063, 0.071, 0.217, 0.079, '#50432c')
    sign.box(x, y - 0.287, -0.068, 0.107, 0.061, 0.157, '#b39357')
  }
  sign.box(0, y, 0, 1.039, 0.567, 0.064, '#946a3c')
  sign.box(0, y + 0.282, 0, 1.061, 0.026, 0.104, '#c3a373')
  sign.box(0, y - 0.287, 0, 1.061, 0.027, 0.104, '#71512b')
  c.fillStyle = '#103d37'
  c.fillRect(0, 0, 960, 524)
  c.strokeStyle = '#dfba79'
  c.lineWidth = 4
  c.strokeRect(17, 17, 926, 490)
  c.fillStyle = '#fff6dd'
  c.font = '750 86px GardenSans'
  c.fillText(hallSign.name, 52, 114)
  c.font = '600 40px GardenSans'
  c.fillStyle = '#f5cd84'
  c.fillText('太和樓', 323, 111)
  c.font = '620 43px GardenSans'
  c.fillText('북동쪽  ↗', 724, 110)
  c.save()
  c.beginPath()
  c.rect(50, 155, 860, 266)
  c.clip()
  c.translate(50, 131)
  c.scale(860 / 600, 326 / 280)
  drawPlace(c, hallSign.id)
  c.restore()
  c.fillStyle = '#fff3cc'
  c.font = '620 37px GardenSans'
  c.fillText('황룡연 절벽 위의 누각', 54, 479)
  c.fillText('안내 읽기', 756, 479)
  const front = sign.panel(c.canvas, 0, y, 0.034, 1.016, 0.553)
  sign.show(scene, board, 0, 39)
  return { place: hallSign, faces: [front] }
}
