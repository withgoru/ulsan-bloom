import {
  CanvasTexture,
  DepthTexture,
  Matrix4,
  MeshBasicMaterial,
  OrthographicCamera,
  Scene,
  Vector3,
  WebGLRenderTarget,
  type BufferGeometry,
  type WebGLRenderer,
  DoubleSide,
  Group,
  Mesh,
  ShaderMaterial,
  Texture,
  SRGBColorSpace,
  RepeatWrapping,
} from 'three'
import { sheet } from '../canvas.ts'
import { carving } from '../engravings.ts'
import { type SilverId } from '../silver.ts'
import { random } from '../world.ts'
import { relief } from './rock.ts'

// Use the same top-left origin as the rock drawing and the same eight forms
// as the coins. Keep both solid and incised figures among the larger motifs.
function images() {
  const c = sheet(2000, 1042)
  c.scale(2, 2)
  const rng = random(1542)
  function place(
    id: SilverId,
    x: number,
    y: number,
    w: number,
    h: number,
    angle = 0,
    incised = false,
    opacity = 1,
  ) {
    c.save()
    c.globalAlpha = opacity
    c.translate(x, y)
    c.rotate(angle)
    if (w < 0) c.scale(-1, 1)
    c.drawImage(carving(id, incised), -Math.abs(w) / 2, -h / 2, Math.abs(w), h)
    c.restore()
  }

  // Only a few faint marks survive at the western edge of the drawing.
  place('person', 87, 131, 26, 37, 1.22, false, 0.52)
  place('fish', 43, 94, 12, 15, 0.28, true, 0.59)
  place('fish', 45, 107, 8, 10, 0.5, false, 0.44)

  // The tall cluster of cetaceans faces up the rock. A net separates it
  // from the boats and the people standing over the whaling scene.
  const up = Math.PI
  place('person', 271, 53, 22, 34)
  place('person', 250, 75, 23, 28, -0.1, false, 0.85)
  place('person', 299, 48, 15, 28, 0.22, true)
  place('deer', 226, 103, -20, 16, 0.1)
  place('net', 254, 120, 47, 62, -0.08)
  place('boat', 224, 150, 57, 45, 0.13)
  place('tiger', 243, 196, 59, 40, -0.12, true)
  place('deer', 206, 213, 26, 18, -0.15)
  place('calf', 317, 94, 83, 89, up - 0.12)
  place('whale', 280, 116, 41, 82, up - 0.11, true)
  place('whale', 339, 165, 57, 98, up - 0.15)
  place('whale', 301, 184, 52, 77, up + 0.04)
  place('whale', 280, 197, 26, 56, up + 0.3, true)
  place('person', 347, 213, 27, 23, -0.2)
  place('whale', 333, 271, 64, 102, 0.09)
  place('whale', 299, 254, 41, 76, 0.13, true)
  place('whale', 271, 267, 35, 86, up + 0.18)
  place('whale', 242, 254, 34, 64, up + 0.04)
  place('whale', 217, 254, 32, 68, up - 0.11)
  place('whale', 197, 239, 26, 51, up + 0.11, true)
  place('fish', 226, 268, 24, 28, 0.12)
  place('fish', 298, 302, 30, 37, 0.63)
  place('whale', 242, 307, 29, 53, 0.28)
  place('net', 211, 342, 27, 37, 0.27, false, 0.83)
  place('person', 251, 352, 25, 38, 0.11, true, 0.69)
  place('person', 287, 353, 28, 33, -0.08, false, 0.87)

  // Saddle and the hunting groups on the central face.
  place('whale', 382, 133, 27, 44, up + 0.21)
  place('tiger', 421, 201, 76, 52, 0.015)
  place('deer', 449, 221, -44, 32, -0.15, true)
  place('whale', 471, 182, 34, 90, 0.09, true)
  place('whale', 372, 255, 37, 66, 0.39)
  place('deer', 399, 252, 46, 39, -0.11)
  place('fish', 454, 244, -48, 41, -0.12)
  place('tiger', 452, 285, -55, 40, 0.08, true, 0.81)
  place('deer', 387, 296, -47, 29, -0.08, true)
  place('person', 506, 114, 14, 31, -0.12, true, 0.72)
  place('deer', 562, 112, 68, 41, 0.04)
  place('tiger', 548, 151, 83, 51, -0.08, true)
  place('tiger', 572, 173, -59, 35, 0.27, true)
  place('deer', 617, 152, -50, 29, 0.11, true)
  place('person', 510, 226, 32, 62, -0.14)
  place('calf', 556, 232, 63, 82, up - 0.01)
  place('fish', 543, 257, 30, 32, 0.39)
  place('deer', 588, 230, -37, 52, -0.13)
  place('fish', 634, 216, 57, 48, -0.17)
  place('tiger', 633, 264, 72, 52, 0.18)
  place('whale', 520, 286, 36, 52, up - 0.29)
  place('net', 544, 291, -26, 32, 0.27)
  place('person', 577, 281, 22, 37, 0.3)
  place('tiger', 599, 305, 66, 42, -0.24, true)
  place('deer', 663, 299, 50, 37, 0.13)
  place('boat', 647, 318, -48, 34, 0.39)
  place('person', 671, 339, 37, 47, 0.08)
  place('fish', 573, 337, 41, 28, 0.17)
  place('whale', 576, 363, 42, 66, -1.28)
  place('deer', 608, 358, -40, 34, 0.48)
  place('calf', 647, 377, 49, 61, -0.13)
  place('fish', 678, 400, -46, 28, 0.03)
  place('tiger', 688, 383, 46, 34, 0.19, true)
  place('person', 721, 341, 32, 53, 0.25)
  place('boat', 737, 390, 50, 33, 0.32)

  // The long sloping arm carries a boat and mostly land animals.
  place('boat', 688, 113, 49, 39, -0.1)
  place('person', 688, 165, 23, 49, 0.13, true)
  place('tiger', 761, 194, -58, 39, 0.13)
  place('deer', 793, 218, 63, 40, -0.25, true)
  place('deer', 833, 186, -32, 40, -0.36)
  place('boat', 853, 221, 40, 35, 0.26, false, 0.87)
  place('deer', 776, 250, -44, 41, 0.09)
  place('tiger', 754, 274, -52, 39, 0.53, true)
  place('person', 806, 276, 22, 34, 0.04)
  place('deer', 842, 259, -43, 30, 0.19)
  place('tiger', 860, 283, 47, 29, 0.13, true)
  place('deer', 790, 319, 61, 47, -0.17)
  place('deer', 790, 354, 49, 46, 0.01)
  place('tiger', 846, 331, -65, 53, 0.13)
  place('fish', 822, 354, 29, 22, -0.06)
  place('tiger', 862, 374, -61, 38, 0.19, true)
  place('whale', 892, 334, 33, 73, up - 0.62)
  place('person', 931, 372, -22, 33, -0.39)
  place('fish', 966, 357, 27, 30, 0.68)

  place('tiger', 544, 402, 57, 38, 0.17)
  place('deer', 542, 427, -53, 35, -0.23)
  place('fish', 548, 465, 48, 22, 0.13, true, 0.64)
  place('person', 578, 393, 16, 35, -0.13)
  place('whale', 597, 435, 44, 44, up)
  place('deer', 632, 439, 26, 33, -0.16)
  place('deer', 731, 424, -32, 28, 0.13)
  place('fish', 753, 442, -58, 42, 0.09)
  place('net', 784, 437, 36, 33, 0.11)
  place('deer', 833, 464, -27, 22, 0.21)
  place('tiger', 910, 463, -40, 33, -0.12)

  // Short pecked traces between the main forms.
  for (let i = 0; i < 120; i++) {
    const x = 185 + rng() * 704,
      y = 76 + rng() * 323
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + 6 * rng(), y + 1 + 7 * rng())
    c.lineTo(x + 8 * rng(), y + 4 + 9 * rng())
    c.lineWidth = 0.5 + rng() * 1.4
    c.strokeStyle = '#ffffff66'
    c.stroke()
  }
  return new CanvasTexture(c.canvas)
}

