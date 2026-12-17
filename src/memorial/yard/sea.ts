import {
  BackSide,
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  WebGLRenderTarget,
  type Scene,
  type WebGLRenderer,
} from 'three'
import { random } from '../../world.ts'
import { tau, v } from '../../scene/mesh.ts'

// A tile of wave slopes, not an image of the water. Integer spatial
// frequencies keep the derivatives continuous at both repeat boundaries.
function slopes() {
  const n = 256
  const pixels = new Uint8Array(n * n * 4)
  const rnd = random(4832)
  const waves = Array.from({ length: 54 }, () => {
    const length = 3 + 46 * rnd() ** 2
    const a = 2.2 + (rnd() - 0.5) * 2.43
    const dx = Math.round(length * Math.cos(a)),
      dz = Math.round(length * Math.sin(a))
    return { dx, dz, scale: (1 / length) * (0.35 + 0.65 * rnd()), phase: rnd() * tau }
  })
  // Build sine and cosine tables once for both axes.
  const displacements = new Float32Array(n * n * 2)
  for (const wave of waves) {
    const { dx, dz, scale, phase } = wave
    const sin = Array.from({ length: n }, (_, i) => scale * Math.sin((i / n) * tau + phase))
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const h = sin[(dx * i + dz * j) & (n - 1)]
        const k = 2 * (j * n + i)
        displacements[k] += dx * h
        displacements[k + 1] += dz * h
      }
    }
  }
  for (let i = 0; i < n * n; i++) {
    pixels[i * 4] = 128 + 124 * Math.tanh(0.148 * displacements[2 * i])
    pixels[i * 4 + 1] = 128 + 124 * Math.tanh(0.148 * displacements[2 * i + 1])
    pixels[i * 4 + 2] = rnd() * 255
    pixels[i * 4 + 3] = 255
  }
  const tex = new DataTexture(pixels, n, n)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

const vertexShader = `
  varying vec3 site;
  void main(){
    site=(modelMatrix * vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
  }
`
const air = `
  varying vec3 site;
  uniform sampler2D slopes;
  uniform float amber;
  float solar(vec2 azimuth){
    return max(0.,dot(azimuth,vec2(.35,-.93675)));
  }
  vec3 sky(vec3 dir){
    float h=max(0.,dir.y);
    float alignment=solar(normalize(dir.xz));
    vec3 cloud=mix(vec3(.817,.825,.84),vec3(.41,.594,.78),smoothstep(.0,.83,h));
    float veil=texture2D(slopes,dir.xz*.059+dir.y*.048).b;
    float shine=.005+.117*pow(alignment,10.);
    cloud+=vec3(1.,.934,.825)*(shine+veil*.047);
    return mix(cloud, mix(vec3(1.2,.69,.41),vec3(.34,.48,.63),smoothstep(.0,.55,h)),amber*.8);
  }
`
const output = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
const ocean =
  air +
  `
  uniform mat4 mirrored;
  uniform sampler2D seaImage;
  uniform float time;
  void main() {
    vec3 ray=normalize(site-cameraPosition);
    vec2 q=site.xz;
    float h=-ray.y;
    vec2 a=texture2D(slopes,q*.488+vec2(.0032,.011)*time).rg-.5;
    vec2 b=texture2D(slopes,q*1.537-vec2(.008,.019)*time).rg-.5;
    vec2 c=texture2D(slopes,q*3.16+vec2(-.017,.027)*time).rg-.5;
    vec2 r=(a+.9*b+1.1*c);
    float swell=r.y-r.x*.79;
    vec3 n=normalize(vec3(r.x*.29,1.,r.y*.29));
    vec2 bearing=normalize(ray.xz);
    float toward=solar(bearing);
    float west=pow(toward,22.);
    float shade=(1.-smoothstep(.44,2.82,abs(q.y)+max(abs(q.x)-2.78,0.)))*(1.-amber*.8);
    west*=1.-.97*shade;
    float airlight=pow(1.-smoothstep(.0,.71,h),3.);
    float light=clamp(1.+swell*.83,.31,1.95);
    float crest=smoothstep(.31,1.03,swell);
    vec3 blue=mix(vec3(.012,.031,.078), vec3(.091,.157,.245),airlight);
    blue+=vec3(.021,.042,.055)*smoothstep(.27,.74,h);
    blue*=light;
    blue+=mix(vec3(1.,.965,.875),vec3(1.,.58,.3),amber)*(.73*west*pow(1.-h*.58,3.)*(.92+.35*swell)+crest*west*.49);
    float brush=pow(max(0.,dot(reflect(ray,n),normalize(vec3(.37,.23,-.91)))),190.);
    blue+=vec3(.96,.849,.68)*brush*.33*(1.-shade);
    vec4 proj=mirrored*vec4(site,1.);
    vec2 uv=.5+.5*proj.xy/proj.w;
    float fade=1.-smoothstep(.45,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
    vec4 ship=texture2D(seaImage,uv+r*vec2(.016,.074));
    float mirror=.66*(1.-.45*h)*fade;
    blue=blue*(1.-ship.a*mirror)+ship.rgb*mirror*vec3(.48,.58,.78);
    blue=mix(blue,vec3(.004,.012,.043)*(.74+.5*light),max(.57*shade,ship.a*.69*fade));
    blue*=1.-.29*shade;
    blue+=vec3(.21,.27,.32)*crest*.135;
    float haze=1.-smoothstep(0.,.134,h);
    gl_FragColor=vec4(mix(blue,sky(ray),.735*haze),1.);
` +
  output

