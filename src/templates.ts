// Closed areas only. The outline, veins and gradient axes are authored here.
// Saved artwork contains the template name and indices into this palette.
export const palette = [
  ['분홍', '#f36183'],
  ['빨강', '#e64237'],
  ['주황', '#ff923f'],
  ['노랑', '#ffce31'],
  ['연두', '#8cbe48'],
  ['초록', '#229665'],
  ['하늘', '#54bce0'],
  ['파랑', '#4073d8'],
  ['보라', '#9062cf'],
  ['연보라', '#d199ee'],
  ['갈색', '#8a543b'],
  ['먹색', '#28383b'],
  ['흰색', '#ffffff'],
] as const

export type Paint = readonly [number] | readonly [number, number]
export type ColorArea = {
  path: string
  lines?: string
  axis: [number, number, number, number]
  center?: [number, number, number]
  rotate?: number
  example: Paint
}
export type Template = {
  id: string
  name: string
  areas: ColorArea[]
}
export type Flower = {
  version: 1
  template: string
  fills: (Paint | null)[]
}

const radians = Math.PI / 180
function circle(x: number, y: number, r: number) {
  return `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`
}
// A ring of stamens is decorative. It never creates pin-sized paint targets.
function middle(r: number, example: Paint, count = 10, y = 256): ColorArea {
  let lines = ''
  for (let i = 0; i < count; i++) {
    const t = (Math.PI * 2 * i) / count
    const radius = r * 0.7
    lines += circle(
      Math.round(radius * Math.cos(t)),
      Math.round(radius * Math.sin(t)),
      Math.max(2, r * 0.063),
    )
  }
  if (r > 64) {
    for (let i = 0; i < 33; i++) {
      const t = i * 2.4,
        rad = Math.sqrt(i / 33) * r * 0.52
      lines += circle(Math.round(rad * Math.cos(t)), Math.round(rad * Math.sin(t)), 2.5)
    }
  } else lines += circle(0, 0, r * 0.28)
  return { path: circle(0, 0, r), lines, center: [256, y, 1], axis: [0, 0, 0, -r], example }
}
function whorl(count: number, offset: number, model: ColorArea): ColorArea[] {
  return Array.from({ length: count }, (_, i) => ({
    ...model,
    center: [256, 256, 1],
    rotate: offset + (360 * i) / count,
  }))
}

const cosmos = whorl(8, -5, {
  path: 'M-12 -22 C-32 -58 -79 -120 -81 -186 Q-83 -220 -62 -218 Q-48 -242 -27 -219 Q-5 -242 12 -222 Q28 -232 40 -215 Q66 -220 73 -201 C88 -165 43 -68 17 -20 Z',
  lines: 'M-9 -41 Q-42 -108 -49 -165 M-3 -46 Q-8 -89 -17 -109 M12 -46 Q41 -103 42 -153',
  axis: [0, -40, 0, -227],
  example: [0, 12],
})
const sakura = whorl(5, 0, {
  path: 'M-5 -24 C-71 -42 -140 -133 -108 -198 Q-85 -242 -32 -223 L0 -189 L31 -225 C122 -243 150 -143 79 -71 Q43 -36 5 -24Z',
  lines: 'M-16 -30 Q-40 -73 -64 -107 M0 -26 Q2 -86 -5 -122 M15 -31 Q40 -76 61 -92',
  axis: [0, -22, 0, -224],
  example: [0, 12],
})
const sunflower = whorl(14, -3, {
  path: 'M-13 -65 C-40 -96 -52 -141 -30 -185 Q-16 -213 2 -238 C14 -209 51 -185 43 -135 Q37 -97 10 -63 Z',
  lines: 'M-3 -88 Q-13 -137 0 -188 M12 -99 Q27 -130 22 -156',
  axis: [0, -77, 0, -227],
  example: [2, 3],
})
const narcissus = whorl(6, 0, {
  path: 'M0 -20 Q-102 -85 -83 -148 C-68 -193 -28 -213 0 -235 C44 -192 85 -193 86 -132 Q82 -70 0 -20Z',
  lines: 'M-4 -68 Q-29 -120 -13 -160 M15 -72 Q60 -109 55 -143',
  axis: [0, -69, 0, -224],
  example: [3, 12],
})

