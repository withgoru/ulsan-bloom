import { color, tau, v, type Batch } from '../scene/mesh.ts'

export function drum(
  b: Batch,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  paint: string,
  n = 28,
  top = r,
) {
  const a = v(x, y, z),
    c = v(x, y + h, z)
  b.pole(a, c, r, top, paint, n)
  for (let i = 0; i < n; i++) {
    const at = (j: number) => v(x + top * Math.sin((tau * j) / n), y + h, z + top * Math.cos((tau * j) / n))
    b.quad(at(i), at(i + 1), c, c, color(paint, 1.12))
  }
}

export function rail(b: Batch, x: number, y: number, z: number, r: number, h: number, paint: string, n = 20) {
  for (let i = 0; i < n; i++) {
    const at = (j: number, dy: number) =>
      v(x + r * Math.sin((tau * j) / n), y + dy, z + r * Math.cos((tau * j) / n))
    b.pole(at(i, 0), at(i, h), 0.016, 0.016, paint, 4)
    for (const dy of [h * 0.52, h]) b.pole(at(i, dy), at(i + 1, dy), 0.016, 0.016, paint, 4)
  }
}
export function cable(b: Batch, line: [number, number, number][], radius: number, tone: string, sides = 6) {
  for (let i = 1; i < line.length; i++) b.pole(v(...line[i - 1]), v(...line[i]), radius, radius, tone, sides)
}
