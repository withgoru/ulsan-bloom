import type { Place } from './places.ts'
import type { Bloom } from './storage.ts'
import { passable } from './walk.ts'
import { distance, p, type Point, type Pose } from './world.ts'

// The eight images are interpretations of motifs found at Daegok-ri.
// Their positions belong to the garden walk, not an archaeological map.
export const motifs = [
  { id: 'deer', name: '사슴', area: '초화정원', approach: p(281, 83) },
  { id: 'tiger', name: '호랑이', area: '동쪽 언덕', approach: p(335, 59) },
  { id: 'whale', name: '고래', area: '십리대숲', approach: p(294, 122) },
  { id: 'net', name: '그물', area: '실개천 돌다리', approach: p(233, 108) },
  { id: 'boat', name: '배', area: '남산 강변길', approach: p(203, 126) },
  { id: 'person', name: '사람', area: '삼호 동쪽', approach: p(169, 81) },
  { id: 'fish', name: '물고기', area: '삼호대숲', approach: p(112, 74) },
  { id: 'calf', name: '어미와 새끼 고래', area: '삼호 서쪽', approach: p(30, 34) },
] as const
export type Motif = (typeof motifs)[number]
export type SilverId = Motif['id']
export type Destination = Place | Motif
export function isSilver(target?: Destination): target is Motif {
  return Boolean(target && !('board' in target))
}

// An open walkable bank looking over the water in Samho. The final coin
// always leaves the visitor here, even if the last find was across the map.
export const samhoView: Pose = { x: 137, z: 60, yaw: 0.423, pitch: -0.084 }
export function remainingSilver(bloom: Bloom, from: Point = bloom.pose) {
  return motifs
    .filter((m) => !bloom.silver?.includes(m.id))
    .sort((a, b) => distance(a.approach, from) - distance(b.approach, from))
}
export function collectSilver(bloom: Bloom) {
  const coin = motifs.find(
    (m) =>
      !bloom.silver?.includes(m.id) &&
      distance(m.approach, bloom.pose) <= 1.66 &&
      passable(bloom.pose, m.approach),
  )
  if (!coin) return
  const taken = (bloom.silver ??= [])
  taken.push(coin.id)
  if (taken.length === motifs.length) {
    bloom.memory = 'pending'
    bloom.pose = { ...samhoView }
  }
  return coin
}

export function restoreSilver(bloom: Bloom) {
  if (!bloom.silver && !bloom.memory) return
  const known = Array.isArray(bloom.silver) ? bloom.silver : []
  bloom.silver = [...new Set(known.filter((id) => motifs.some((m) => m.id === id)))]
  if (bloom.silver.length !== motifs.length) delete bloom.memory
  else if (bloom.memory !== 'watched') {
    bloom.pose = { ...samhoView }
    bloom.memory = 'pending'
  }
}