const tulip: ColorArea[] = [
  {
    path: 'M130 200 Q157 93 252 25 Q339 91 384 235 L234 376Z',
    lines: 'M182 201 Q214 132 249 81',
    axis: [250, 311, 252, 37],
    example: [1, 0],
  },
  {
    path: 'M59 253 Q53 136 101 62 Q167 73 230 170 Q280 245 268 403Z',
    lines: 'M148 212 Q136 138 111 110',
    axis: [234, 345, 105, 63],
    example: [0, 12],
  },
  {
    path: 'M453 260 Q469 140 409 67 Q304 91 262 209 Q236 267 252 408Z',
    lines: 'M372 186 Q380 129 402 104',
    axis: [298, 352, 414, 69],
    example: [0, 12],
  },
  {
    path: 'M103 261 Q177 135 264 117 Q359 172 407 306 L285 441 L174 395Z',
    lines: 'M228 202 Q220 254 227 294 M287 182 Q308 229 299 268',
    axis: [258, 408, 264, 117],
    example: [1, 0],
  },
  {
    path: 'M264 475 C96 475 45 359 48 226 Q49 157 32 126 C135 154 331 264 310 448Z',
    lines: 'M251 438 Q113 389 84 243 M245 401 Q209 307 152 270',
    axis: [260, 457, 60, 151],
    example: [0, 12],
  },
  {
    path: 'M233 476 C189 275 358 225 477 124 Q453 184 464 255 C479 404 356 483 233 476Z',
    lines: 'M260 438 C263 319 378 307 419 242 M276 448 Q366 411 390 350',
    axis: [248, 458, 450, 161],
    example: [1, 0],
  },
]

const rose: ColorArea[] = [
  {
    path: 'M74 244 C11 99 144 12 244 44 C311 -2 451 60 430 194 L342 264Z',
    lines: 'M104 141 Q120 85 180 76 M260 65 Q359 43 391 133',
    axis: [245, 233, 224, 33],
    example: [1, 0],
  },
  {
    path: 'M199 133 C119 91 52 151 44 207 C-4 242 47 368 168 406 L249 317Z',
    lines: 'M69 221 Q59 263 123 317',
    axis: [225, 295, 46, 193],
    example: [1, 0],
  },
  {
    path: 'M294 132 C381 74 497 133 470 233 C512 325 431 394 365 406 L234 287Z',
    lines: 'M426 161 C458 180 446 248 419 276',
    axis: [267, 268, 464, 191],
    example: [1, 0],
  },
  {
    path: 'M75 309 C66 416 151 494 244 469 C316 518 438 431 435 332 C378 279 169 269 75 309Z',
    lines: 'M123 367 Q151 441 236 445 M285 454 Q343 453 375 399',
    axis: [264, 316, 271, 466],
    example: [1, 0],
  },
  {
    path: 'M123 223 C138 80 287 52 351 134 C399 190 397 271 349 321 L151 318Z',
    lines: 'M185 141 Q255 78 318 143',
    axis: [211, 282, 252, 91],
    example: [1, 0],
  },
  {
    path: 'M161 239 C164 147 244 116 309 159 C341 179 341 211 329 240 L268 314Z',
    axis: [219, 245, 270, 151],
    example: [1, 0],
  },
  {
    path: 'M197 229 C216 166 300 172 305 219 Q286 266 235 260Z',
    lines: 'M240 214 Q265 196 278 220',
    axis: [271, 251, 242, 187],
    example: [1],
  },
  {
    path: 'M115 162 C171 251 297 194 332 302 Q321 372 221 355 C93 350 78 238 115 162Z',
    lines: 'M122 229 Q131 289 206 316',
    axis: [302, 285, 117, 183],
    example: [1, 0],
  },
  {
    path: 'M369 133 C453 271 332 362 259 353 C202 240 365 279 369 133Z',
    lines: 'M281 310 Q358 280 369 234',
    axis: [256, 315, 388, 162],
    example: [1, 0],
  },
  {
    path: 'M103 281 C160 361 337 272 408 297 Q371 411 253 422 C168 424 105 344 103 281Z',
    lines: 'M174 352 Q224 403 300 379',
    axis: [246, 333, 272, 417],
    example: [1, 0],
  },
]

