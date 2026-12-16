import { type Color, DoubleSide, MeshPhongMaterial, type Material } from 'three'
import { Batch, color, v } from './mesh.ts'

// Position along the animal, height of the spine, vertical and sideways radii.
export type Section = [number, number, number, number]
type Paint = (x: number, up: number, side: number, u: number) => Color

// Cardinal splines in all four channels avoid the straight seams between
// ellipsoids. For a neck the rings also turn with the tangent of the spine.
export function profile(keys: Section[], steps = 4) {
  const last = keys.length - 1
  return Array.from({ length: last * steps + 1 }, (_, i) => {
    const k = Math.min(last - 1, Math.floor(i / steps))
    const t = i / steps - k
    return keys[k].map((b, j) => {
      const a = keys[Math.max(0, k - 1)][j],
        c = keys[k + 1][j],
        d = keys[Math.min(last, k + 2)][j]
      return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
    }) as Section
  })
}

export class Form extends Batch {
  body(keys: Section[], paint: Paint | string, sides = 24, steps = 4, bend = false) {
    const rows = profile(keys, steps)
    const normals = rows.map((_, i) => {
      const a = rows[Math.max(i - 1, 0)],
        b = rows[Math.min(i + 1, rows.length - 1)]
      const angle = bend ? Math.atan2(b[1] - a[1], b[0] - a[0]) : 0
      return [-Math.sin(angle), Math.cos(angle)]
    })
    const tint = typeof paint === 'string' ? color(paint) : undefined
    this.rings(rows.length - 1, sides, (i, t) => {
      const [x, y, h, w] = rows[i],
        [nx, ny] = normals[i]
      const up = Math.cos(t),
        side = Math.sin(t),
        r = Math.max(0.0001, h) * up
      const tone = tint ?? (paint as Paint)(x, up, side, i / (rows.length - 1))
      return [v(x + nx * r, y + ny * r, Math.max(0.0001, w) * side), tone]
    })
  }
  // Interpolate the leading and trailing edge of a tapered, rounded foil.
  // The main axis is lateral except for vertical fins and the fish's tail.
  foil(
    keys: Section[],
    paint: string | ((u: number, s: number, top: number) => Color),
    vertical = false,
    thickness = 0.074,
    steps = 4,
  ) {
    const rows = profile(keys, steps)
    this.rings(rows.length - 1, 12, (i, t) => {
      const [front, back, y, z] = rows[i]
      const s = (1 - Math.sin(t)) / 2,
        up = Math.cos(t)
      const a = Math.abs(front - back) * thickness * up * (1.18 - 0.68 * s)
      const position = v(front + (back - front) * s, y + (vertical ? 0 : a), z + (vertical ? a : 0))
      return [position, typeof paint === 'string' ? color(paint) : paint(i / (rows.length - 1), s, up)]
    })
  }
  eye(x: number, y: number, z: number, r: number, iris: string, pupil = 0.67) {
    for (const sign of [-1, 1]) {
      this.ellipsoid(v(x, y, z * sign), r * 1.13, r * 1.09, r * 0.46, color('#10151c'), 14, 8)
      this.ellipsoid(v(x, y, (z + r * 0.19) * sign), r, r, r * 0.4, color(iris), 14, 8)
      this.ellipsoid(
        v(x + r * 0.03, y, (z + r * 0.49) * sign),
        r * pupil,
        r * pupil,
        r * 0.28,
        color('#060e1c'),
        12,
        6,
      )
      this.ellipsoid(
        v(x + r * 0.23, y + r * 0.29, (z + r * 0.73) * sign),
        0.16 * r,
        0.16 * r,
        0.08 * r,
        color('#ffffed', 2),
        8,
        4,
      )
    }
  }
  model<M extends Material>(material: M) {
    const mesh = this.build(material)
    mesh.geometry.computeVertexNormals()
    return mesh
  }
}

// Fine texture follows the local surface, including on the moving wings.
export function plumage(wet = false) {
  const material = new MeshPhongMaterial({
    side: DoubleSide,
    vertexColors: true,
    specular: wet ? '#a2b4be' : '#282626',
    shininess: wet ? 48 : 23,
  })
  material.customProgramCacheKey = () => (wet ? 'scale' : 'feather')
  material.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 localPoint;\n'
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      localPoint=position;`,
      )
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 q=localPoint;
      ${
        wet
          ? `
      vec2 cell = q.xy * vec2(91.,78.);
      cell.y+=.5*mod(floor(cell.x),2.);
      float edge = length(fract(cell)-.5);
      float scale=1.-smoothstep(.01,.11,abs(edge-.41));
      diffuseColor.rgb*=1.+(.1*scale-.04)*(1.-smoothstep(.21,.374,q.x));`
          : `
      float fibre = sin(720.*(q.y+.21*q.z-.29*q.x)+sin(q.x*66.)*3.);
      diffuseColor.rgb *= 1.+fibre*.039;`
      }
    `,
      )
  }
  return material
}
