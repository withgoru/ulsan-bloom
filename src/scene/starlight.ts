import {
  BackSide,
  CanvasTexture,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  type Scene,
} from 'three'
import { dot, sheet, type Pen } from '../canvas.ts'
import { clamp, random } from '../world.ts'
import { cloudField } from './horizon.ts'
import { Batch, tau, v } from './mesh.ts'

function halo(c: Pen, x: number, y: number, r: number, tint: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, tint)
  g.addColorStop(0.1, tint + '8c')
  g.addColorStop(0.37, tint + '32')
  g.addColorStop(1, tint + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

// A star atlas, clouds and distant Ulsan ridge lines are painted once. The
// same sky is visible in the moving shot and its mirror in the river.
function nightSky() {
  const width = 5120,
    height = 1440,
    horizon = 1280
  const c = sheet(width, height)
  const noise = cloudField(624),
    rng = random(362)
  const field = sheet(1536, 432),
    data = field.createImageData(1536, 432)
  for (let y = 0; y < 432; y++) {
    const alt = ((384 - y) * tau) / 1536
    for (let x = 0; x < 1536; x++) {
      const u = x / 1536,
        lon = tau * (u - 0.5)
      const n = noise(u * 3, 2.11 * alt + 0.34),
        cloud = noise(u * 2, alt * 6 + 0.74)
      const dust = noise(u * 7, alt * 3 + 1.5)
      // An oblique Milky Way, with breaks in the dust and cool blue edges.
      const band = alt - 0.29 + 0.285 * Math.sin(lon * 2.4 - 0.3) + 0.31 * (n - 0.49)
      const strip = Math.exp(-Math.abs(band) * 6.2) * Math.max(0, dust * 1.7 - 0.26)
      const disc = Math.exp(-Math.abs(band) * 22) * Math.max(0, dust + n - 0.59)
      const blue = Math.max(0, Math.min(1, 0.53 + 0.55 * Math.cos(2.7 * lon + 0.37)))
      const twilight = Math.exp(-Math.max(0, alt - 0.01) * 6.8)
      const air = Math.max(0, 1 - alt * 1.5)
      const mist = clamp((cloud - 0.47) * 4.45, 0, 1) * air ** 2
      const blush = Math.exp(-Math.abs(alt - 0.079) * 16) * (0.45 + 0.55 * Math.cos(2.92 * lon - 1.15))
      const k = 4 * (y * 1536 + x)
      data.data[k] =
        7 + 9 * air + 57 * twilight + 126 * blush + 25 * mist + strip * (38 - 32 * blue) + disc * 69
      data.data[k + 1] =
        13 + 23 * air + 70 * twilight + 65 * blush + 22 * mist + strip * (8 + 51 * blue) + disc * 62
      data.data[k + 2] = 34 + 39 * air + 77 * twilight + 38 * blush + 31 * mist + strip * 66 + disc * 69
      data.data[k + 3] = 255
    }
  }
  field.putImageData(data, 0, 0)
  c.drawImage(field.canvas, 0, 0, width, height)
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 34000; i++) {
    const x = rng() * width
    const y =
      i < 19000
        ? rng() * horizon
        : horizon -
          (width / tau) *
            (0.29 - 0.285 * Math.sin(tau * (x / width - 0.5) * 2.4 - 0.3) + (rng() + rng() - 1) * 0.26)
    const r = 0.17 + 1.55 * rng() ** 14
    c.globalAlpha = (0.16 + rng() * 0.79) * clamp((horizon - y) / 167, 0, 1)
    if (r > 1.29) halo(c, x, y, r * 6, rng() > 0.66 ? '#92754e' : '#477ebd')
    dot(c, x, y, r, rng() > 0.79 ? '#ffde98' : '#c2ebff')
  }
  c.globalAlpha = 1
  const mx = width * (0.5 + 0.327 / tau),
    my = horizon - (width * 0.296) / tau,
    radius = (width * 0.043) / tau
  halo(c, mx, my, 328, '#6ca7bc')
  halo(c, mx, my, 117, '#d4ba95')
  c.globalCompositeOperation = 'source-over'
  c.save()
  c.translate(mx, my)
  c.scale(1.045, 1)
  dot(c, 0, 0, radius, '#fff7db')
  c.clip()
  for (let i = 0; i < 460; i++) {
    const x = (rng() - 0.5) * radius * 2,
      y = (rng() - 0.5) * radius * 2
    const t = noise(x * 0.008 + 1.44, y * 0.017 + 2)
    if (t > 0.49) dot(c, x, y, 0.3 + 5 * rng(), '#8a85821c')
  }
  c.restore()
  // Far mountains and lit apartment blocks on the urban bank.
  for (let i = 0; i < 3; i++) {
    c.beginPath()
    c.moveTo(0, height)
    for (let x = 0; x <= width; x += 1) {
      const u = x / width
      const top =
        77 -
        i * 19 +
        22 * Math.sin(41 * u + 2 * i) +
        12 * Math.cos(108 * u - i * 0.7) +
        (noise(u * 3, 1.12 + 0.29 * i) - 0.4) * 62 +
        4 * rng()
      c.lineTo(x, horizon - top)
    }
    c.lineTo(width, height)
    c.fillStyle = ['#414470', '#28365a', '#172941'][i]
    c.fill()
  }
  for (let i = 0; i < 348; i++) {
    const x = width * rng(),
      h = 17 + 36 * rng() + 29 * Math.sin(0.013 * x) ** 8,
      w = 9 + 20 * rng()
    c.fillStyle = ['#182542', '#203051', '#20365a'][i % 3]
    c.fillRect(x, horizon - h, w, h)
    for (let row = 0; row < h - 3; row += 4)
      for (let j = 2; j < w - 3; j += 4) {
        if (rng() < 0.57) continue
        c.fillStyle = ['#eeb974c7', '#94d1f79a', '#ddd9cbc5', '#7886a4bd'][Math.floor(4 * rng())]
        c.fillRect(x + j, horizon - h + 2 + row, 1.2 + rng() * 1.5, 1.57)
      }
    if (i % 5 === 0) dot(c, x + 2, horizon - h, 1, '#ea765e')
  }
  const haze = c.createLinearGradient(0, horizon - 37, 0, horizon + 29)
  haze.addColorStop(0, '#15274000')
  haze.addColorStop(1, '#11253a')
  c.fillStyle = haze
  c.fillRect(0, horizon - 37, width, 206)
  for (let i = 0; i < 1300; i++) {
    dot(c, width * rng(), horizon - 6 + rng() * 16, rng() * 1.48, i % 2 ? '#e6ad71' : '#7aa7bc')
  }
  return dome(c)
}
function stormSky() {
  const width = 4096,
    height = 1152,
    h = 1024
  const c = sheet(width, height),
    rng = random(612),
    noise = cloudField(717)
  const wash = c.createLinearGradient(0, 480, 0, h)
  wash.addColorStop(0, '#2e4955')
  wash.addColorStop(0.52, '#98afac')
  wash.addColorStop(0.8, '#f5d697')
  wash.addColorStop(1, '#fff0cd')
  c.fillStyle = wash
  c.fillRect(0, 0, width, height)
  const sky = sheet(1216, 264),
    px = sky.createImageData(1216, 264)
  for (let y = 0; y < 264; y++) {
    for (let x = 0; x < 1216; x++) {
      const k = 4 * (y * 1216 + x),
        altitude = y / 264,
        u = x / 1216
      const level = noise(u * 4, altitude * 2) + 0.33 * noise(u * 7, altitude * 3.4)
      px.data[k] = 58 + altitude * 104
      px.data[k + 1] = 81 + altitude * 81
      px.data[k + 2] = 112 + altitude * 56
      px.data[k + 3] = clamp((level - 0.46) * 671, 0, 222)
    }
  }
  sky.putImageData(px, 0, 0)
  c.drawImage(sky.canvas, 0, h - 670, width, 710)
  c.globalCompositeOperation = 'lighter'
  halo(c, 1830, 893, 366, '#bb7144')
  dot(c, 1830, 893, 15, '#fffbd9')
  c.globalCompositeOperation = 'source-over'
  for (let k = 0; k < 5; k++) {
    c.beginPath()
    c.moveTo(0, height)
    for (let x = 0; x <= width; x++) {
      const u = x / width
      const peak =
        129 -
        22 * k +
        22 * Math.sin(36 * u + k * 2) +
        15 * Math.sin(101 * u + 2 * k) +
        144 * (noise(u * 2, k * 0.37) - 0.45) +
        rng() * (k + 2)
      c.lineTo(x, h - peak)
    }
    c.lineTo(width, height)
    const gradient = c.createLinearGradient(0, h - 181 + 23 * k, 0, h - 14 + 14 * k)
    gradient.addColorStop(0, ['#937e78', '#8e8776', '#69766e', '#385662', '#193d42'][k])
    gradient.addColorStop(1, k < 3 ? '#c1c1a9' : '#59786c')
    c.fillStyle = gradient
    c.fill()
  }
  return dome(c)
}
function dome(c: Pen) {
  const map = new CanvasTexture(c.canvas)
  map.colorSpace = SRGBColorSpace
  map.wrapS = RepeatWrapping
  return new Mesh(
    new SphereGeometry(290, 42, 25),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { atlas: { value: map }, overcast: { value: 0 } },
      vertexShader: `varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `varying vec3 dir;
      uniform sampler2D atlas;
      uniform float overcast;
      void main(){
        vec3 d=normalize(dir);
        vec2 uv=vec2(.5+atan(d.x,-d.z)/6.2831853,.1111111+asin(d.y)*.5658842);
        vec3 sky=texture2D(atlas,uv).rgb;
        float luma=dot(sky,vec3(.22,.72,.06));
        vec3 rain=mix(vec3(.04,.082,.121),vec3(.27,.39,.43),luma);
        gl_FragColor=vec4(mix(sky,rain,overcast),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
}

// Far bank in silhouette, with ragged crowns and individual bamboo culms.
function riverbank() {
  const c = sheet(4096, 256),
    rng = random(321)
  for (let row = 0; row < 3; row++) {
    const ink = ['#152b47', '#0c2236', '#061725'][row]
    for (let i = 0; i < 1240; i++) {
      const x = rng() * 4096
      const y = 182 - 41 * Math.sin(x * 0.012 + row) - 28 * Math.sin(x * 0.029) + rng() * 32 + 12 * row
      c.strokeStyle = ink
      c.lineWidth = 1.5 + rng() * 1.7
      c.beginPath()
      c.moveTo(x, 260)
      const bend = (rng() - 0.5) * 16
      c.lineTo(x + bend, y)
      c.stroke()
      c.fillStyle = ink
      for (let j = 0; j < 42; j++) {
        const dx = (rng() - 0.5) * 28
        c.beginPath()
        c.ellipse(
          x + bend + dx,
          y + rng() * 28 + 0.046 * dx ** 2,
          1.1 + rng() * 2.4,
          4 + rng() * 8,
          dx * -0.063,
          0,
          tau,
        )
        c.fill()
      }
    }
    c.fillStyle = ink
    c.fillRect(0, 211 + row * 14, 4096, 60)
  }
  const map = new CanvasTexture(c.canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

export function scenery(scene: Scene, storm: boolean) {
  const sky = storm ? stormSky() : nightSky()
  sky.renderOrder = -5
  scene.add(sky)
  const material = new MeshBasicMaterial({ map: riverbank(), alphaTest: 0.41, side: DoubleSide })
  if (storm) material.color.setRGB(3.5, 4.8, 2.34)
  const lamps: number[][] = []
  for (const s of [-1, 1]) {
    for (let j = -1; j <= 1; j++) {
      const trees = new Mesh(new PlaneGeometry(122, 7.82), material)
      trees.position.set(j * 122, 3.85, s * 32)
      scene.add(trees)
    }
    for (let i = -41; i <= 41; i++) {
      lamps.push([i * 3.56, 0.76, 31.3 * s])
    }
  }
  if (storm) return { sky, lamps }
  // Twin illuminated curved ribs of the east footbridge. The scale and
  // breadth of the river are compressed for the duration of this shot.
  const bridge = new Batch()
  for (const side of [-1, 1]) {
    const span = (z: number, h: number = 0) => v(64 + side * 1.53, h + 2.31 + 0.38 * Math.cos(z * 0.046), z)
    bridge.pole(span(-33), span(33), 0.21, 0.21, '#f5c08f', 8)
    for (let i = -32; i <= 32; i += 8) {
      bridge.pole(span(i, -3), span(i), 0.34, 0.34, '#243b57')
    }
    for (const [start, end, high] of [
      [-32, 6, 10.6],
      [6, 32, 6.7],
    ]) {
      const arch = (t: number) => span(start + t * (end - start), high * Math.sin(t * Math.PI) ** 0.78)
      for (let i = 0; i < 56; i++) {
        const a = arch(i / 56),
          b = arch((i + 1) / 56)
        bridge.pole(a, b, 0.149, 0.149, side === -1 ? '#8adedf' : '#b7dafa', 7, 1.2)
        if (i % 4 === 0) {
          bridge.pole(a, span(a.z), 0.024, 0.024, '#8cadc5', 4)
          lamps.push([a.x, a.y, a.z])
        }
      }
    }
  }
  scene.add(bridge.build(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })))
  return { sky, lamps }
}