const lotus: ColorArea[] = [
  ...[-43, 43, -21, 21, 0].map(
    (rotate, i): ColorArea => ({
      path: 'M0 0 Q-108 -78 -67 -215 Q-49 -282 0 -334 C31 -266 86 -225 80 -139 Q74 -56 0 0Z',
      lines: 'M-15 -52 Q-53 -131 -34 -207 M8 -63 Q39 -138 36 -177',
      axis: [0, -57, 0, -323],
      rotate,
      center: [256, 378, i < 2 ? 0.92 : 1],
      example: [12, 0],
    }),
  ),
  {
    path: 'M258 399 C127 421 50 336 18 231 C160 247 232 293 258 399Z',
    lines: 'M88 302 Q141 357 193 367',
    axis: [245, 393, 42, 240],
    example: [12, 0],
  },
  {
    path: 'M254 399 Q295 252 494 231 C437 369 349 412 254 399Z',
    lines: 'M331 365 Q408 332 432 294',
    axis: [264, 390, 474, 239],
    example: [12, 0],
  },
  {
    path: 'M256 418 C133 371 174 264 256 182 C332 274 389 370 256 418Z',
    lines: 'M243 375 Q220 330 245 273 M267 384 Q297 351 286 307',
    axis: [256, 411, 256, 197],
    example: [12, 0],
  },
  { path: 'M262 405 Q174 327 34 369 C136 471 202 451 262 405Z', axis: [252, 405, 49, 371], example: [0, 12] },
  {
    path: 'M250 405 Q341 327 478 369 C376 471 310 451 250 405Z',
    axis: [257, 409, 464, 370],
    example: [0, 12],
  },
]
const hydrangea = Array.from({ length: 7 }, (_, i): ColorArea => {
  const a = (60 * i - 28) * radians
  return {
    path: 'M0 -23 C-39 -124 -147 -30 -36 3 C-142 50 -19 132 4 35 C44 134 142 26 29 -2 C133 -38 40 -139 0 -23Z',
    lines: 'M-8 -7 L-39 -30 M8 -7 L43 -28 M-8 9 L-32 38 M9 9 L36 35 ' + circle(0, 2, 10),
    center: i === 6 ? [256, 256, 1.23] : [256 + 135 * Math.cos(a), 256 + 135 * Math.sin(a), 1.13],
    rotate: i * 15 - 18,
    axis: [0, 0, 0, -78],
    example: i % 2 ? [6, 7] : [9, 8],
  }
})

