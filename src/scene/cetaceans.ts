import { DoubleSide, ShaderMaterial } from 'three'
import { random } from '../world.ts'
import { Form, profile, type Section } from './anatomy.ts'
import { color, v } from './mesh.ts'

// Local +X is the swimming direction. All appendages share a single
// travelling wave so there is no seam between the peduncle and the flukes.
function skin(whale: boolean) {
  return new ShaderMaterial({
    side: DoubleSide,
    vertexColors: true,
    uniforms: { phase: { value: 0 }, lengthScale: { value: whale ? 1 : 0.213 } },
    vertexShader: `
      uniform float phase,lengthScale;
      varying vec3 albedo,p,n,world;
      void main(){
        albedo=color;
        p=position/lengthScale;
        vec3 q=p, norm=normal;
        float u=clamp((.9-q.x)/8.4,0.,1.);
        float w=phase-3.9*u;
        float amplitude=1.54;
        q.y+=amplitude*sin(w)*u*u;
        q.z+=.44*cos(w*.75)*u*u;
        q.x+=.27*pow(u,3.)*(1.+.7*cos(w));
        float slope=amplitude*(3.9*cos(w)*u-2.*sin(w))*u/8.4;
        norm.x-=slope*norm.y;
        // Slow rotation of the long pectorals, with the shoulder fixed.
        float reach=smoothstep(.89,1.45,abs(p.z)) * smoothstep(-4.8,-2.5,p.x);
        float a=sign(q.z)*reach*(.12+.278*sin(.72*phase+.48*q.z));
        mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
        q.yz=turn*q.yz;
        norm.yz=turn*norm.yz;
        n=mat3(modelMatrix)*norm;
        vec4 loc=modelMatrix*vec4(q*lengthScale,1.);
        world=loc.xyz;
        gl_Position=projectionMatrix*viewMatrix*loc;
      }`,
    fragmentShader: `
      uniform float lengthScale,phase;
      varying vec3 p,n,world,albedo;
      float hash(vec3 q){
        q=fract(q*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec3 q){
        vec3 i=floor(q),f=fract(q);
        f=f*f*(3.-2.*f);
        vec2 k=vec2(0.,1.);
        return mix(mix(mix(hash(i),hash(i+k.yxx),f.x),mix(hash(i+k.xyx),hash(i+k.yyx),f.x),f.y),
          mix(mix(hash(i+k.xxy),hash(i+k.yxy),f.x),mix(hash(i+k.xyy),hash(i+1.),f.x),f.y),f.z);
      }
      void main(){
        vec3 V=normalize(cameraPosition-world);
        vec3 N=normalize(n);
        if(dot(V,N)<0.) N=-N;
        vec3 paint=albedo;
        float mottle=noise(p*vec3(2.7,5.5,6.));
        float speckle=noise(p*vec3(24.,33.,32.));
        float grain=noise(p*vec3(75.,88.,94.));
        if(lengthScale>.9){
          float barnacle=smoothstep(.73,.88,mottle*.41+speckle*.59);
          paint*=.76+mottle*.3+grain*.18;
          paint+=vec3(.34,.41,.42)*barnacle*clamp(p.x*.4+.3,.15,1.);
          // Plicated throat, tapering to a point under the lower jaw.
          float throat=smoothstep(-1.,2.1,p.x)*(1.-smoothstep(5.2,5.8,p.x))*
            (1.-smoothstep(-.39,-.16,p.y))*(1.-smoothstep(1.24,1.32,abs(p.z)));
          float angle=atan(p.z,-p.y+.03);
          float folds=angle*51.+1.65*sin(.6*p.x+angle)+p.x*.6;
          float line=smoothstep(.43,1.,cos(folds));
          paint*=1.-throat*line*.57;
          N=normalize(N+vec3(0.,sin(angle),cos(angle))*.095*sin(folds)*throat);
        }
        vec3 key=normalize(vec3(.51,.81,-.46));
        float facing=max(0.,dot(N,V));
        float rim=pow(1.-facing,3.1);
        float skylight=smoothstep(-.64,.91,N.y);
        vec3 L=mix(vec3(.21,.58,.79),vec3(.47,.75,1.),skylight)+max(dot(N,key),0.)*vec3(1.08,1.28,1.45);
        vec3 lit=paint*L;
        lit+=vec3(.014,.048,.085)*pow(1.-facing,1.3);
        lit+=mix(vec3(.14,.68,.89),vec3(.94,.81,.61),max(0.,N.x))*rim*(.27+.64*skylight);
        float wet=pow(max(0.,dot(normalize(V+key),N)),32.);
        lit+=vec3(.46,.73,1.)*wet*(.17+speckle*.35);
        // Reflected wavelets trace the underside.
        float a=sin(p.x*5.+p.y*3.4+sin(p.z*3.+phase)+phase*.47);
        float b=sin(p.y*8.+p.z*3.7+sin(p.x*2.6+phase*.44));
        lit+=vec3(.03,.19,.22)*(1.-skylight)*pow(max(0.,1.-abs(a+b)*.71),9.)*.22;
        if(world.y<0.) discard;
        gl_FragColor=vec4(lit,1.);
        #include <colorspace_fragment>
      }`,
  })
}

