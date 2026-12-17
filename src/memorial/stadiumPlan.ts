import { v } from '../scene/mesh.ts'

export const quarter = 18
export const bays = quarter * 4

// Seven straight bays on each half of a touchline, six radial bays at
// the corner, then five to the middle of a goal line. Corresponding points
// on every tier line up with the roof seams, the trusses and the aisles.
export function section(i: number, a: number, b: number, r: number, y: number) {
  const n = ((i % bays) + bays) % bays
  const side = Math.floor(n / quarter)
  const t = side % 2 ? quarter - (n % quarter) : n % quarter
  const angle = (Math.min(1, Math.max(0, (t - 7) / 6)) * Math.PI) / 2
  const x = (a - r) * Math.min(t / 7, 1) + r * Math.sin(angle)
  const z = (b - r) * Math.min((quarter - t) / 5, 1) + r * Math.cos(angle)
  return v(side < 2 ? x : -x, y, side === 1 || side === 2 ? -z : z)
}
export function outside(i: number, inset: number, y: number) {
  return section(i, 5.19 - inset, 4.34 - inset, 2.21 - inset, y)
}
export function rim(i: number, y: number, inset = 0) {
  return section(i, 3.34 - inset, 2.49 - inset, 0.77 - inset, y)
}