const pansy: ColorArea[] = [
  ...[-31, 31].map(
    (rotate): ColorArea => ({
      path: 'M0 0 C-105 -25 -141 -166 -89 -216 C-42 -250 29 -242 68 -216 Q146 -154 0 0Z',
      lines: 'M0 -52 Q-38 -102 -52 -163 M-7 -67 L22 -152',
      center: [256, 276, 1],
      rotate,
      axis: [0, -44, 0, -228],
      example: [8, 9],
    }),
  ),
  ...[-87, 87].map(
    (rotate): ColorArea => ({
      path: 'M0 -9 C-9 -69 -91 -85 -91 -152 C-87 -239 25 -259 82 -190 C137 -115 62 -59 0 -9Z',
      lines: 'M-3 -44 L-21 -112 M26 -56 Q48 -98 43 -145',
      center: [256, 255, 1],
      rotate,
      axis: [0, -29, 0, -210],
      example: [12, 9],
    }),
  ),
  {
    path: 'M252 250 C155 251 58 375 129 418 C160 458 190 439 213 461 Q252 500 311 461 C353 471 451 378 377 312 Q325 261 252 250Z',
    lines: 'M194 329 Q169 366 185 388 M290 305 Q345 337 341 376',
    axis: [258, 263, 256, 466],
    example: [3, 0],
  },
  ...[-91, 91, 179].map(
    (rotate): ColorArea => ({
      path: 'M-5 -4 C-51 -61 -50 -114 -9 -108 Q31 -132 46 -90 Q46 -45 4 0Z',
      center: [256, 256, 1],
      rotate,
      axis: [0, -7, 0, -110],
      example: [3, 8],
    }),
  ),
  middle(29, [3], 7),
]

const morning = whorl(5, 18, {
  path: 'M-7 -15 Q-84 -62 -136 -170 Q-65 -241 0 -229 Q81 -239 136 -170 Q76 -65 7 -15 L0 0Z',
  lines: 'M23 -52 Q57 -114 90 -141 M-33 -83 Q-17 -124 -20 -178',
  axis: [0, -37, 0, -225],
  example: [12, 7],
})
const star = whorl(5, 54, {
  path: 'M-29 -16 Q-24 -57 0 -194 Q22 -49 28 -17 L0 0Z',
  axis: [0, -12, 0, -170],
  example: [0, 12],
})

export const templates: Template[] = [
  { id: 'cosmos', name: '코스모스', areas: [...cosmos, middle(54, [2, 3], 14)] },
  { id: 'tulip', name: '튤립', areas: tulip },
  { id: 'cherry', name: '벚꽃', areas: [...sakura, middle(33, [3], 9)] },
  { id: 'sunflower', name: '해바라기', areas: [...sunflower, middle(88, [10, 2], 21)] },
  { id: 'rose', name: '장미', areas: rose },
  { id: 'lotus', name: '연꽃', areas: lotus },
  { id: 'hydrangea', name: '수국', areas: hydrangea },
  { id: 'pansy', name: '팬지', areas: pansy },
  {
    id: 'narcissus',
    name: '수선화',
    areas: [
      ...narcissus,
      {
        path: 'M-37 -79 Q-3 -112 32 -82 Q83 -94 89 -27 Q118 18 71 51 Q66 100 17 90 Q-18 114 -58 72 Q-111 69 -90 18 Q-124 -28 -75 -46 Q-73 -92 -37 -79Z',
        lines: 'M-65 -31 L-35 -15 M25 -70 L14 -39 M69 15 L38 7 M-15 39 L-27 67',
        center: [256, 256, 1],
        axis: [0, 0, 0, -94],
        example: [2, 3],
      },
      middle(38, [2], 8),
    ],
  },
  { id: 'morning', name: '나팔꽃', areas: [...morning, ...star, middle(31, [3], 8)] },
]

export function blank(template = templates[0]): Flower {
  return { version: 1, template: template.id, fills: template.areas.map(() => null) }
}
export function validFlower(candidate: unknown): candidate is Flower {
  if (!candidate || typeof candidate !== 'object') return false
  const { version, template, fills } = candidate as Flower
  const source = templates.find((t) => t.id === template)
  if (version !== 1 || !source || !Array.isArray(fills) || fills.length !== source.areas.length) return false
  let colored = false
  for (const f of fills) {
    if (f === null) continue
    if (!Array.isArray(f) || f.length < 1 || f.length > 2) return false
    for (const color of f) {
      if (!Number.isInteger(color) || color < 0 || color >= palette.length) return false
    }
    colored = true
  }
  return colored
}
