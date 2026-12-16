// With the Vite dev server running, capture the game's own geometry, water
// and animation at reproducible timestamps. --video also requires FFmpeg.
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import { films } from '../src/films.ts'
import { PerspectiveCamera, Vector3 } from 'three'
import { panels, rockX, rockY } from '../src/scene/bangudae.ts'
import { stoneView } from '../src/scene/rain.ts'

const directory = process.env.EVIDENCE || 'docs/evidence'
const movie = process.argv.includes('--video')
const stone = process.argv.includes('--stone')
const hall = process.argv.includes('--hall')
const shots = hall
  ? [{ name: 'hall', view: 'bridge', still: 6.4, start: 0, length: 16 }]
  : stone
    ? [{ name: 'stone', film: 'stone', still: 7.65, start: 0, length: films.stone.duration }]
    : [
        // x, z, subject x, subject z, subject height and lens magnification
        { name: 'egret', view: [269, 100.8, 267.6, 102.94, 0.64, 1.4], still: 11.48, start: 11.5, length: 4 },
        {
          name: 'mallards',
          view: [265.2, 100.7, 265.5, 105, 0.35, 1.6],
          still: 17.32,
          start: 15.63,
          length: 3,
        },
        {
          name: 'salmon',
          view: [279.5, 101.37, 279, 104.47, 0.65, 1.4],
          still: 0.71,
          start: 4.99,
          length: 3,
        },
        { name: 'swallows', view: [288, 96.3, 286, 103, 5, 1.5], still: 0.8, start: 11.83, length: 3 },
        { name: 'pod', film: 'stars', still: 7.74, start: 0, length: films.stars.duration },
      ]
const fps = 24
const endCard = stone ? 7 : 0
const seconds = shots.reduce((n, s) => n + s.length, endCard)

