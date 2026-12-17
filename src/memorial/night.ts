import {
  BackSide,
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  type Scene,
} from 'three'
import { dot, sheet } from '../canvas.ts'
import { random } from '../world.ts'
import { foliage } from '../scene/flora.ts'
import { Batch, color, tau, v } from '../scene/mesh.ts'
import { drum } from './craft.ts'
import { floorFlower } from './costume.ts'
import { gold, pearl } from './mask.ts'

function surface(c: CanvasRenderingContext2D) {
  const map = new CanvasTexture(c.canvas)
  map.colorSpace = SRGBColorSpace
  return map
}
function sky(scene: Scene) {
  const rand = random(39472)
  const c = sheet(3072, 1536)
  const dusk = c.createLinearGradient(0, 0, 0, 1536)
  for (const [h, tone] of [
    [0, '#040c24'],
    [0.32, '#081b3b'],
    [0.435, '#163759'],
    [0.484, '#36738a'],
    [0.509, '#eb9b75'],
    [0.56, '#2b5069'],
    [1, '#132538'],
  ] as const)
    dusk.addColorStop(h, tone)
  c.fillStyle = dusk
  c.fillRect(0, 0, 3072, 1536)
  for (let i = 0; i < 3900; i++) {
    const x = rand() * 3072,
      y = rand() * 738
    dot(c, x, y, 0.21 + 0.96 * rand() ** 2, i % 3 ? '#b0e1ef8e' : '#ffedd8')
  }
  for (let j = 0; j < 3; j++) {
    c.fillStyle = ['#254c63', '#19384f', '#122e42'][j]
    c.beginPath()
    c.moveTo(0, 955)
    for (let i = 0; i <= 3072; i += 2) {
      const a = (tau * i) / 3072
      c.lineTo(
        i,
        742 +
          j * 11 +
          6 * Math.sin(a * 17 + 3 * j) +
          5 * Math.cos(39 * a) +
          3 * Math.cos(94 * a + 3 * j) +
          rand() * 4,
      )
    }
    c.lineTo(3072, 955)
    c.fill()
  }
  const dome = new Mesh(
    new SphereGeometry(141, 72, 52),
    new MeshBasicMaterial({ map: surface(c), side: BackSide, depthWrite: false, fog: false }),
  )
  dome.renderOrder = -3
  scene.add(dome)
  const m = sheet(768)
  const glow = m.createRadialGradient(384, 384, 67, 384, 384, 382)
  glow.addColorStop(0, '#fff6dccc')
  glow.addColorStop(0.17, '#ffdb9960')
  glow.addColorStop(0.5, '#ffddb71e')
  glow.addColorStop(1, '#ffce9f00')
  m.fillStyle = glow
  m.fillRect(0, 0, 768, 768)
  dot(m, 384, 384, 80, '#fff4d4')
  m.clip()
  for (let j = 0; j < 26; j++) dot(m, 330 + rand() * 109, 340 + rand() * 109, rand() * 33, '#daba9016')
  for (let j = 0; j < 11500; j++)
    dot(m, 304 + rand() * 160, 304 + rand() * 160, rand() * 2.7, j % 2 ? '#ecaf891a' : '#fff9cb32')
  const moon = new Mesh(
    new PlaneGeometry(66, 66),
    new MeshBasicMaterial({ map: surface(m), transparent: true, depthWrite: false, fog: false }),
  )
  moon.position.set(15.2, 14.9, -85)
  moon.renderOrder = -2
  scene.add(moon)
  const water = new ShaderMaterial({
    uniforms: { seconds: { value: 0 } },
    vertexShader: `
    varying vec3 p;
    void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: `
      varying vec3 p;
      uniform float seconds;
      float hash(vec2 st){
        st=fract(st*vec2(.1034,.1473));
        st+=dot(st,st.yx+22.75);
        return fract(st.x*st.y);
      }
      void main(){
        vec3 d=normalize(p-cameraPosition);
        float s=seconds*.7;
        float ripple=sin(p.z*12.+s+.71*cos(p.x*3.23-s))+sin(3.7*p.x+sin(p.z*17.-s));
        float n=hash(floor(vec2(p.x*2.1,p.z*24.+ripple+.21*s)));
        float h=ripple*.73+n;
        vec3 col=mix(vec3(.004,.025,.067),vec3(.021,.124,.163),.41+.22*h);
        float trail=abs(d.x-.13+sin(7.*p.z+s)*.036+sin(s+p.x)*.013);
        float spark=smoothstep(1.1,2.25,h)*(1.-smoothstep(.002,.16,trail));
        col+=spark*vec3(1.17,.91,.54);
        col+=vec3(.14,.062,.018)*(1.-smoothstep(.04,.52,abs(abs(p.x)-6.4)))*smoothstep(.74,1.81,h);
        float fog=smoothstep(28.,84.,length(p.xz));
        col=mix(col,vec3(.006,.026,.052),fog);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
  const sea = new Mesh(new PlaneGeometry(249, 249), water)
  sea.rotation.x = -Math.PI / 2
  sea.position.y = -0.85
  scene.add(sea)
  return { moon, water }
}

function platform(scene: Scene) {
  const c = sheet(1536)
  c.translate(768, 768)
  c.scale(102, 102)
  const rand = random(548)
  c.fillStyle = '#492426'
  c.fillRect(-8, -8, 16, 16)
  for (let i = -35; i < 35; i++) {
    const y = i * 0.23
    c.fillStyle = ['#783f34', '#86513a', '#9a5d40', '#854536', '#794232'][Math.floor(rand() * 5)]
    c.fillRect(-8, y, 16, 0.221)
    for (let j = 0; j < 12; j++) {
      c.fillStyle = j % 2 ? '#582e3396' : '#ffc98438'
      c.fillRect(rand() * 15 - 7.5, y + rand() * 0.21, rand() * 3, 0.008)
    }
  }
  const light = c.createRadialGradient(0, 0, 1.5, 0, 0, 7.5)
  light.addColorStop(0, '#ffc17a5e')
  light.addColorStop(0.45, '#ffbc7047')
  light.addColorStop(0.81, '#250f2a56')
  light.addColorStop(1, '#051629c7')
  c.fillStyle = light
  c.fillRect(-8, -8, 16, 16)
  const ring = (x: number, z: number, r: number, w: number, paint: string) => {
    c.strokeStyle = paint
    c.lineWidth = w
    c.beginPath()
    c.arc(x, z, r, 0, tau)
    c.stroke()
  }
  for (const r of [6.91, 6.84, 6.53, 6.41, 4.72, 4.68, 3.51, 1.44, 1.39, 1.27])
    ring(0, 0, r, 0.024, '#ffda94cc')
  for (let j = 0; j < 36; j++) {
    c.rotate(tau / 36)
    c.beginPath()
    c.moveTo(0, 1.51)
    c.bezierCurveTo(-0.36, 2.16, -0.35, 3.88, 0, 4.63)
    c.bezierCurveTo(0.35, 3.88, 0.36, 2.16, 0, 1.51)
    c.strokeStyle = '#f7ce8069'
    c.lineWidth = 0.018
    c.stroke()
    c.fillStyle = '#ecc16995'
    c.fillRect(-0.055, 6.63, 0.11, 0.11)
    dot(c, 0, 4.87, 0.041, '#ffc077')
  }
  for (const [x, z, tone] of [
    [-3.67, 0, '#3eabff'],
    [0, -3.44, '#ff564d'],
    [0, 0, '#ffcf55'],
    [0, 3.44, '#27264b'],
    [3.67, 0, '#fff6db'],
  ] as const) {
    dot(c, x, z, 0.81, tone + '74')
    ring(x, z, 0.9, 0.028, '#ffe4a6')
    ring(x, z, 0.84, 0.026, '#fbd991')
  }
  const map = surface(c)
  map.anisotropy = 4
  const stage = new Mesh(new PlaneGeometry(1536 / 102, 1536 / 102, 1, 1), new MeshBasicMaterial({ map }))
  stage.material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      '#include <map_fragment>\nif(distance(vMapUv,vec2(.5))>.479)discard;',
    )
  }
  stage.rotation.x = -Math.PI / 2
  scene.add(stage)
  const b = new Batch()
  drum(b, 0, -0.78, 0, 7.21, 0.74, '#582933', 78)
  drum(b, 0, -0.19, 0, 7.24, 0.082, gold, 78)
  drum(b, 0, -0.077, 0, 7.22, 0.071, '#702b21', 78)
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    floorFlower(b, 5.57 * Math.sin(a), 5.57 * Math.cos(a), 0.565, 0.005, '#cb894e')
    const at = (y: number, r: number) => v(r * Math.sin(a), y, r * Math.cos(a))
    b.pole(at(-0.84, 6.95), at(-0.15, 6.95), 0.178, 0.17, '#643029', 8)
  }
  scene.add(b.build(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })))
}

