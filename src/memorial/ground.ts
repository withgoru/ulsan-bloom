import {
  CanvasTexture,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Scene,
} from 'three'
import { dot, sheet, type Pen } from '../canvas.ts'
import { woodland } from '../scene/woodland.ts'
import { clamp, p, random } from '../world.ts'
import {
  bank,
  depth,
  exhibits,
  hill,
  lanes,
  pool,
  poolDistance,
  position,
  railEdge,
  shore,
  stream,
  tower,
  westEdge,
  width,
} from './plan.ts'

function curve(c: Pen, coords: (typeof lanes)[number]) {
  c.beginPath()
  c.moveTo(coords[0].x, coords[0].z)
  for (let j = 1; j < coords.length; j++) {
    const a = coords[j],
      b = coords[j + 1]
    if (b) c.quadraticCurveTo(a.x, a.z, (a.x + b.x) / 2, (a.z + b.z) / 2)
    else c.lineTo(a.x, a.z)
  }
}
function pave(c: Pen, w: number, tone: string) {
  c.strokeStyle = tone
  c.lineWidth = w
  c.stroke()
}

export function planArt(restored: boolean, forMap = false) {
  const scale = forMap ? 7 : 16
  const c = sheet(width * scale, depth * scale)
  c.scale(scale, scale)
  c.lineCap = c.lineJoin = 'round'
  const rand = random(304)
  c.fillStyle = restored ? (forMap ? '#b6ce8e' : '#9ab568') : forMap ? '#ccc399' : '#ae9969'
  c.fillRect(0, 0, width, depth)
  const line = Array.from({ length: depth + 1 }, (_, i) => i)
  for (const [fn, w, tone] of [
    [westEdge, 28, '#557c45'],
    [(z: number) => stream(z) - bank(z), 9, '#6e9050'],
    [railEdge, 8, '#577844'],
  ] as const) {
    curve(
      c,
      line.map((z) => p(fn(z), z)),
    )
    pave(c, w, tone)
  }
  for (let i = 0; i < (forMap ? 700 : 4100); i++) {
    const x = rand() * width,
      z = rand() * depth
    dot(c, x, z, 0.33 + rand() ** 2 * 3.8, rand() > 0.52 ? '#33552e14' : '#eeedaf15')
  }
  for (const side of [-1, 1]) {
    curve(
      c,
      line.map((z) => p(stream(z) + side * bank(z), z)),
    )
    pave(c, 2.2, '#5b774b')
    pave(c, 1.1, '#a89d79')
  }
  curve(
    c,
    line.map((x) => p(x * 1.24, shore(x * 1.24))),
  )
  pave(c, 4.3, '#706959')
  pave(c, 3.6, '#af9072')
  c.beginPath()
  c.ellipse(pool.x, pool.z, 10.65, 6.6, 0, 0, Math.PI * 2)
  pave(c, 4.1, '#70884e')
  pave(c, 1.1, '#c6b998')
  if (restored) {
    for (const [centerX, centerZ, radius, dir] of [
      [66, 26, 5.2, 0.18],
      [69, 60, 3.9, -0.4],
      [37.8, 38, 4.1, -1.3],
      [91, 60, 5.4, 0.21],
      [57, 20, 4, -0.41],
      [23, 38, 4.2, 0.34],
    ]) {
      c.save()
      c.translate(centerX, centerZ)
      c.rotate(dir)
      for (let k = 0; k < 5; k++) {
        c.beginPath()
        c.ellipse(0, 0, radius - k * 0.78, (radius - k * 0.78) * 0.69, 0, 0, Math.PI * 2)
        pave(c, 0.7, k % 2 ? '#9aae4c' : '#5a7e40')
      }
      c.restore()
    }
    for (const a of Object.values(exhibits)) {
      if (a.z > depth) continue
      dot(c, a.x, a.z, a.radius + 0.82, '#527341')
      dot(c, a.x, a.z, a.radius + 0.45, '#c2bb97')
      dot(c, a.x, a.z, a.radius + 0.14, '#e1d6b8')
      dot(c, a.x, a.z, a.radius - 0.4, '#aba081')
      dot(c, a.x, a.z, a.radius - 0.62, '#c6bd9e')
    }
    dot(c, tower.x, tower.z, 3.9, '#cbb28c')
    for (const [i, line] of lanes.entries()) {
      curve(c, line)
      const w = i ? 2.08 : 3.18
      pave(c, w + 0.52, '#7b8059')
      pave(c, w + 0.34, '#b7ab91')
      pave(c, w, forMap ? '#fff6da' : '#e7dfc6')
      if (!forMap) {
        c.setLineDash([0.045, 0.97])
        pave(c, w - 0.03, '#aead9799')
        c.setLineDash([])
      }
    }
    dot(c, 54, 71, 4.1, '#ba9671')
    dot(c, 54, 71, 3.91, '#ece4d3')
    dot(c, 54, 71, 3.26, '#ad9176')
    dot(c, 54, 71, 3.16, '#ddc5a6')
  } else {
    for (let i = 0; i < 5; i++) {
      const x = 51 + i * 1.52
      curve(c, [p(x, 86), p(x, 70), p(x + 14, 58), p(x - 6, 39), p(x + 5, 23)])
      pave(c, 1.47, '#c3ac7c')
      pave(c, 0.34, '#8d805d88')
    }
    dot(c, position.base.x, position.base.z, 2.5, '#cab589')
  }
  if (forMap) {
    const water = '#659ea5'
    for (const z of line) dot(c, stream(z), z, bank(z), water)
    c.fillStyle = water
    c.beginPath()
    c.ellipse(pool.x, pool.z, 10.6, 6.55, 0, 0, Math.PI * 2)
    c.fill()
    curve(
      c,
      line.map((x) => p(x * 1.24, shore(x * 1.24))),
    )
    c.lineTo(width, depth)
    c.lineTo(0, depth)
    c.fill()
    return c.canvas
  }
  for (let j = 0; j < 62000; j++) {
    const x = rand() * width,
      z = rand() * depth
    c.fillStyle = j % 2 ? '#372b2221' : '#fff6db27'
    c.fillRect(x, z, 0.0625 + rand() ** 3 * 0.24, 0.08)
  }
  return c.canvas
}

