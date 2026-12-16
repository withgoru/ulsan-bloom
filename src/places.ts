import {
  arches,
  distance,
  milkyWay,
  p,
  pavilion,
  pavilionLocal,
  midpoint,
  tower,
  type Point,
} from './world.ts'

export type Place = {
  id: 'arch' | 'milky' | 'pavilion' | 'tower'
  name: string
  area: string
  feature: string
  story: string
  detail: string
  // The map anchor, the physical plaque and the walkable end of its route are distinct.
  center: Point
  board: Point
  approach: Point
}

export const places: Place[] = [
  {
    id: 'arch',
    name: '십리대밭교',
    area: '태화지구 동쪽',
    feature: '고래와 백로를 담은 두 개의 곡선',
    center: midpoint(arches),
    board: p(339.2, 77.5),
    approach: p(337, 80),
    story:
      '태화강을 건너 울산 중구와 남구를 잇는 보행교입니다. 길이 120m, 폭 5~8m의 강철 아치에 울산을 상징하는 고래와 백로의 모습을 담았습니다.',
    detail:
      '백로상을 지나 흰 아치가 만나는 곳까지 걸어 보세요. 왼쪽 난간에 태화루 안내판이 있습니다. 거기서 북동쪽을 바라보면 강이 굽어지는 절벽 위에 태화루가 보입니다.',
  },
  {
    id: 'milky',
    name: '은하수 다리',
    area: '태화지구와 삼호지구 사이',
    feature: '국가정원교 아래 매달린 보행로',
    center: midpoint(milkyWay),
    board: p(204.5, 80.5),
    approach: p(207, 81),
    story:
      '2020년 개통한 국가정원교 아래에 보행로를 매달아 강 양편의 두 정원을 이었습니다. 이름에는 십리대숲의 은하수길로 이어진다는 뜻이 담겨 있습니다.',
    detail:
      '양옆으로 이어지는 흰 기둥 사이를 걸어보세요. 다리 중간에서는 강화유리 바닥 아래로 태화강 물결이 비칩니다.',
  },
  {
    id: 'pavilion',
    name: '만회정',
    area: '오산 자락',
    feature: '강바람이 통하는 세 칸의 마루',
    center: pavilion,
    board: p(213.7, 94.2),
    approach: p(215, 92),
    story:
      '조선 중기 만회 박취문이 말년에 벗들과 어울리며 쉬기 위해 오산 기슭에 지은 정자입니다. 1800년대에 소실된 뒤 2011년 시민의 쉼터로 다시 지었습니다.',
    detail:
      '정면 세 칸, 옆면 두 칸의 기둥 사이로 마루가 하나로 트여 있습니다. 돌계단을 올라 처마 아래 서면 대나무 사이로 강이 펼쳐집니다.',
  },
  {
    id: 'tower',
    name: '태화강 전망대',
    area: '남산로 쪽 강변',
    feature: '물을 끌어 올리던 탑에서 보는 강',
    center: tower,
    board: p(235.6, 146.4),
    approach: p(233, 147),
    story:
      '1963년 세운 태화취수장의 취수탑은 1995년 이후 쓰임을 다했습니다. 옛 시설을 살려 지금은 태화강과 국가정원을 내려다보는 높이 28m의 전망대로 바뀌었습니다.',
    detail:
      '원통형 기단과 푸른 유리창을 살펴보세요. 옥상에서는 맑은 하늘빛을 영어 네 글자로 불러 보세요. 강에 손님이 찾아옵니다.',
  },
]
// This is a viewing point on an existing bridge. It has no coin or route.
// Keep the panel between two hangers, above the rail and below eye level.
export const hallSign = {
  id: 'hall',
  board: p(midpoint(arches).x, arches.points[0].z - arches.width / 2 + 0.18),
  name: '태화루',
  area: '십리대밭교 · 북쪽 난간',
  feature: '황룡연 절벽 위, 일곱 칸의 누각',
  story:
    '누각 아래 깊은 물을 황룡연이라 부릅니다. 태화루에서 강변 산책로를 따라가면 십리대숲에 닿습니다.',
  detail:
    '신라의 자장대사가 태화사와 함께 세웠다고 전하나 처음 지은 해는 불분명합니다. 『고려사』에는 997년 가을 성종이 이곳에서 신하들에게 잔치를 베풀었다고 적혀 있습니다.',
} as const
export type Sign = Place | typeof hallSign

// Ground-level fixtures use the same offsets in the meshes and the walking model.
export const heronBase = p(-0.41, -1.77)
export const walkwayPiers = [-1, 1].flatMap((s) => [7.4, 11.94].map((z) => p(0.79 * s, z)))
export const roadPiers = [-1, 1].flatMap((s) =>
  [-12, distance(milkyWay.points[0], milkyWay.points.at(-1)!) + 12].map((x) => p(x, 1.7 * s)),
)

export function clearForPlace(at: Point, margin: number) {
  return (
    distance(at, pavilion) > 5.3 + margin &&
    distance(at, tower) > 5.6 + margin &&
    !places.some(
      ({ board, approach }) => distance(at, board) < 1.3 + margin || distance(at, approach) < 1.25 + margin,
    )
  )
}
// Keep the sides and rear balustrade of the deck solid. Entry is by the steps.
export function pavilionBlocked(at: Point) {
  if (Math.abs(at.x - pavilion.x) > 5 || Math.abs(at.z - pavilion.z) > 5) return false
  const { u, depth } = pavilionLocal(at)
  if (depth < -3.62 || depth > 2.53 || Math.abs(u) > 3.68) return false
  if (depth >= 1.84 || Math.abs(u) >= 3.03) return true
  if (depth < -2.12 && u > 1.03) return true
  return Math.abs(depth + 2) < 0.38 && Math.abs(Math.abs(u) - 1.04) < 0.34
}
