import { woodland } from './woodland.ts'
import {
  BackSide,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Mesh,
  MeshBasicMaterial,
  Matrix4,
  type Texture,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  ShapeUtils,
  SphereGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
  type WebGLRenderer,
} from 'three'
import { dot, sheet, trace, type Pen } from '../canvas.ts'
import {
  gardenExtent as bounds,
  bridges,
  creek,
  garden,
  groves,
  island,
  land,
  paths,
  random,
  type Point,
} from '../world.ts'
import { Batch, color, tau, v } from './mesh.ts'

const scale = 10

export function floorArt() {
  const c = sheet(bounds.width * scale, bounds.height * scale)
  const rng = random(753)
  c.scale(scale, scale)
  c.fillStyle = '#a8cd50'
  c.fillRect(0, 0, bounds.width, bounds.height)
  c.lineCap = c.lineJoin = 'round'
  for (const region of groves) {
    trace(c, region, true)
    c.fillStyle = '#649439'
    c.fill()
    c.lineWidth = 2
    c.strokeStyle = '#83ac39'
    c.stroke()
  }
  for (let i = 0; i < 16000; i++) {
    const x = rng() * bounds.width,
      z = 20 + rng() * 114
    const green = ['#e3df562e', '#f9fd7b24', '#529b4140', '#639f3636'][i % 4]
    dot(c, x, z, 0.1 + rng() * 1.9, green)
  }
  for (const shape of [...garden, creek]) {
    trace(c, shape, true)
    c.strokeStyle = '#88ae43'
    c.lineWidth = 1.5
    c.stroke()
    c.strokeStyle = '#e1d097'
    c.lineWidth = 0.67
    c.stroke()
  }
  for (const [edge, tint] of [
    [0.64, '#79944077'],
    [0.36, '#c1bb64'],
    [0, '#f1d798'],
  ] as const) {
    c.lineWidth = 0.2
    c.strokeStyle = tint
    for (const { points, width } of paths) {
      trace(c, points)
      c.lineWidth = width + edge
      c.stroke()
    }
  }
  // Small translucent marks give the path varied gravel and the grass flecks of light.
  for (let i = 0; i < 118000; i++) {
    const x = 14 + rng() * 335,
      z = 21 + rng() * 116
    const light = rng() > 0.45
    c.fillStyle = light ? '#fffbd754' : '#8659352b'
    c.fillRect(x, z, 0.055 + rng() * 0.32, 0.052 + rng() * 0.12)
  }
  c.lineCap = 'butt'
  for (const path of bridges) {
    trace(c, path.points)
    c.lineWidth = path.width + 0.3
    c.strokeStyle = '#7158366b'
    c.stroke()
  }
  return c
}

export function shadow(c: Pen, x: number, z: number, radius: number, strength: number) {
  const g = c.createRadialGradient(x, z, 0, x, z, radius)
  g.addColorStop(0, `rgba(14,52,65,${strength})`)
  g.addColorStop(1, 'rgba(22,71,83,0)')
  c.fillStyle = g
  c.fillRect(x - radius, z - radius, 2 * radius, 2 * radius)
}

function groundMesh(poly: Point[], y: number, material: MeshBasicMaterial) {
  const vert = poly.map((at) => new Vector2(at.x, at.z))
  const geom = new BufferGeometry()
  geom.setAttribute(
    'position',
    new Float32BufferAttribute(
      poly.flatMap(({ x, z }) => [x, y, z]),
      3,
    ),
  )
  geom.setAttribute(
    'uv',
    new Float32BufferAttribute(
      poly.flatMap(({ x, z }) => [x / bounds.width, 1 - z / bounds.height]),
      2,
    ),
  )
  geom.setIndex(ShapeUtils.triangulateShape(vert, []).flat())
  return new Mesh(geom, material)
}