export class Sea {
  private slopes = slopes()
  private water
  private sky
  private image = new WebGLRenderTarget(800, 500)
  private mirror = new PerspectiveCamera()
  private clip = [new Plane(v(0, 1, 0), -0.001)]
  readonly amber = { value: 0 }

  constructor(scene: Scene) {
    const maps = { slopes: { value: this.slopes }, amber: this.amber }
    this.sky = new Mesh(
      new SphereGeometry(168, 36, 16),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        vertexShader,
        uniforms: maps,
        fragmentShader:
          air + 'void main(){ gl_FragColor=vec4(sky(normalize(site-cameraPosition)),1.);' + output,
      }),
    )
    this.water = new Mesh(
      new PlaneGeometry(1400, 1400),
      new ShaderMaterial({
        uniforms: {
          ...maps,
          seaImage: { value: this.image.texture },
          mirrored: { value: new Matrix4() },
          time: { value: 0 },
        },
        vertexShader,
        fragmentShader: ocean,
      }),
    )
    this.sky.renderOrder = -4
    this.water.rotation.x = -Math.PI / 2
    scene.add(this.sky, this.water)
  }

  // Only refresh the planar reflection when the orbit or the exhibit changes.
  draw(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, time: number, refresh = true) {
    const uniforms = this.water.material.uniforms
    this.sky.position.copy(camera.position)
    uniforms.time.value = time
    if (refresh) {
      const old = renderer.getRenderTarget(),
        clip = renderer.clippingPlanes
      const clear = renderer.getClearColor(new Color()),
        alpha = renderer.getClearAlpha()
      const mirror = this.mirror
      mirror.copy(camera)
      mirror.position.y *= -1
      const angles = camera.rotation.clone().reorder('YXZ')
      mirror.rotation.set(-angles.x, angles.y, 0, 'YXZ')
      mirror.updateMatrixWorld()
      uniforms.mirrored.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
      this.sky.visible = this.water.visible = false
      renderer.clippingPlanes = this.clip
      renderer.setClearColor(0, 0)
      try {
        renderer.setRenderTarget(this.image)
        renderer.render(scene, mirror)
      } finally {
        renderer.setRenderTarget(old)
        renderer.setClearColor(clear, alpha)
        renderer.clippingPlanes = clip
        this.water.visible = this.sky.visible = true
      }
    }
    renderer.render(scene, camera)
  }
  dispose() {
    this.image.dispose()
    this.slopes.dispose()
    for (const obj of [this.water, this.sky]) {
      obj.material.dispose()
      obj.geometry.dispose()
      obj.removeFromParent()
    }
  }
}
