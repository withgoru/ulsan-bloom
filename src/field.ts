import type { Look } from './looks.ts'
import type { Bloom } from './storage.ts'
import { canWalk } from './walk.ts'
import {
  bamboo,
  bearing,
  clamp,
  distance,
  inside,
  milkyWay,
  midpoint,
  onPath,
  pavilionLocal,
  type Pose,
  type Point,
} from './world.ts'

export const animals = ['egret', 'duck', 'swallow', 'salmon'] as const
export const spots = ['stars', 'chime', 'glow'] as const
export const pages = [...animals, ...spots] as const
export type Animal = (typeof animals)[number]
export type Spot = (typeof spots)[number]
export type Page = (typeof pages)[number]

export const entries: Record<Page, { name: string; hint: string; line: string }> = {
  egret: {
    name: '백로',
    hint: '출발지 실개천의 흰 새를 찾아보세요.',
    line: '긴 목을 천천히 접더니 순식간에 물속으로 부리를 내밀었다.',
  },
  duck: {
    name: '청둥오리',
    hint: '실개천에 나란히 번지는 두 줄의 물결을 따라가 보세요.',
    line: '발밑에서 물갈퀴가 움직일 때마다 꼬리 뒤로 물결이 길게 남았다.',
  },
  swallow: {
    name: '제비',
    hint: '실개천 동쪽, 낮은 하늘을 빙 도는 무리를 눈으로 좇아 보세요.',
    line: '두 갈래로 갈라진 꼬리가 스쳤다. 날개를 접었다 펴며 물가를 가로질렀다.',
  },
  salmon: {
    name: '연어',
    hint: '출발지 동쪽 물보라가 튀는 수면을 계속 바라보세요.',
    line: '은빛 등이 수면 위로 솟았다. 강을 거슬러 돌아가는 길이다.',
  },
  stars: {
    name: '일곱 별의 고래',
    hint: '은하수 다리 한가운데서 걸음을 멈추고 유리 바닥을 내려다보세요.',
    line: '강물에 일곱 별이 모여 고래가 되었다. 마지막 빛은 태화강 전망대를 가리켰다.',
  },
  chime: {
    name: '풍경이 울린 자리',
    hint: '만회정 마루 안쪽에서 두 기둥 사이로 강 건너 대숲을 바라보세요.',
    line: '처마 끝 물고기가 흔들렸다. 그 아래로 강물에 둥근 파문이 번졌다.',
  },
  glow: {
    name: '꽃빛이 내리는 숲',
    hint: '내 꽃을 발견한 뒤 십리대숲 길에서 고개를 들어 보세요.',
    line: '대나무 마디 사이로 내 꽃을 닮은 빛이 내려와 꽃이 있는 쪽을 비췄다.',
  },
}

// Store only a viewpoint. The panorama is drawn in the local garden from
// that camera on demand, with no user-submitted images or text.
export type RecordAt = { pose: Pose; date: number; look: Look; zoom: number; frame: number; aspect: number }
export type Notes = Partial<Record<Page, RecordAt>>
export const ribbonReady = (notes?: Notes) => animals.every((id) => !!notes?.[id])
export const isSpot = (id: Page): id is Spot => spots.some((spot) => spot === id)

export function restoreNotes(bloom: Bloom) {
  if (!bloom.notes) return
  const valid: Notes = {}
  for (const id of pages) {
    const row = bloom.notes[id]
    if (!row || !row.pose) continue
    const {
      pose: { x, z, pitch, yaw },
      date,
      look,
      zoom,
      frame,
      aspect,
    } = row
    if (
      ![x, z, pitch, yaw, date, zoom, frame, aspect].every(Number.isFinite) ||
      Math.abs(pitch) > 1.16 ||
      !canWalk({ x, z }) ||
      date < 0 ||
      date > 8.64e15 ||
      zoom < 1 ||
      zoom > 3 ||
      frame < 0 ||
      aspect < 1 / 20 ||
      aspect > 20 ||
      (look !== 'plain' && look !== 'film' && look !== 'ink')
    )
      continue
    if (isSpot(id) ? spotInView(row.pose, bloom.found) !== id : zoom < 2) continue
    valid[id] = { pose: { x, z, pitch, yaw }, date, look, zoom, frame, aspect }
  }
  bloom.notes = valid
}

const glassCenter = midpoint(milkyWay)
const bridgeYaw = bearing(milkyWay.points[0], milkyWay.points.at(-1)!)
const groveYaw = Math.atan2(-0.8, -0.6)
export function nearSpot(p: Point, found: boolean): Spot | undefined {
  if (distance(p, glassCenter) < 3.65 && onPath(p, [milkyWay])) return 'stars'
  const { u, depth } = pavilionLocal(p)
  if (Math.abs(u) < 3.03 && depth >= -2.1 && depth <= 1.83) return 'chime'
  if (found && inside(p, bamboo)) return 'glow'
}

export function spotInView(p: Pose, found: boolean): Spot | undefined {
  const here = nearSpot(p, found)
  if (here === 'glow') return p.pitch >= 0.62 ? here : undefined
  if (here === 'stars' && p.pitch <= -0.64) {
    // Intersect the gaze with the transparent centre strip. Leave some
    // tolerance for the glass near the lower edge of a wide screen.
    const offset = (p.x - glassCenter.x) * Math.cos(bridgeYaw) + (p.z - glassCenter.z) * Math.sin(bridgeYaw)
    const aim = offset + (1.56 / Math.tan(-p.pitch)) * Math.sin(p.yaw - bridgeYaw)
    if (Math.abs(aim) < 1.1) return here
  }
  if (here === 'chime' && p.pitch > -0.34 && p.pitch < 0.23) {
    const { u, depth } = pavilionLocal(p)
    const forward = Math.cos(p.yaw - groveYaw)
    if (forward < 0.83 || depth > 1.14) return
    // The four actual posts are at ±1.047 and ±3.14 on the river side.
    const through = u - (2.04 - depth) * Math.tan(p.yaw - groveYaw)
    if ([-2.094, 0, 2.094].some((bay) => Math.abs(through - bay) < 0.89)) return here
  }
}

export class Focus {
  id?: Page
  private elapsed = 0
  private gap = 0
  get fraction() {
    return this.id ? clamp(this.elapsed / (isSpot(this.id) ? 1.35 : 2), 0, 1) : 0
  }
  reset() {
    this.id = undefined
    this.elapsed = this.gap = 0
  }
  advance(id: Page | undefined, dt: number) {
    if (id !== this.id) {
      // Follow any member of a flock. Short gaps between birds do not
      // count as watching time, and never complete an entry by themselves.
      if (!id && this.id === 'swallow' && (this.gap += dt) < 0.38) return
      this.reset()
      this.id = id
      return
    }
    if (!id) return
    this.gap = 0
    this.elapsed += clamp(dt, 0, 0.35)
    if (this.fraction >= 1) {
      this.reset()
      return id
    }
  }
}
