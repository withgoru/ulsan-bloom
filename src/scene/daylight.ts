import {
  DepthTexture,
  Matrix4,
  MeshBasicMaterial,
  OrthographicCamera,
  WebGLRenderTarget,
  type Mesh,
  type Group,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { distance, type Point } from '../world.ts'

const size = 1536
const worldPoint = `
  vec4 plantPoint=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    plantPoint=instanceMatrix*plantPoint;
  #endif
  sitePoint=(modelMatrix*plantPoint).xyz;
`
const shadowShader = `
  uniform float hasDaylight;
  uniform sampler2D shade;
  uniform mat4 fromSun;
  varying vec3 sitePoint;

  float occlusion(vec3 pt){
    vec3 pos=(fromSun*vec4(pt,1.)).xyz*.5+.5;
    vec2 edge=abs(pos.xy-.5);
    float fade=1.-smoothstep(.42,.494,max(edge.x,edge.y));
    if(fade<.002)return 1.;
    const float stepSize=1.0/${size}.0;
    float z=pos.z-.00059;
    vec4 nearDepth=vec4(
      texture2D(shade,pos.xy+stepSize*vec2(.75,.24)).x,
      texture2D(shade,pos.xy+stepSize*vec2(-.24,.75)).x,
      texture2D(shade,pos.xy+stepSize*vec2(-.75,-.24)).x,
      texture2D(shade,pos.xy+stepSize*vec2(.24,-.75)).x);
    return 1.-fade*dot(vec4(.25),smoothstep(vec4(.00001),vec4(.00043),z-nearDepth));
  }

  float fibre(vec2 p){
    p=fract(p*vec2(.1431,.1139));
    p+=dot(p,p.yx+31.75);
    return fract((p.x+p.y)*p.y);
  }
  vec3 daylight(vec3 c){
    float exposed=occlusion(sitePoint);
    float luma=dot(c,vec3(.225,.696,.079));
    float leaf=smoothstep(.02,.36,(c.g-c.r*.89)/max(luma,.022))*smoothstep(.0,.65,(c.g-c.b)/max(luma,.02));
    vec3 pine=mix(c, vec3(luma)*vec3(.69,.87,.55),.38);
    pine*=vec3(.97,1.05,1.01);
    c=mix(c,pine,leaf);
    c=mix(vec3(luma),c,.88);
    float leaves=leaf*smoothstep(.35,3.,sitePoint.y);
    exposed=mix(exposed,.76,leaves*.49);
    vec2 wind=sitePoint.xz+sitePoint.y*vec2(.68,-.52);
    float shafts=smoothstep(.28,.93,.45*sin(wind.x*1.82+wind.y*1.14)+.55*cos(wind.y*1.65+sin(wind.x)));
    c*=1.+leaves*(.09+shafts*.87);
    float lightWood=smoothstep(.067,.26,c.r-c.b);
    vec2 grain=sitePoint.xz+sitePoint.y*vec2(-.67,.14);
    float age=sin(grain.y*144.+sin(grain.x*8.6)+sin(grain.y*17.+grain.x*2.));
    float fresh=1.-smoothstep(3.,11.,length(cameraPosition-sitePoint));
    c*=1.+fresh*(lightWood*age*.041+(fibre(floor(grain*120.))-.5)*.098);
    c*=mix(vec3(.45,.53,.61),vec3(1.13,1.03,.88),exposed);
    c+=vec3(.004,.009,.014)*(1.-exposed);
    // Preserve detail in warm highlights on the white arches.
    return c/(.975+.15*c);
  }
`

// A single light-space depth texture for a local patch. Scenery is static, so
// turning the camera, idling and taking a photograph do not rebuild this map.
export class Daylight {
  private enabled = false
  private lightweight = false
  private surfaces = new Set<MeshBasicMaterial>()
  private target?: WebGLRenderTarget
  private eye = new OrthographicCamera(-38, 38, 33, -33, 0.1, 155)
  private at?: Point
  private params = {
    hasDaylight: { value: 0 },
    shade: { value: null as Texture | null },
    fromSun: { value: new Matrix4() },
  }
  constructor(scene: Scene, sky: Mesh) {
    this.include(scene, sky)
  }
  include(scene: Scene | Group, sky: Mesh) {
    const seen = new Set<MeshBasicMaterial>()
    scene.traverse((object) => {
      const mesh = object as Mesh
      const mat = mesh.material
      if (mesh === sky || !(mat instanceof MeshBasicMaterial) || seen.has(mat)) return
      // A locally lit exhibit still casts a shadow. Its polished surfaces
      // must not pick up the foliage, wood grain or coarse terrain shadows.
      if (mat.userData.localLighting) return
      seen.add(mat)
      const compile = mat.onBeforeCompile
      const key = mat.customProgramCacheKey()
      this.surfaces.add(mat)
      mat.addEventListener('dispose', () => this.surfaces.delete(mat))
      const foliage = mat.alphaTest > 0 && mat.vertexColors
      mat.customProgramCacheKey = () =>
        key + (!this.enabled ? '-plain' : this.lightweight && foliage ? '-leaf' : '-sun')
      mat.onBeforeCompile = (shader, renderer) => {
        compile.call(mat, shader, renderer)
        // Three reuses the last uniform table when a cached program is
        // selected again. Keep the shadow matrix and sampler in the plain
        // variant too, or returning to film projects an unrelated texture.
        Object.assign(shader.uniforms, this.params)
        if (!this.enabled) return
        if (foliage && this.lightweight) {
          // Overlapping leaves have a high fill cost. Light the four corners
          // during slow motion, then restore per-fragment light when still.
          shader.vertexShader =
            shadowShader +
            shader.vertexShader.replace(
              '#include <project_vertex>',
              `#include <project_vertex>
            ${worldPoint}
            if(hasDaylight>.5)vColor.rgb=daylight(vColor.rgb);`,
            )
          return
        }
        shader.vertexShader =
          'varying vec3 sitePoint;\n' +
          shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + worldPoint)
        shader.fragmentShader =
          shadowShader +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `if(hasDaylight>0.5)outgoingLight=daylight(outgoingLight);
           #include <opaque_fragment>`,
          )
      }
    })
  }
  refresh() {
    this.at = undefined
  }
  moving(simple: boolean) {
    if (this.lightweight === simple) return
    this.lightweight = simple
    if (this.enabled) for (const mat of this.surfaces) if (mat.alphaTest > 0) mat.needsUpdate = true
  }
  set(enabled: boolean) {
    if (enabled === this.enabled) return
    this.enabled = enabled
    for (const mat of this.surfaces) mat.needsUpdate = true
    this.params.hasDaylight.value = enabled ? 1 : 0
    this.refresh()
  }
  bake(renderer: WebGLRenderer, scene: Scene, pt: Point, low: boolean) {
    if (this.at && (low || distance(this.at, pt) < 15)) return
    const dest = (this.target ??= new WebGLRenderTarget(size, size, {
      depthTexture: new DepthTexture(size, size),
    }))
    this.eye.position.set(pt.x - 48, 72, pt.z + 39)
    this.eye.lookAt(pt.x, 0, pt.z)
    this.eye.updateMatrixWorld()
    this.params.fromSun.value.multiplyMatrices(this.eye.projectionMatrix, this.eye.matrixWorldInverse)
    // Detach the depth sampler before drawing into its framebuffer.
    this.params.hasDaylight.value = 0
    this.params.shade.value = null
    renderer.setRenderTarget(dest)
    renderer.render(scene, this.eye)
    renderer.setRenderTarget(null)
    this.params.shade.value = dest.depthTexture
    this.params.hasDaylight.value = 1
    this.at = { x: pt.x, z: pt.z }
  }
  dispose() {
    this.target?.dispose()
  }
}
