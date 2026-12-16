import type { Flower } from './templates.ts'
import { places, type Place } from './places.ts'
import { passable } from './walk.ts'
import { distance, sites, start, version } from './world.ts'
import type { Bloom } from './storage.ts'

export const lessons = ['walk', 'look', 'map'] as const
export type Lesson = (typeof lessons)[number]
export type Quest = { practice: Lesson[]; coins: Place['id'][] }
export type Stage = 'practice' | 'coins' | 'flower'

export function beginJourney(art: Blob, flower?: Flower): Bloom {
  return {
    art,
    flower,
    mapVersion: version,
    pose: { ...start },
    found: false,
    quest: { practice: [], coins: [] },
  }
}

// A pending drawing has no location yet. It must be distinguishable from
// an old record whose coordinates or map version can no longer be restored.
export function pendingJourney(bloom: Bloom) {
  const q = bloom.quest
  if (!q || bloom.found || bloom.greeted || bloom.site) return false
  const { practice, coins } = q
  return (
    Array.isArray(practice) &&
    new Set(practice).size === practice.length &&
    practice.every((task) => lessons.includes(task)) &&
    Array.isArray(coins) &&
    new Set(coins).size === coins.length &&
    coins.every((id) => places.some((p) => p.id === id)) &&
    coins.length < places.length &&
    (!coins.length || practice.length === lessons.length)
  )
}

export function stage(bloom: Bloom): Stage {
  if (bloom.site) return 'flower'
  return bloom.quest!.practice.length === lessons.length ? 'coins' : 'practice'
}
export function practice(bloom: Bloom, task: Lesson) {
  if (stage(bloom) !== 'practice' || bloom.quest!.practice.includes(task)) return false
  bloom.quest!.practice.push(task)
  return true
}

// Visit the east bank first, then the pavilion and the crossing on the
// way to the south bank. All uncollected coins are available in any order.
const circuit: Place['id'][] = ['arch', 'pavilion', 'milky', 'tower']
export function nextStop(bloom: Bloom) {
  if (stage(bloom) !== 'coins') return
  const next = circuit.find((id) => !bloom.quest!.coins.includes(id))
  return places.find((p) => p.id === next)
}
export function collect(bloom: Bloom, random = Math.random) {
  if (stage(bloom) !== 'coins') return
  const { coins } = bloom.quest!
  const place = places.find(
    (p) =>
      !coins.includes(p.id) && distance(p.approach, bloom.pose) <= 1.85 && passable(bloom.pose, p.approach),
  )
  if (!place) return
  coins.push(place.id)
  if (coins.length === places.length) {
    // Do not make a flower appear under the visitor's feet at the last stop.
    const options = sites.filter((s) => distance(s, bloom.pose) > 12)
    bloom.site = options[Math.floor(random() * options.length)]
  }
  return place
}