// Decode the two local CC0 textures during the walk to the last coin.
// A slow or blocked image must not prevent the scene or lesson from running.
let pending: Promise<void> | undefined
let maps: HTMLImageElement[] | undefined
export function prepareStone() {
  return (pending ??= Promise.all(
    [new URL('./stone/face.webp', import.meta.url), new URL('./stone/normal.webp', import.meta.url)].map(
      async (url) => {
        const image = new Image()
        image.src = url.href
        await image.decode()
        return image
      },
    ),
  ).then(
    (loaded) => {
      maps = loaded
    },
    () => {
      pending = undefined
    },
  ))
}

function surfaces() {
  const stoneMap = new Texture(),
    stoneNormal = new Texture()
  const loaded = { value: 0 }
  stoneMap.colorSpace = SRGBColorSpace
  function apply() {
    if (!maps) return
    for (const [i, tex] of [stoneMap, stoneNormal].entries()) {
      tex.wrapS = tex.wrapT = RepeatWrapping
      tex.image = maps[i]
      tex.needsUpdate = true
    }
    loaded.value = 1
  }
  if (maps) apply()
  else void prepareStone().then(apply)
  return { stoneMap: { value: stoneMap }, stoneNormal: { value: stoneNormal }, loaded }
}

function rockMaterial(art: Texture) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      ...surfaces(),
      shade: { value: null },
      fromSun: { value: new Matrix4() },
      sun: { value: new Vector3(-0.48, 0.81, 0.49).normalize() },
      carving: { value: art },
      time: { value: 0 },
      rain: { value: 0 },
      wear: { value: 0 },
      light: { value: 0 },
    },
    vertexShader: `
      varying vec3 face,p,world;
      varying vec2 st;
      varying float occlusion;
      attribute float exposure;
      void main(){
        occlusion=exposure;
        p=position;
        st=uv;
        face=mat3(modelMatrix)*normal;
        vec4 w=modelMatrix*vec4(position,1.);
        world=w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      varying vec3 face,p,world;
      varying vec2 st;
      varying float occlusion;
      uniform sampler2D carving,stoneMap,stoneNormal;
      uniform float loaded;
      uniform vec3 sun;
      uniform mat4 fromSun;
      uniform sampler2D shade;
      float sunlight(vec3 point){
        vec3 clip = (fromSun*vec4(point,1.)).xyz*.5+.5;
        float d = clip.z-.00085;
        vec2 halfStep = vec2(.00056,0.);
        vec4 depths = vec4(texture2D(shade,clip.xy+halfStep).r,
          texture2D(shade,clip.xy-halfStep).r,texture2D(shade,clip.xy+halfStep.yx).r,
          texture2D(shade,clip.xy-halfStep.yx).r);
        return 1.-dot(vec4(.25),smoothstep(vec4(0.),vec4(.0008),d-depths));
      }
      uniform float time, rain, wear, light;
      float hash(vec2 q){
        vec3 p=fract(q.xyx*vec3(.1031,.1239,.1099));
        p+=dot(p,p.yxz+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float noise(vec2 q){
        vec2 i=floor(q),f=fract(q);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
          mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      // Relief from short flake edges and chisel cuts, in object space.
      // Scale by screen-space derivatives to keep the depth stable as the
      // camera moves from the wide river view to the wet carvings.
      vec3 chisel(vec3 n, float height) {
        vec3 x=dFdx(p), y=dFdy(p);
        vec3 a=cross(y,n), b=cross(n,x);
        float det=dot(x,a);
        vec3 slope=(dFdx(height)*a+dFdy(height)*b)*sign(det);
        return normalize(n-slope/max(abs(det),.000001));
      }
      void main(){
        if(world.y<0.)discard;
        vec3 V=normalize(cameraPosition-world),N=normalize(face);
        if(dot(V,N)<0.)N=-N;
        vec2 q=p.xy+vec2(.54,.16)*p.z;
        float panel=step(.0001,st.x);
        vec2 layerUV=q*vec2(.127,.193)+vec2(.49,.24);
        vec2 smallUV=vec2(q.x*.29+q.y*.043,q.y*.28-q.x*.008)+vec2(.23,.68);
        vec3 sampleRock=texture2D(stoneMap,layerUV).rgb;
        vec3 smallRock=texture2D(stoneMap,smallUV).rgb;
        vec3 bump=texture2D(stoneNormal,layerUV).xyz*2.-1.;
        vec3 smallBump=texture2D(stoneNormal,smallUV).xyz*2.-1.;
        float fleck=noise(q*104.);
        float grit=noise(q*54.+p.z);
        float bed=noise(q*vec2(.69,1.68));
        float large=noise(q*vec2(1.35,3.75)+bed*.33);
        float shale=noise(q*vec2(5.5,10.)+large*.87);
        float layer=noise(q*vec2(19.,28.)+shale*.77);
        float grain=mix(hash(floor(q*207.)),.5,smoothstep(.6,2.1,length(fwidth(q))*90.));
        float shelf=q.y+q.x*.045+bed*.13+large*.072+shale*.025+grit*.012;
        float joint=abs(fract(q.x*.33+q.y*.152+bed*.116+large*.047+shale*.012)-.5);
        float crack=(1.-smoothstep(.002,.004+grit*.006,joint))*smoothstep(.18,.65,bed);
        float seam=abs(fract(shelf*.495+bed*.18-.021*q.x)-.5);
        float mortar=(1.-smoothstep(.002,.008+fleck*.003,seam))*smoothstep(.35,.7,large);
        float vein=(1.-smoothstep(.006,.022,abs(seam-.032)))*smoothstep(.31,.7,shale);
        float spall=smoothstep(.48,.57,layer*.37+shale*.38+large*.25);
        float fault=clamp(crack*.7+mortar*.65,0.,1.);
        float high=smoothstep(5.15,7.72,p.y+bed*1.04+large*.73)*(1.-panel);
        vec2 tex=st+vec2(fleck-.5,grit-.5)*vec2(.0011,.0022);
        float signet=texture2D(carving,tex).a;
        float eroded=1.-smoothstep(.24,.44,wear*1.52-.48*large-.33*grit-.44*st.y-.086*fleck);
        float mark=signet*eroded;
        float cut=mark*(.74+.26*grit);
        float detail=(layer-.5)*.006+(fleck-.5)*.005+(grit-.5)*.006+(spall-.5)*.008;
        N=chisel(N,detail*.51-.015*fault-.014*cut+.003*vein);
        vec2 grainSlope=bump.xy*mix(1.24,.54,panel)+smallBump.xy*mix(.6,.32,panel);
        N=normalize(N+vec3(grainSlope*loaded,0.));
        float sunniness=sunlight(p);
        vec3 direct=mix(vec3(1.,.89,.76),vec3(.57,.75,.94),rain);
        float diffuse=max(dot(N,sun),0.)*mix(.06,1.,sunniness);
        float wet=clamp(rain+1.-smoothstep(1.,2.65,time*.75-p.y*.53),0.,1.);
        vec3 stone=mix(vec3(.145,.091,.059),vec3(.385,.284,.194),
          .36*large+.18*bed+.13*shale+.18*grit+.15*layer);
        vec3 mineral=mix(sampleRock,smallRock,.23);
        float value=dot(mineral,vec3(.33,.5,.17));
        vec3 sandstone=mix(mineral*vec3(.83,1.0,1.31),vec3(value),.42);
        sandstone*=vec3(1.5,1.41,1.32);
        stone=mix(stone,sandstone,loaded*mix(.9,.62,panel));
        stone=mix(stone,vec3(.075,.096,.109)*(.3+5.*value),high*.76);
        stone+=vec3(.12,.101,.084)*vein;
        stone*=.68+.32*grain+.19*grit+.10*spall;
        stone*=1.-.8*fault;
        // The rock is continuous behind the panel, cooler in the crevices.
        stone*=mix(.81,.96,panel);
        stone*=mix(1.,.33,1.-smoothstep(-.81,-.15,p.z));
        stone*=1.-.33*(1.-panel)*(1.-smoothstep(.5,1.7,p.y))*smoothstep(-1.,-.25,-p.z);
        stone*=mix(vec3(1.),vec3(1.,.94,.93),panel);
        vec3 lit=stone*(.38+diffuse*1.31)*direct;
        lit*=1.-.37*wet;
        lit*=mix(.67+.16*rain,1.,sunniness);
        vec3 patina=mix(vec3(.83,.568,.33),vec3(.59,.46,.31),wet);
        float gold=mark*light*(.7+.3*grit);
        lit=mix(lit,patina*(.61+.46*diffuse+.17*fleck),gold*.94);
        lit+=vec3(.06,.041,.012)*gold*(1.-wet)*spall;
        float stream=noise(vec2(q.x*28.+large*.42,q.y*1.1+time*3.4));
        float drop=pow(max(stream-.31,0.)*1.34,7.);
        lit+=vec3(.41,.61,.73)*(wet*drop*(.13+shale*.59)+wet*.42*pow(max(0.,dot(normalize(sun+V),N)),14.));
        lit*=.37+.63*smoothstep(0.,1.24,world.y);
        gl_FragColor=vec4(lit*occlusion,1.);
        #include <colorspace_fragment>
      }`,
  })
}
// The outcrop rises as a single body. A local depth pass can therefore
// shadow the recesses, ledge and side walls throughout the entire shot.
function bakeShadow(geometry: BufferGeometry, material: ShaderMaterial, renderer: WebGLRenderer) {
  const size = 1024
  const target = new WebGLRenderTarget(size, size, { depthTexture: new DepthTexture(size, size) })
  const camera = new OrthographicCamera(-8, 8, 7, -7, 0.2, 39)
  const center = new Vector3(0, 3, -0.7)
  camera.position.copy(center).addScaledVector(material.uniforms.sun.value, 20)
  camera.lookAt(center)
  camera.updateMatrixWorld()
  const shade = new MeshBasicMaterial({ colorWrite: false, side: DoubleSide })
  const local = new Scene()
  local.add(new Mesh(geometry, shade))
  const previous = renderer.getRenderTarget()
  try {
    renderer.setRenderTarget(target)
    renderer.render(local, camera)
  } finally {
    renderer.setRenderTarget(previous)
    shade.dispose()
  }
  material.uniforms.fromSun.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  material.uniforms.shade.value = target.depthTexture
  return target
}
export function carvedStone() {
  const group = new Group(),
    material = rockMaterial(images()),
    slab = new Mesh(relief(), material)
  group.add(slab)
  let shadow: WebGLRenderTarget | undefined
  return {
    group,
    uniforms: material.uniforms,
    illuminate(renderer: WebGLRenderer) {
      shadow ??= bakeShadow(slab.geometry, material, renderer)
    },
    dispose() {
      const u = material.uniforms
      u.carving.value.dispose()
      u.stoneMap.value.dispose()
      u.stoneNormal.value.dispose()
      shadow?.dispose()
    },
  }
}