function auraTexture() {
  const c = sheet(256)
  const aura = c.createRadialGradient(128, 128, 0, 128, 128, 128)
  for (const [r, paint] of [
    [0, '#fffff8fc'],
    [0.13, '#ffea98bd'],
    [0.32, '#fc8b3b58'],
    [0.68, '#ff71181a'],
    [1, '#ff812600'],
  ] as const)
    aura.addColorStop(r, paint)
  c.fillStyle = aura
  c.fillRect(0, 0, 256, 256)
  return surface(c)
}

function banks(scene: Scene) {
  const rand = random(879),
    b = new Batch(),
    foliageLayer = new Batch()
  const map = auraTexture()
  const lights = new Group()
  const lamp = (x: number, z: number, h: number, scale: number) => {
    const y = h - 0.31 * scale
    b.pole(v(x, -0.56, z), v(x, h, z), 0.068 * scale, 0.052 * scale, '#813026')
    drum(b, x, y - 0.22 * scale, z, 0.176 * scale, 0.46 * scale, '#ffae45', 14)
    b.ellipsoid(v(x, y, z), 0.192 * scale, 0.24 * scale, 0.192 * scale, color('#ffe38c'), 16, 9)
    for (const s of [-1, 1]) {
      drum(b, x, y + 0.206 * scale * s, z, 0.177 * scale, 0.037 * scale, '#711e28', 16)
      drum(b, x, y + 0.169 * scale * s, z, 0.192 * scale, 0.018 * scale, gold, 16)
    }
    drum(b, x, h - 0.063 * scale, z, 0.26 * scale, 0.17 * scale, '#312640', 9, 0.044 * scale)
    b.ellipsoid(v(x, h + 0.137 * scale, z), 0.043, 0.049, 0.043, color(gold))
    const sprite = new Mesh(
      new PlaneGeometry(2.03 * scale, 2.03 * scale),
      new MeshBasicMaterial({ map, depthWrite: false, transparent: true }),
    )
    sprite.position.set(x, y, z + 0.07)
    lights.add(sprite)
  }
  for (const side of [-1, 1]) {
    for (const [x, z, h] of [
      [6.44, 1.61, 2.67],
      [6.24, -2.39, 2.91],
      [4.42, -4.78, 2.14],
      [1.66, -6.23, 1.78],
    ]) {
      lamp(x * side, z, h, 1)
    }
    for (let i = 0; i < 13; i++) {
      const a = 1.15 + i * 0.158
      lamp(side * 7 * Math.sin(a), 7 * Math.cos(a), 0.58, 0.51)
    }
  }
  for (let i = 0; i < 100; i++) {
    const a = (tau * i) / 100,
      r = 8 + rand() * 0.92
    const x = Math.sin(a) * r * 1.28,
      z = Math.cos(a) * r
    const s = 0.72 + rand() * 0.94
    b.ellipsoid(v(x, -0.912, z), s * 1.29, s * 0.65, s, color('#253045', rand() * 0.51 + 0.41), 7, 5)
    if (Math.cos(a) < 0.28) {
      b.ellipsoid(v(x, -0.27, z), s * 1.48, 0.74 * s, s, color('#103337', rand() * 0.68 + 0.48), 8, 5)
      if (i % 4 === 1 && Math.abs(x) > 4.5) {
        const h = 2.15 + rand() * 2.96
        const shift = (rand() - 0.5) * 2.16
        const joint = v(x + shift * 0.55, h * 0.56, z + 0.27),
          top = v(x + shift, h, z)
        b.pole(v(x, -0.56, z), joint, 0.274, 0.147, '#302338')
        b.pole(joint, top, 0.154, 0.078, '#302338')
        for (let j = 0; j < 6; j++) {
          const angle = j * 2.4
          const end = top.clone().add(v(Math.sin(angle) * 1.43, -j * 0.27, Math.cos(angle) * 1.18))
          b.pole(top.clone().lerp(joint, 0.68), end, 0.089, 0.033, '#302638')
          b.ellipsoid(end, 1.18, 0.34, 0.84, color('#0c2231'), 10, 4)
          for (let k = 0; k < 4; k++)
            foliageLayer.card(
              end.x + 0.56 * Math.sin(k * 2.4),
              end.y - 0.77,
              end.z + 0.56 * Math.cos(k * 2.4),
              2.83,
              1.6,
              angle + k * 1.6,
              8 + k,
              color(j % 2 ? '#245764' : '#1c4355', 0.6 + rand() * 0.45),
              0.39,
              0.38,
            )
        }
      }
      for (let k = 0; k < 8; k++) {
        const pt = v(x * 0.84 + rand() * 0.51, rand() * 0.86, z * 0.85 + rand() * 0.65)
        foliageLayer.card(
          pt.x,
          -0.28,
          pt.z,
          0.93,
          pt.y + 0.81,
          k * 2.4,
          5 - (k % 2),
          color(k % 3 ? '#d3718a' : '#ffb363', rand() * 0.62 + 0.39),
        )
        foliageLayer.card(
          pt.x + 0.16,
          -0.31,
          pt.z,
          1.32,
          pt.y + 0.61,
          k * 1.57,
          8 + (k % 4),
          color('#2e6356'),
        )
      }
    }
  }
  scene.add(
    foliageLayer.build(
      new MeshBasicMaterial({ map: foliage(true), side: DoubleSide, vertexColors: true, alphaTest: 0.39 }),
    ),
  )
  scene.add(lights, b.build(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })))
  return lights
}

export function night(scene: Scene) {
  platform(scene)
  const lights = banks(scene)
  const { moon, water } = sky(scene)
  const dust = new Batch(),
    rand = random(8234)
  for (let k = 0; k < 385; k++) {
    const x = rand() * 19 - 9.5,
      y = rand() ** 1.3 * 6.1 + 0.04,
      z = rand() * 9.9 - 7.6
    const r = 0.003 + rand() ** 2 * 0.014
    dust.ellipsoid(v(x, y, z), r, r, r, color(k % 5 ? '#fec261' : pearl, rand() + 0.47), 4, 3)
  }
  const motes = dust.build(
    new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.89, depthWrite: false }),
  )
  scene.add(motes)
  return { moon, water, lights, motes }
}
