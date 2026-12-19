import { DoubleSide, MeshBasicMaterial } from 'three'
import { color, v, type Batch } from '../../scene/mesh.ts'
import type { Structure } from '../../scene/structure.ts'

export const enamel = '#d43e19',
  light = '#ee5924',
  shade = '#8d2513',
  seal = '#14181c',
  chrome = '#d1d5cf',
  rubber = '#282a2c',
  hub = '#7b8383'

// A rolled edge around a pressed rectangular opening. Sections run from
// the outside of the stamping to its centre in the transverse YZ plane.
type Section = [depth: number, inset: number, tint: string]
export function frame(
  b: Structure,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  radius: number,
  sections: Section[],
) {
  const side = Math.sign(x)
  b.rings(sections.length - 1, 24, (row, angle) => {
    const [d, inset, tint] = sections[row]
    const corner = Math.floor((angle + 1e-6) / (Math.PI * 0.5))
    const a = (((angle * 12) / Math.PI - corner) * Math.PI) / 10
    const r = Math.max(0.001, radius - inset)
    const u = (corner === 0 || corner === 3 ? 1 : -1) * Math.max(0, w / 2 - inset - r) + r * Math.cos(a)
    const t = (corner < 2 ? 1 : -1) * Math.max(0, h / 2 - inset - r) + r * Math.sin(a)
    return [v(x + d * side, y + t, z + u), color(tint, 0.9 + 0.23 * Math.sin(a) + 0.13 * Math.cos(a))]
  })
}

export function brightBand(b: Structure, x: number, y: number, z: number, w: number, h: number) {
  frame(b, x, y, z, w, h, 0.014, [
    [0, 0, seal],
    [0.012, 0.007, '#fffff6'],
    [0.012, 0.014, '#9ba3a3'],
    [0.008, 0.019, seal],
  ])
}

// Approximate the broad reflection of sky, distant trees and ground in a
// clear coat. The glint travels over the panels as the visitor walks round.
function finish(mat: MeshBasicMaterial, glass: boolean) {
  mat.userData.localLighting = true
  mat.customProgramCacheKey = () => (glass ? 'pony-glazing' : 'pony-enamel')
  mat.onBeforeCompile = (shader) => {
    const vary = 'varying vec3 ponyPoint, localPanel;\n'
    shader.vertexShader =
      vary +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nponyPoint=(modelMatrix*vec4(transformed,1.)).xyz; localPanel=position;',
      )
    shader.fragmentShader =
      vary +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 ray=normalize(cameraPosition-ponyPoint);
        vec3 n=normalize(cross(dFdx(ponyPoint), dFdy(ponyPoint)));
        vec3 r=reflect(-ray,n);
        float edge=pow(1.-abs(clamp(dot(n,ray),-1.,1.)),3.);
        float sky=smoothstep(.018,.18,r.y+.039*sin(11.*r.x+8.*r.z));
        vec3 tint=mix(vec3(.054,.042,.03),vec3(.63,.78,.87),sky);
        float softBox=smoothstep(.81,.97,dot(r,normalize(vec3(.42,.77,-.35))));
        float strip=smoothstep(.93,.997,abs(dot(r,normalize(vec3(.09,.47,.92)))));
        ${
          glass
            ? `
          float veil=smoothstep(1.76,2.49,localPanel.y);
          outgoingLight+=tint*(.044+.13*veil+.26*edge)+vec3(.054*softBox+.06*strip);
          diffuseColor.a+=edge*.29+.045*veil;
        `
            : `
          float keyLight=dot(n,normalize(vec3(.42,.76,.5)));
          outgoingLight*=.75+.23*keyLight+.08*n.y;
          // The long roof and bonnet pick up a soft strip of reflected light.
          float band=localPanel.z+.21*localPanel.x+r.x*.67;
          float glint=1.-smoothstep(.065,.32,abs(band+.59));
          float coat=.012+.05*edge+.064*glint*smoothstep(.85,.99,n.y);
          float gloss=smoothstep(.93,1.32,localPanel.y);
          outgoingLight+=gloss*(tint*coat+vec3(.062*softBox+.115*strip));
        `
        }
        #include <opaque_fragment>
      `,
      )
  }
}

export function skinMesh(batch: Batch, glass = false) {
  const mat = new MeshBasicMaterial({
    vertexColors: true,
    side: DoubleSide,
    transparent: glass,
    depthWrite: !glass,
    opacity: glass ? 0.38 : 1,
  })
  finish(mat, glass)
  const mesh = batch.build(mat)
  mesh.name = glass ? 'glass' : 'enamel'
  return mesh
}