const whale: Section[] = [
  [-6.23, 0.006, 0.094, 0.073],
  [-5.56, -0.064, 0.203, 0.127],
  [-4.84, -0.091, 0.307, 0.174],
  [-4.05, -0.05, 0.427, 0.295],
  [-3.27, 0.05, 0.593, 0.449],
  [-2.51, 0.14, 0.74, 0.583],
  [-1.16, 0.133, 0.984, 0.943],
  [0.12, 0.063, 1.168, 1.22],
  [1.15, 0.024, 1.235, 1.32],
  [1.99, 0.013, 1.188, 1.257],
  [2.74, 0.01, 1.013, 1.196],
  [3.36, -0.033, 0.823, 1.134],
  [4.08, -0.047, 0.627, 0.996],
  [4.76, -0.04, 0.491, 0.774],
  [5.287, -0.015, 0.376, 0.526],
  [5.633, 0.016, 0.253, 0.302],
  [5.788, 0.036, 0.097, 0.144],
  [5.817, 0.044, 0, 0],
]
const dolphin: Section[] = [
  [-1.061, -0.056, 0.044, 0.03],
  [-0.878, -0.05, 0.091, 0.048],
  [-0.55, -0.014, 0.156, 0.099],
  [-0.193, 0.016, 0.222, 0.184],
  [0.088, 0.021, 0.272, 0.247],
  [0.322, 0.016, 0.276, 0.253],
  [0.58, 0.024, 0.242, 0.228],
  [0.735, 0.022, 0.201, 0.181],
  [0.831, 0.01, 0.14, 0.136],
  [0.88, -0.02, 0.076, 0.106],
  [0.933, -0.044, 0.042, 0.077],
  [1.119, -0.033, 0.032, 0.048],
  [1.165, -0.023, 0.024, 0.022],
  [1.172, -0.02, 0, 0],
]

function humpback(f: Form) {
  const rng = random(293)
  f.body(
    whale,
    (x, up, _, u) => {
      const margin = -0.48 + 0.22 * Math.sin(u * 8.3) + 0.061 * Math.sin(x * 2.4) + rng() * 0.042
      const tint = color('#1a3246').lerp(color('#496683'), 0.32 + 0.22 * up + 0.12 * Math.sin(x * 2.7))
      return tint.lerp(color('#c2d9d9'), Math.min(1, Math.max(0, (margin - up) * 7)))
    },
    88,
    7,
  )
  f.foil(
    [
      [-1.816, -3.38, 0.627, 0],
      [-2.386, -3.158, 0.947, 0],
      [-2.637, -2.821, 1.114, 0],
      [-2.991, -2.999, 1.266, 0],
    ],
    '#213649',
    true,
    0.133,
  )
  // Low paired blowholes just aft of the head.
  for (const s of [-1, 1]) {
    f.ellipsoid(v(2.252, 1.163, 0.082 * s), 0.152, 0.025, 0.056, color('#081927'), 14, 7)
    // Long white, scalloped pectorals are distinctive to the humpback.
    const flipper: Section[] = [
      [1.946, 0.208, -0.295, 0.825 * s],
      [1.553, 0.096, -0.406, 1.538 * s],
      [1.174, -0.118, -0.536, 2.08 * s],
      [0.655, -0.591, -0.654, 2.714 * s],
      [0.108, -1.023, -0.772, 3.172 * s],
      [-0.507, -1.537, -0.846, 3.59 * s],
      [-1.111, -1.94, -0.911, 3.92 * s],
      [-1.878, -2.381, -0.902, 4.17 * s],
      [-2.659, -2.673, -0.761, 4.355 * s],
    ]
    const ivory = '#abbfc1',
      fin = profile(flipper, 5)
    for (let i = 4; i < fin.length - 1; i += 3) fin[i][0] += 0.069 * (1 - i * 0.014)
    f.foil(
      fin,
      (u, a, t) =>
        color(
          t > 0 && u < 0.12 && a > 0.1 ? '#526982' : ivory,
          0.76 + 0.21 * u + 0.09 * Math.cos(12 * a + u * 6),
        ),
      false,
      0.098,
      2,
    )
    for (let i = 4; i < fin.length - 1; i += 3) {
      const [x, , y, z] = fin[i],
        r = 0.076 - i * 0.0013
      f.ellipsoid(v(x - 0.043, y, z), r * 0.96, r * 0.48, r * 0.79, color(ivory), 9, 5)
    }
    const tail: Section[] = [
      [-5.529, -6.513, 0.028, 0],
      [-5.647, -6.746, 0.027, 0.135 * s],
      [-5.824, -6.93, 0.027, 0.513 * s],
      [-6.021, -7.012, 0.048, 0.897 * s],
      [-6.38, -7.086, 0.098, 1.392 * s],
      [-6.728, -7.156, 0.165, 1.777 * s],
      [-7.142, -7.315, 0.192, 2.164 * s],
      [-7.534, -7.544, 0.159, 2.435 * s],
    ]
    f.foil(
      tail,
      (u, s, t) => color(t < -0.22 && s < 0.81 && u < 0.89 ? '#cbd6d5' : '#243c56'),
      false,
      0.092,
      6,
    )
  }
  // Map detail to the actual sampled surface. Offsets are fractions of the
  // height, so the jaw line curves with both sides of the narrowing head.
  const spine = profile(whale, 7)
  for (const s of [-1, 1]) {
    for (let i = 67; i < spine.length - 1; i++) {
      const pt = (j: number, a: number, r: number = 1) => {
        const [x, y, h, w] = spine[j]
        return v(x, y + Math.cos(a) * h * r, Math.sin(a) * w * r * s)
      }
      const jaw = (j: number) => pt(j, 1.619 + 0.246 * Math.cos((j - 66) * 0.088), 1.006)
      f.pole(jaw(i), jaw(i + 1), 0.015, 0.015, '#091a2a', 9, 1)
      if (i > 70 && i < 115) {
        for (let j = 0; j < 4; j++) {
          const a = 0.033 + rng() * 1.51,
            r = 0.008 + rng() ** 3 * 0.025
          f.ellipsoid(pt(i, a), r, r * 0.71, r, color('#9daad0'), 6, 4)
        }
        if (i % 5 === 0)
          for (const a of [0.22, 0.87, 1.304]) {
            const r = 0.038 + 0.031 * rng()
            f.ellipsoid(pt(i, a + 0.074 * rng()), r * 1.6, r * 0.87, r, color('#536879'), 9, 6)
          }
      }
    }
    // Lateral eyelid just behind the jaw hinge.
    f.ellipsoid(v(2.367, -0.164, 1.196 * s), 0.188, 0.095, 0.055, color('#152936'), 20, 10)
  }
  f.eye(2.398, -0.151, 1.233, 0.067, '#846c51', 0.76)
}

