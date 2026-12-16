import { clamp } from './world.ts'

// Accumulate sub-step deltas from trackpads without displaying a different
// magnification from the one used for projection and picking.
export class Lens {
  private requested = 1
  value = 1
  set(value: number) {
    this.requested = clamp(value, 1, 3)
    const rounded = Math.round(this.requested * 10) / 10
    if (this.value === rounded) return false
    this.value = rounded
    return true
  }
  wheel(delta: number, mode: number) {
    const pixels = delta * (mode === 1 ? 32 : mode === 2 ? 500 : 1)
    return this.set(this.requested - pixels / 400)
  }
}