export function terrain(scene: Scene, c: Pen, renderer: WebGLRenderer) {
  const texture = new CanvasTexture(c.canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8)
  const floor = new MeshBasicMaterial({ map: texture, side: DoubleSide })
  const grain = sheet(512)
  const noise = random(2241)
  grain.fillStyle = '#808080'
  grain.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 18000; i++) {
    const x = noise() * 512,
      z = noise() * 512,
      size = noise() ** 3
    grain.fillStyle = noise() > 0.5 ? '#fffde3a6' : '#462c1d83'
    grain.fillRect(x, z, 1 + size * 4, 0.8 + size * 1.4)
  }
  const flecks = new CanvasTexture(grain.canvas)
  flecks.wrapS = flecks.wrapT = RepeatWrapping
  const groundCover = woodland('meadow')
  floor.onBeforeCompile = (shader) => {
    shader.uniforms.groundCover = { value: groundCover }
    shader.uniforms.flecks = { value: flecks }
    shader.fragmentShader =
      'uniform sampler2D flecks, groundCover;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 base = vMapUv * vec2(376.,154.) * .19;
      vec3 textureColor = texture2D(flecks,base).rgb;
      diffuseColor.rgb *= .79 + textureColor*.42;
      // The underlying plan already separates grass and paths by hue.
      // Re-use that mask to leave the dirt, wooden decks and gravel intact.
      vec3 g=diffuseColor.rgb;
      float lawn=smoothstep(.978,1.30,g.g/max(g.r,.001));
      if(lawn>.003) {
        vec2 uv=base*2.38;
        vec3 a=texture2D(groundCover,uv).rgb;
        vec3 b=texture2D(groundCover,uv.yx*1.53).rgb;
        vec3 cover=mix(a,b,.27);
        float grain=dot(cover,vec3(.5,1.25,.25));
        vec3 field=g*vec3(.56,.67,.89)*(.24+1.5*grain);
        field+=cover*min(.19,g.g*.33);
        diffuseColor.rgb=mix(g,field,lawn);
      }`,
      )
  }
  floor.addEventListener('dispose', () => {
    flecks.dispose()
    groundCover.dispose()
  })
  const verge = woodland('meadow')
  verge.repeat.set(bounds.width / 3, bounds.height / 3)
  const bank = new MeshBasicMaterial({ map: verge, color: '#a4fb87', side: DoubleSide })
  const edge = new Batch()
  const rng = random(2783)
  for (const shape of land) {
    const isGarden = garden.includes(shape)
    const y = isGarden ? 0 : -0.07
    scene.add(groundMesh(shape, y, isGarden ? floor : bank))
    for (let i = 0; i < shape.length; i++) {
      const a = shape[i],
        b = shape[(i + 1) % shape.length]
      edge.quad(
        v(a.x, -1, a.z),
        v(b.x, -1, b.z),
        v(b.x, y, b.z),
        v(a.x, y, a.z),
        color('#5d6249'),
        color('#b8a46d'),
      )
      if ((!isGarden && shape !== island) || rng() < 0.45) continue
      edge.ellipsoid(v(a.x, -0.18, a.z), 0.68, 0.41, 0.54, color(rng() > 0.5 ? '#9e9b7e' : '#beb194'), 6, 3)
    }
  }
  scene.add(edge.build(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })))
  // Sun flecks and horizontal reflected colour, independent of texture downloads.
  const water = waterway(scene)
  const stream = groundMesh(creek, 0.012, bank)
  scene.add(new Mesh(stream.geometry, water))
  return water
}

export function waterway(scene: Scene) {
  const water = new ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      reflected: { value: null as Texture | null },
      reflectionView: { value: new Matrix4() },
      natural: { value: 0 },
    },
    vertexShader: `
      varying vec3 world;
      void main() {
        world = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 world;
      uniform float time;
      uniform float natural;
      uniform sampler2D reflected;
      uniform mat4 reflectionView;
      float noise(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec2 q = world.xz;
        float t = time * .73;
        float d = distance(world, cameraPosition);
        float s = sin(q.x*2.+q.y*.7 + t) + sin(q.y*3. + q.x*.9 - t*.7);
        float wave = sin(q.y*14.+s*2.+t)*sin(q.x*3.+s);
        vec3 c = mix(vec3(.035,.37,.44),vec3(.24,.70,.80), clamp(.37 + .2*s + wave*.19,0.,1.));
        float fleck = noise(floor(vec2(q.x*2.,q.y*17.+s+t)));
        c += vec3(.92,.92,.76)*smoothstep(.87,.99,fleck)*smoothstep(.05,.55,wave);
        c=mix(c,vec3(.68,.86,.93),smoothstep(4.,80.,d));
        if(natural>.5){
          // Project a view mirrored about the surface, with two differently
          // scaled wind patterns to break the image into moving ripples.
          vec2 drift=q+vec2(.11*t,.18*t);
          float longWave=sin(drift.y*8.+s*.92)+.73*sin(drift.x*6.-drift.y*5.+s*.8);
          float ripple=sin(21.*q.y+s*2.+t*1.5)*sin(q.x*12.-t)+sin(q.y*39.+s*2.7-t*1.34);
          vec4 rp=reflectionView*vec4(world.x,-.32,world.z,1.);
          // A cached reflection can face away after a fast turn.
          vec2 uv=rp.xy/max(.001,rp.w)*.5+.5;
          float close=1.-smoothstep(30.,80.,d);
          vec2 bend=vec2(s*.0017+wave*.0018,(ripple*.005+longWave*.009)*(.64+.34*fleck));
          vec3 shine=texture2D(reflected,clamp(uv+bend,.002,.998)).rgb;
          vec3 view=normalize(cameraPosition-world);
          float edge=pow(1.-clamp(view.y,0.,1.),3.2);
          vec3 water=mix(vec3(.035,.105,.104),vec3(.105,.258,.235),.54+s*.062+longWave*.033);
          float factor=clamp(.19+edge*.68+longWave*.036,.11,.91);
          float outside=max(1.-smoothstep(.05,.7,rp.w),smoothstep(.42,.5,max(abs(uv.x-.5),abs(uv.y-.5))));
          c=mix(water,mix(shine,vec3(.45,.62,.66),outside),factor);
          c+=vec3(.018,.025,.025)*(ripple*.48+longWave*.61);
          float spec=pow(max(0.,dot(normalize(vec3(longWave*.14,1.,ripple*.12)),
            normalize(view+normalize(vec3(-.67,.40,.54))))),115.);
          c+=vec3(1.,.88,.59)*spec*(.32+fleck);
          c+=vec3(.36,.38,.31)*smoothstep(.957,.998,fleck)*smoothstep(.19,.9,ripple)*close;
          c=mix(c,vec3(.49,.58,.61),.65*(1.-close));
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    side: DoubleSide,
  })
  const river = new Mesh(new PlaneGeometry(1000, 1000), water)
  river.rotation.x = -Math.PI / 2
  river.position.set(200, -0.32, 70)
  scene.add(river)
  return water
}

// The bright garden's painted sky. It is large, so it is only made when that
// look is first drawn.
export function paintSky() {
  const rng = random(180)
  const c = sheet(4096, 2048)
  const gradient = c.createLinearGradient(0, 230, 0, 1080)
  gradient.addColorStop(0, '#328adc')
  gradient.addColorStop(0.66, '#75caff')
  gradient.addColorStop(0.87, '#aee5ff')
  gradient.addColorStop(1, '#fff7df')
  c.fillStyle = gradient
  c.fillRect(0, 0, 4096, 2048)
  for (let i = 0; i < 27; i++) {
    const x = rng() * 4096,
      y = 540 + rng() * 390,
      s = 0.35 + rng() * 0.78
    for (let j = 0; j < 30; j++) {
      const u = (rng() - 0.5) * 248 * s,
        r = Math.max(4, (1 - Math.abs(u / (145 * s))) * s * (38 + rng() * 59))
      dot(c, x + u, y - r * 0.3, r * 0.89, '#f8fcff7f')
      dot(c, x + u, y - r * 0.47, r * 0.75, '#fffdf889')
    }
  }
  // Distant blue ridgelines stay on the horizon as the player walks.
  for (let layer = 0; layer < 3; layer++) {
    c.fillStyle = ['#94c4da', '#79b8b9', '#589c91'][layer]
    c.beginPath()
    c.moveTo(0, 1210)
    for (let i = 0; i <= 4096; i += 4) {
      const t = (i * tau) / 4096
      const h =
        945 +
        layer * 28 +
        16 * Math.sin(t * 7 + layer * 4) +
        10 * Math.sin(t * 17 - layer * 6) +
        4 * Math.sin(t * 36 + layer * 7) +
        rng() * 4
      c.lineTo(i, h)
    }
    c.lineTo(4096, 1210)
    c.fill()
  }
  const texture = new CanvasTexture(c.canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}
export function sky(scene: Scene) {
  scene.fog = new Fog('#c3e7e0', 8, 71)
  scene.background = new Color('#bce7fa')
  const dome = new Mesh(
    new SphereGeometry(102, 64, 32),
    new MeshBasicMaterial({
      side: BackSide,
      depthWrite: false,
      fog: false,
    }),
  )
  dome.renderOrder = -1
  scene.add(dome)
  return dome
}