function paint(restored: boolean) {
  const map = new CanvasTexture(planArt(restored))
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function meadowFloor(scene: Scene) {
  const after = paint(true),
    before = paint(false),
    grass = woodland('meadow')
  const wave = { value: 0 }
  const mat = new MeshBasicMaterial({ map: after, side: DoubleSide })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { before: { value: before }, grass: { value: grass }, wave })
    shader.fragmentShader =
      'uniform sampler2D before,grass; uniform float wave;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 point = vec2(vMapUv.x,1.-vMapUv.y)*vec2(${width}.,${depth}.);
      vec2 local=point-vec2(${position.base.x}.,${position.base.z}.);
      float front=length(local)-wave*99.+4.;
      float growing=1.-smoothstep(-2.,2.,front);
      vec3 g=mix(texture2D(before,vMapUv).rgb,texture2D(map,vMapUv).rgb,growing);
      float lawn=smoothstep(.96,1.27,g.g/max(.01,g.r));
      vec3 sand=texture2D(grass,point*.37).rgb;
      float mottling=dot(mix(sand,texture2D(grass,point.yx*.72).rgb,.28),vec3(.76,1.53,.47));
      vec2 tile = fract(floor(point*72.)*vec2(.0195,.0836));
      float grit=fract((tile.x+tile.y)*19.498+tile.x*tile.y*27.321);
      g*=.954+.096*grit;
      g*=mix(.92+.22*mottling,.53+min(.99,mottling),lawn);
      g+=vec3(.55,.37,.06)*(1.-smoothstep(.02,2.25,abs(front)));
      diffuseColor.rgb*=g;`,
      )
  }
  mat.addEventListener('dispose', () => {
    before.dispose()
    grass.dispose()
  })
  const plane = new PlaneGeometry(width, depth, 256, 210)
  plane.rotateX(-Math.PI / 2)
  plane.translate(width / 2, 0, depth / 2)
  const points = plane.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i)
    const margin = Math.min(Math.abs(x - stream(z)) - bank(z), shore(x) - z, (poolDistance(x, z) - 1) * 6.6)
    const drop = clamp(0.32 - margin * 1.28, 0, 1)
    points.setY(i, hill(x, z) - drop)
  }
  const ground = new Mesh(plane, mat)
  scene.add(ground)
  return wave
}