function bottlenose(f: Form) {
  f.body(
    dolphin,
    (x, h) => {
      const curve = 0.21 * Math.sin(x * 4.1 + 0.9)
      const back = color('#1d3f5b').lerp(color('#658bab'), Math.min(1, Math.max(0, 0.93 - h + 0.45 * curve)))
      return back.lerp(color('#d0dedb'), Math.min(1, Math.max(0, (curve - h - 0.392) * 5)))
    },
    44,
    5,
  )
  f.foil(
    [
      [0.174, -0.342, 0.201, 0],
      [0.067, -0.209, 0.308, 0],
      [-0.087, -0.191, 0.452, 0],
      [-0.287, -0.288, 0.534, 0],
    ],
    '#2d5275',
    true,
    0.105,
  )
  f.eye(0.715, 0.014, 0.19, 0.017, '#58483c', 0.82)
  for (const s of [-1, 1]) {
    f.foil(
      [
        [0.48, 0.231, -0.034, 0.169 * s],
        [0.411, 0.167, -0.122, 0.288 * s],
        [0.259, 0.111, -0.19, 0.399 * s],
        [0.081, 0.016, -0.233, 0.478 * s],
        [-0.081, -0.082, -0.24, 0.52 * s],
      ],
      '#355571',
      false,
      0.126,
    )
    f.foil(
      [
        [-0.927, -1.185, -0.046, 0],
        [-1.049, -1.263, -0.041, 0.16 * s],
        [-1.174, -1.282, 0.006, 0.329 * s],
        [-1.407, -1.407, 0.058, 0.475 * s],
      ],
      '#324c65',
      false,
      0.096,
    )
    f.pole(v(0.783, -0.042, 0.151 * s), v(0.915, -0.056, 0.09 * s), 0.006, 0.004, '#102335')
    f.pole(v(0.909, -0.056, 0.09 * s), v(1.148, -0.026, 0.03 * s), 0.004, 0.003, '#102335')
    f.pole(v(0.51, -0.034, 0.228 * s), v(0.706, 0.018, 0.19 * s), 0.011, 0.025, '#2e4961')
  }
}

// The five dolphins share vertex buffers and a shader program. Only the
// phase of each stroke varies between individuals.
export function cetacean(large: boolean) {
  const form = new Form()
  if (large) humpback(form)
  else bottlenose(form)
  const mesh = form.model(skin(large))
  mesh.frustumCulled = false
  return mesh
}
