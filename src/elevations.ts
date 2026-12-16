import { dot, type Pen } from './canvas.ts'
import type { Sign } from './places.ts'

// Vector elevations on the physical enamel signs and their reading panels.
// The paths are drawn in a common 600 × 280 illustration viewport.
export function drawPlace(c: Pen, id: Sign['id']) {
  const ink = '#154e49',
    sky = '#e8efde',
    cream = '#fffbdf',
    blue = '#65a69d',
    tan = '#cd9362'
  c.save()
  c.lineJoin = c.lineCap = 'round'
  function path(shape: string, fill?: string, stroke = ink, w = 3) {
    const p = new Path2D(shape)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke) {
      c.lineWidth = w
      c.strokeStyle = stroke
      c.stroke(p)
    }
  }
  c.fillStyle = sky
  c.fillRect(0, 0, 600, 280)
  dot(c, id === 'tower' ? 188 : 433, 86, 47, '#f4ba7a')
  path('M0 139 Q79 63 162 127 T312 136 T450 132 Q535 111 600 86 V237 H0Z', '#c8dcc5', '')
  path('M0 147 Q100 99 185 145 T324 157 T483 142 T600 128 V240 H0Z', '#accdb8', '')
  path('M0 193 Q125 178 261 196 T600 184 V280 H0Z', '#a4d4ca', '')
  for (let i = 0; i < 19; i++) {
    const x = (i * 137) % 597,
      y = 211 + ((i * 37) % 66)
    path('M' + x + ' ' + y + 'h' + (21 + (i % 6) * 8), undefined, '#dfecda', 3)
  }
  path('M88 57q14 -2 20 9q4 -12 16 -15M138 37q9 -1 14 6q1 -7 10 -10', undefined, ink, 2.5)
  if (id === 'hall') {
    // Seven bays against the river bend. Count the spaces, not the posts.
    path(
      'M0 212Q35 162 86 170L123 148H487L531 163Q572 169 600 199V227L551 234 508 225 397 246 335 240 217 251 117 236 0 230Z',
      '#ae8961',
    )
    path(
      'M0 211Q51 182 102 184L159 152H468L519 183Q562 180 600 211V227L548 229L475 217L391 236L323 218L236 239L184 222L127 229L0 224Z',
      '#729664',
    )
    path('M102 180H494L507 189H87Z', cream)
    path('M125 148H475V181H125Z', '#712e25')
    for (let i = 0; i < 8; i++) {
      const x = 132 + i * 48
      path(`M${x - 5} 146h10l2 33h-14Z`, cream, ink, 1.8)
      path(`M${x - 4} 98h8v50h-8Z`, '#ae422c', ink, 1.8)
      path(`M${x - 12} 101h24l-7 10h-10Z`, blue, ink, 1.9)
    }
    path('M110 142H490V153H110Z', '#cf5637')
    for (let x = 115; x <= 485; x += 10) path('M' + x + ' 130v13', undefined, '#7e3523', 2.5)
    path('M110 130H490', undefined, '#9a402a', 4)
    path('M87 82Q297 112 512 82L485 103Q300 116 112 103Z', '#3c7662')
    path('M69 76Q118 77 142 31Q302 42 458 31Q481 75 531 76Q294 118 69 76Z', '#35525a')
    for (let i = -16; i <= 16; i++) {
      const t = i / 16
      path(
        `M${300 + 151 * t} ${37 - 5 * t * t}Q${300 + 163 * t} 65 ${300 + 209 * t} ${94 - 13 * t * t}`,
        undefined,
        '#95a69f',
        2,
      )
    }
    path('M137 28Q301 39 463 28M79 79Q296 117 521 79', undefined, '#f8df9d', 4)
    path('M270 99h60v18h-60Z', '#163e36', '#edc991', 1.8)
    c.fillStyle = '#ffecac'
    c.font = '700 13px GardenSans'
    c.fillText('樓 和 太', 277, 113)
    for (let i = 0; i < 39; i++) {
      const x = (i * 173) % 618
      const y = 183 + ((i * 73) % 36) - (Math.abs(x - 300) > 204 ? 22 : 0)
      dot(c, x, y, 9 + (i % 7) * 2, ['#476e53', '#5f8a58', '#89ab65', '#b1b96d'][i % 4])
    }
    path('M38 247h132M210 263h94M426 252h98M531 237h56', undefined, cream, 3)
  } else if (id === 'arch') {
    path('M62 186Q293 143 545 186L549 197Q295 159 53 198Z', cream)
    path('M200 218V194Q200 180 186 178L164 174H267L242 178Q224 182 224 195V218Z', cream)
    for (let i = 0; i < 21; i++) {
      const t = i / 20,
        x = 214 + 300 * t
      path(
        'M' + x + ' ' + (161 - 394 * t * (1 - t)) + 'L' + x + ' ' + (163 + t * t * 16),
        undefined,
        ink,
        1.7,
      )
    }
    path('M205 171Q342 -48 518 181L508 181Q343 -24 218 170Z', cream)
    path('M54 79Q140 65 217 170H205Q133 78 54 90Z', cream)
    path('M53 192C0 78 138 27 103 180L95 181C124 46 16 95 62 190Z', blue)
    path('M38 211H164M302 202H397M448 220H566', undefined, ink, 2)
  } else if (id === 'milky') {
    path('M0 30L600 30L363 122H237Z', '#d2d8c6')
    path('M46 280L246 160H354L554 280Z', '#c89a7b')
    path('M212 280L281 160H319L388 280Z', '#539a93')
    for (const s of [-1, 1]) {
      c.save()
      if (s === 1) {
        c.translate(600, 0)
        c.scale(-1, 1)
      }
      for (const x of [81, 151, 193, 221, 242]) {
        const top = 37 + 0.472 * (x - 81),
          y = 259 - (x - 81) * 0.6,
          w = (270 - x) * 0.114
        path('M' + x + ' ' + top + 'v' + (y - top) + 'h' + w + 'V' + top + 'Z', cream)
      }
      path(
        'M82 122Q119 177 155 132Q172 160 198 137Q212 155 225 143Q234 154 243 145M82 167L244 151M82 218L244 159',
      )
      path('M57 46L254 124M185 39L275 123', undefined, ink, 4)
      c.restore()
    }
    path(
      'M105 77H495M175 98H425M215 112H385M93 252H507M144 222H456M184 198H416M213 181H387M300 160V280',
      undefined,
      ink,
      2.4,
    )
  } else if (id === 'pavilion') {
    path('M0 235 Q165 210 320 223T600 218V280H0Z', '#bdd4ae', '')
    path('M142 200V128H458V200M142 191H458M142 169H458', undefined, ink, 7)
    for (let i = 0; i < 4; i++) {
      const x = 145 + i * 104
      path('M' + x + ' 136v69h10v-69Z', tan)
      path('M' + (x - 14) + ' 137h38v11h-38Z', tan)
    }
    path('M112 203H488V218H112ZM241 218L222 241H378L359 218Z', tan)
    path('M237 226H363M230 234H370')
    path('M103 110Q300 133 497 110L459 144H141Z', tan)
    path('M175 53Q300 65 425 53Q445 105 524 91Q479 133 300 128Q121 133 76 91Q155 105 175 53Z', '#45756d')
    path('M171 50Q300 61 429 50M104 106Q300 147 496 106', undefined, ink, 8)
    for (let i = -9; i <= 9; i++) {
      path(
        'M' +
          (300 + i * 12.5) +
          ' 63Q' +
          (300 + i * 15) +
          ' 102 ' +
          (300 + i * 19) +
          ' ' +
          (120 - i * i * 0.21),
        undefined,
        '#90aba0',
        2.3,
      )
    }
    path('M257 131H343V156H257Z', ink)
    c.fillStyle = cream
    c.font = 'bold 17px GardenSans'
    c.textAlign = 'center'
    c.fillText('晩 悔 亭', 300, 150)
  } else {
    path('M278 179L272 226H337L330 179Z', cream)
    path('M348 175H604V186H348ZM508 186H526V218H508Z', cream)
    path('M345 39L403 15Q426 99 401 187H345Z', cream)
    for (const y of [53, 88, 123]) dot(c, 399, y, 4, ink)
    path('M226 178Q300 191 374 178L370 155Q300 168 229 155Z', cream)
    path('M239 156V136H352V156Q308 165 239 156Z', blue)
    path('M233 140L225 59Q305 48 375 60L365 140Q300 149 233 140Z', cream)
    path('M231 116Q300 122 368 116V126Q300 131 232 126ZM225 59Q301 53 375 60L371 101Q300 95 229 101Z', blue)
    for (let i = 0; i < 9; i++) path('M' + (237 + i * 16) + ' 60l' + (4 - i) + ' 39', undefined, cream, 2)
    path('M234 63V36M265 60V33M329 60V33M361 60V36M225 80H372')
    path('M216 42Q300 15 380 42L378 49Q294 26 218 49Z', ink)
    path('M333 99L376 94L368 162H344Z', tan)
  }
  c.restore()
}