// Project the flat diagram through the same lens, without using the depth
// or silhouette of the mesh. The overlay is only used by the gallery.
function overlay(time) {
  const camera = new PerspectiveCamera(42, 16 / 9, 0.1, 380)
  const focus = new Vector3()
  const { offset } = stoneView(camera, focus, time, false)
  camera.lookAt(focus)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const paths = panels
    .map((face) => {
      const xy = face.map(([x, y]) => {
        const p = new Vector3(rockX(x), rockY(y) + offset, 0).project(camera)
        return [(p.x * 640 + 640).toFixed(1), (360 - p.y * 360).toFixed(1)].join(',')
      })
      return 'M' + xy.join(' ') + 'Z'
    })
    .join('\n')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">
<title>제공된 형상도에서 따낸 암면의 윤곽과 이음선</title>
<defs><path id="faces" d="${paths}" stroke-linejoin="round"/></defs>
<mask id="around"><rect width="1280" height="720" fill="white"/><use href="#faces" fill="black"/></mask>
<rect width="1280" height="720" fill="#051b29" opacity=".47" mask="url(#around)"/>
<use href="#faces" fill="none" stroke="#052c2d" stroke-width="4" opacity=".85"/>
<use href="#faces" fill="none" stroke="#ffebae" stroke-width="2"/>
</svg>\n`
}

await mkdir(directory, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
})
let encoder
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'ko-KR' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  await page.evaluate(async () => {
    const { Garden } = await import('/src/scene/index.ts')
    const { canWalk } = await import('/src/walk.ts')
    const { bearing, distance, floorHeight, eyeHeight, viewOfHall } = await import('/src/world.ts')
    const { films, subtitle } = await import('/src/films.ts')
    await Promise.all([document.fonts.load('600 26px GardenSans'), document.fonts.load('46px Yeon')])
    const view = document.createElement('canvas')
    view.style = 'display:block;position:fixed;inset:0;z-index:1000;width:100vw;height:100vh'
    document.body.append(view)
    const garden = new Garden(view)
    garden.setLook('film')
    const copy = document.createElement('canvas')
    copy.width = 1280
    copy.height = 720
    const c = copy.getContext('2d')
    const lesson = document.querySelector('#lesson')
    const text = (query) => lesson.querySelector(query).textContent.trim().replace(/\s+/g, ' ')
    // One continuous camera move on the real deck. Hold the rail position
    // through the optical zoom and render the water anew for each frame.
    function bridge(time, look) {
      const ease = (a, b) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, (time - a) / (b - a))))
      const at = { x: 345.7 + 6.3 * ease(0.28, 4.62), z: 81 - 1.4 * ease(2.4, 5.4) }
      const aim = viewOfHall(at)
      if (!canWalk(at) || !aim) throw Error('Camera off the bridge')
      const turn = ease(1.14, 5.81)
      const yaw = 1.54 + (aim.yaw - 1.54) * turn
      const pitch = 0.162 + (aim.pitch - 0.162) * turn
      garden.setLook(look || 'film')
      garden.setZoom(1 + 2 * (ease(7.25, 10.82) - ease(13.18, 15.64)))
      garden.render({ ...at, yaw, pitch }, (time + 5.08) * 1000)
    }
    window.take = ({ camera, film, time, still, ending, look }) => {
      if (film) {
        garden.renderFilm(film, time)
      } else if (camera === 'bridge') {
        bridge(time, look)
      } else {
        const [x, z, tx, tz, y, zoom = 1] = camera
        const at = { x, z },
          focus = { x: tx, z: tz }
        if (!canWalk(at)) throw Error('Camera must be on a walkable surface')
        garden.setZoom(zoom)
        garden.render(
          {
            x,
            z,
            yaw: bearing(at, focus),
            pitch: Math.atan2(y - eyeHeight - floorHeight(at), distance(at, focus)),
          },
          time * 1000,
        )
      }
      if (still) return view.toDataURL('image/webp', 0.92).split(',')[1]
      // Record the same Korean titles and subtitle cues without the buttons.
      c.drawImage(view, 0, 0, copy.width, copy.height)
      c.save()
      c.fillStyle = '#fffdf4'
      c.shadowColor = '#061727'
      c.shadowBlur = 9
      c.shadowOffsetY = 2
      if (ending) {
        c.fillStyle = 'rgba(3,21,37,0.81)'
        c.fillRect(0, 0, 1280, 720)
        c.fillStyle = '#b3d9ef'
        c.font = '600 24px GardenSans'
        c.fillText(text('header small'), 140, 146)
        c.fillStyle = '#fffdf3'
        c.font = '54px Yeon'
        c.fillText(text('h2'), 140, 222)
        c.font = '500 27px GardenSans'
        for (const [i, p] of [...lesson.querySelectorAll('p')].entries()) {
          let y = 310 + i * 118,
            line = ''
          for (const word of p.textContent.trim().split(/\s+/)) {
            const next = line ? line + ' ' + word : word
            if (c.measureText(next).width > 978) {
              c.fillText(line, 140, y)
              y += 46
              line = word
            } else line = next
          }
          c.fillText(line, 140, y)
        }
        c.font = '500 23px GardenSans'
        c.fillStyle = '#b3d9ef'
        c.fillText(text(':scope > small'), 140, 570)
      } else if (film) {
        const credit = Math.min(1, Math.max(0, (4.28 - time) * 1.25))
        if (credit > 0) {
          c.globalAlpha = credit
          c.font = '600 20px GardenSans'
          c.fillText(films[film].place, 48, 70)
          c.font = '46px Yeon'
          c.fillText(films[film].title, 48, 124)
          c.globalAlpha = 1
        }
        const line = subtitle(film, time)
        if (line) {
          c.textAlign = 'center'
          c.font = '600 26px GardenSans'
          c.lineWidth = 4
          c.strokeStyle = 'rgba(1,14,29,0.45)'
          c.strokeText(line, 640, 648)
          c.fillText(line, 640, 648)
        }
      }
      c.restore()
      return copy.toDataURL('image/jpeg', 0.96).split(',')[1]
    }
  })
  if (stone)
    await page.evaluate(async () => {
      const { prepareStone } = await import('/src/scene/stone.ts')
      await prepareStone()
    })
  const capture = async ({ view: camera, film, look }, time, still = false, ending = false) => {
    const data = await page.evaluate((opts) => window.take(opts), { camera, film, time, still, ending, look })
    if (errors.length) throw Error(errors.join('\n'))
    return Buffer.from(data, 'base64')
  }
  if (hall) {
    for (const [id, look, time] of [
      ['arches', 'film', 1],
      ['plain', 'plain', 6.4],
      ['ink', 'ink', 6.4],
      ['film', 'film', 6.4],
      ['detail', 'film', 11.8],
    ]) {
      const path = join(directory, 'hall-' + id + '.jpg')
      await writeFile(path, await capture({ ...shots[0], look }, time))
      console.log(path)
    }
  } else
    for (const shot of shots) {
      const path = join(directory, shot.name + '.webp')
      await writeFile(path, await capture(shot, shot.still, true))
      console.log(path)
    }
  if (stone) {
    const time = shots[0].still
    await writeFile(join(directory, 'stone-front.jpg'), await capture(shots[0], time))
    await writeFile(join(directory, 'stone-outline.svg'), overlay(time))
  }
  if (movie) {
    const path = join(directory, hall ? 'hall.mp4' : stone ? 'stone.mp4' : 'wildlife.mp4')
    encoder = spawn(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-c:v',
        'mjpeg',
        '-i',
        '-',
        '-an',
        '-vf',
        'fade=t=in:d=0.28,fade=t=out:st=' + (seconds - 0.48) + ':d=0.48',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '23',
        '-maxrate',
        '4600k',
        '-bufsize',
        '6400k',
        '-threads',
        '2',
        '-movflags',
        '+faststart',
        path,
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
    const done = once(encoder, 'exit')
    for (const shot of shots) {
      console.log('Recording', shot.name)
      for (let frame = 0; frame < shot.length * fps; frame++) {
        if (frame % (fps * 2) === 0) console.log(shot.name, frame / fps, 's')
        const data = await capture(shot, shot.start + frame / fps)
        if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
      }
    }
    if (endCard) {
      const data = await capture(shots[0], films.stone.duration - 0.1, false, true)
      for (let i = 0; i < endCard * fps; i++) {
        if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
      }
    }
    encoder.stdin.end()
    const [code] = await done
    if (code !== 0) throw Error('Encoder exited with code ' + code)
    console.log(path, seconds + 's')
  }
} finally {
  if (encoder?.exitCode === null) encoder.kill()
  await browser.close()
}
