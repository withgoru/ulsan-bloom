import { newRecord, restoreMemorial, unlocked } from './memorial/plan.ts'
import type { MemorialWalk } from './memorial/index.ts'
import { setupInstall } from './install.ts'
import { restoreNotes, ribbonReady } from './field.ts'
import { fieldbook, openBook } from './fieldbook.ts'
import { Fieldwork } from './fieldwork.ts'
import { Guidance } from './guidance.ts'
import { beginJourney, stage, practice, collect, nextStop, type Lesson } from './journey.ts'
import { taskHud, drawJournal, journal, reward } from './journal.ts'
import { looks, initialLook, type Look } from './looks.ts'
import { album, lesson, openAlbum, showLesson, silverCounter, silverTask } from './album.ts'
import { collectSilver, remainingSilver, restoreSilver, type Destination } from './silver.ts'
import { Cinema } from './cinema.ts'
import type { Film } from './films.ts'
import { RiverSecret } from './riverSecret.ts'
import { Arrival } from './arrival.ts'
import { drawPlace } from './elevations.ts'
import { places } from './places.ts'
import { Controls } from './controls.ts'
import { artwork } from './drawing.ts'
import { validFlower } from './templates.ts'
import { icon, mountIcons } from './icons.ts'
import { GardenMap } from './map.ts'
import { postcard } from './postcard.ts'
import type { Garden } from './scene/index.ts'
import { Sound } from './sound.ts'
import { gardenRecord, validLocation, validPose, type Bloom } from './storage.ts'
import { $, button, confirmDialog, editor, petals, toast } from './ui.ts'
import { canWalk, passable, nearbyPlace } from './walk.ts'
import { bearing, distance, district, start, viewOfHall, type Pose } from './world.ts'

mountIcons()
petals()
const app = $('app'),
  view = $<HTMLCanvasElement>('view')
const help = $<HTMLDialogElement>('help')
const placeCard = $<HTMLDialogElement>('place-card')
const arrival = new Arrival($<HTMLCanvasElement>('arrival'))
let lookoutPose: Pose | undefined
let visit: Cinema | undefined
let memorial: MemorialWalk | undefined
const secret = new RiverSecret(() => playFilm('stars'))
const cameraPose = () => memorial?.pose ?? lookoutPose ?? bloom!.pose
const mini = $<HTMLCanvasElement>('mini'),
  chart = $<HTMLCanvasElement>('chart')
const actions = document.querySelector<HTMLElement>('.camera-actions')!
const drawing = editor()
const sound = new Sound()
const field = new Fieldwork(sound, save)
const guidance = new Guidance()
let look = initialLook()
const choices = Object.keys(looks) as Look[]
let screen: 'home' | 'editor' | 'garden' = 'home'
let bloom: Bloom | undefined
let keepJourney = false
let image: HTMLCanvasElement
let scene: Garden | undefined
let maps: GardenMap
let busy = false,
  lost = false,
  storageWarning = false
let photos: string[] = []
let lastFrame = 0,
  lastWater = 0,
  frameId = 0
let rendered: Pose | undefined
let slowFrames = 0,
  settling = false
let saveTimer = 0,
  changes = false
const unblocked = () =>
  !busy &&
  !memorial?.blocked &&
  !secret.panel.open &&
  !placeCard.open &&
  !journal.open &&
  !fieldbook.open &&
  !lesson.open &&
  !album.open &&
  !help.open &&
  !install.open &&
  !$<HTMLDialogElement>('confirm').open &&
  !document.hidden
const walking = () =>
  unblocked() && screen === 'garden' && !lost && Boolean($('map').hidden && $('preview').hidden)
const controls = new Controls(
  () => !visit && !memorial?.busy && walking(),
  cameraPose,
  selectObject,
  () => learn('look'),
  zoomed,
)
let walked = 0
function zoomed() {
  const z = controls.lens.value
  scene?.setZoom(z)
  memorial?.invalidate()
  $('zoom-level').hidden = z === 1
  $('magnification').textContent = z.toFixed(1) + '×'
  rendered = undefined
}
button('zoom-level').onclick = () => {
  if (controls.lens.set(1)) zoomed()
}
const touch = () => navigator.maxTouchPoints > 0 || matchMedia('(any-pointer:coarse)').matches
// Consume only direct manipulation gestures. Otherwise a fast swipe
// may be treated as a fling, suppressing the very next palette or action tap.
for (const surface of [$('art'), view, $('pad'), chart]) {
  surface.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false })
}
const install = setupInstall(touch(), stop)
if (touch()) app.classList.add('touch')
app.addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType === 'touch') app.classList.add('touch')
  },
  { capture: true },
)

function stop() {
  visit?.hold()
  memorial?.hold()
  if (!secret.panel.open) secret.reset()
  closeLooks()
  closeMixer()
  controls.stop()
  field.pause()
  drawing.stop()
  lastFrame = 0
  cancelAnimationFrame(frameId)
  frameId = 0
}
function switchScreen(next: typeof screen) {
  stop()
  $('toast').hidden = true
  $(screen).hidden = true
  screen = next
  app.dataset.screen = screen
  $(screen).hidden = false
  if (screen === 'garden') {
    scene!.resize()
    rendered = undefined
    run()
  }
}
function loading(show: boolean) {
  busy = show
  $('loading').hidden = !show
  if (show) stop()
  else run()
}

function warnStorage() {
  if (storageWarning) return
  storageWarning = true
  toast('브라우저에 저장할 수 없어요. 이 창을 닫기 전에 사진을 저장해 주세요.', 6000)
}
async function save() {
  clearTimeout(saveTimer)
  if (!bloom || !validLocation(bloom)) return
  changes = false
  try {
    await gardenRecord(bloom)
  } catch {
    warnStorage()
  }
}
function scheduleSave() {
  changes = true
  clearTimeout(saveTimer)
  saveTimer = window.setTimeout(save, 400)
}
function resetHome() {
  const resuming = bloom && validLocation(bloom)
  button('begin').replaceChildren(
    icon(resuming ? 'walk' : 'paint'),
    resuming ? '산책 이어가기' : validFlower(bloom?.flower) ? '내 꽃 복구하기' : '꽃 색칠하기',
    icon('arrow'),
  )
  button('begin').disabled = false
  button('redraw').hidden = !bloom
  button('begin').className = bloom ? 'secondary' : 'primary'
  button('replay').hidden = !resuming || !validFlower(bloom?.flower)
  switchScreen('home')
}
async function init() {
  try {
    bloom = await gardenRecord()
    if (bloom) {
      restoreSilver(bloom)
      restoreNotes(bloom)
      restoreMemorial(bloom)
    }
    if (bloom && !validPose(bloom.pose)) bloom.pose = { ...start }
  } catch {
    resetHome()
    warnStorage()
    return
  }
  resetHome()
  if (bloom && !validLocation(bloom)) toast('지도가 바뀌었어요. 꽃을 확인하고 새 위치에 심어주세요.', 5500)
}
function drawNew(resume = false) {
  keepJourney = !!(resume && bloom && validLocation(bloom))
  drawing.reset(resume ? bloom?.flower : undefined)
  $('editor-title').textContent = keepJourney ? '새 꽃 색칠하기' : '꽃송이 색칠하기'
  $('plant-title').textContent = keepJourney ? '산책 이어가기' : '퀘스트 시작'
  $('studio-tip').textContent = keepJourney
    ? '새 꽃으로 위치와 수집 기록을 이어가요.'
    : '도안과 색을 고르고 꽃잎을 눌러 보세요.'
  switchScreen('editor')
  if (keepJourney) toast('꽃을 만드는 방법이 바뀌었어요. 새 도안을 한 번만 색칠해 주세요.', 5500)
  else if (resume && validFlower(bloom?.flower)) toast('내 꽃을 복구했어요. 퀘스트를 시작해 꽃을 피워보세요.')
}
button('begin').onclick = async () => {
  if (!bloom) return drawNew()
  if (!validFlower(bloom.flower) || !validLocation(bloom)) return drawNew(true)
  await enter()
}
button('redraw').onclick = () => drawNew()
button('replay').onclick = async () => {
  if (
    !bloom ||
    !validFlower(bloom.flower) ||
    busy ||
    !(await confirmDialog(
      '같은 꽃으로 다시 출발할까요?',
      '꽃은 그대로 두고 코인과 관찰 기록을 지워요. 다시 모으면 꽃이 다른 곳에 필 수 있어요.',
      '퀘스트 시작',
    ))
  )
    return
  await enter(beginJourney(bloom.art, bloom.flower))
}
button('back').onclick = async () => {
  drawing.stop()
  if (
    drawing.dirty &&
    !(await confirmDialog('처음으로 돌아갈까요?', '지금 색칠한 내용은 저장되지 않아요.', '돌아가기'))
  )
    return
  resetHome()
}
button('plant').onclick = async () => {
  if (busy) return
  try {
    busy = true
    button('plant').disabled = true
    const art = await drawing.finish()
    if (!art) return toast('한 면 이상 색칠해 주세요.')
    if (screen !== 'editor') return
    if (keepJourney && bloom) {
      if (
        !(await confirmDialog(
          '새 꽃으로 산책을 이어갈까요?',
          '이전 손그림을 지금 색칠한 꽃으로 바꿔요. 위치와 수집·발견 기록은 유지돼요.',
          '교체하고 이어가기',
        ))
      )
        return
      await enter({ ...bloom, art: art.art, flower: art.flower }, art)
      return
    }
    if (
      bloom &&
      !(await confirmDialog(
        '새 꽃으로 출발할까요?',
        '이전 꽃과 산책 기록이 새 퀘스트로 바뀌어요.',
        '다시 시작',
      ))
    )
      return
    await enter(beginJourney(art.art, art.flower), art)
  } catch {
    toast('꽃을 저장하지 못했어요. 다시 시도해 주세요.')
  } finally {
    busy = false
    button('plant').disabled = false
  }
}

async function enter(next = bloom!, output?: Awaited<ReturnType<typeof artwork>>) {
  loading(true)
  try {
    const renderedArt = output ?? (await artwork(next.flower))
    if (!renderedArt) return drawNew(true)
    const art = renderedArt.image
    const [{ Garden }] = await Promise.all([import('./scene/index.ts'), document.fonts.ready])
    scene ??= new Garden(view)
    scene.setLook(look)
    const map = new GardenMap(next)
    scene.plant(next.site, art)
    scene.portal.set(unlocked(next))
    maps = map
    const starting = next !== bloom
    next.art = renderedArt.art
    arrival.end()
    setLookout(false)
    image = art
    bloom = next
    field.begin(scene, bloom)
    $<HTMLImageElement>('portrait').src = image.toDataURL()
    walked = 0
    controls.lens.set(1)
    zoomed()
    $('reward').hidden = true
    syncJourney()
    $('face').hidden = $('discover').hidden = actions.hidden = true
    switchScreen('garden')
    if (starting) {
      storageWarning = false
      void save()
      sound.chime()
    }
    if (bloom.memorial?.active && unlocked(bloom) && bloom.memory !== 'pending') {
      await startMemorial()
      return
    }
    scene.render(bloom.pose, performance.now())
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    guidance.reset()
    if (bloom.memory === 'pending') playFilm('stone')
  } catch (e) {
    console.error(e)
    const graphics = e instanceof Error && e.message.includes('WebGL')
    toast(
      graphics
        ? '정원을 열 수 없어요. WebGL 2를 지원하는 브라우저에서 그래픽 가속을 확인해 주세요.'
        : '정원 자료를 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.',
      6000,
    )
  } finally {
    loading(false)
  }
}

async function startMemorial() {
  if (!bloom || !scene || memorial || !unlocked(bloom)) return
  const { MemorialWalk } = await import('./memorial/index.ts')
  const record = bloom.memorial ?? newRecord()
  arrival.end()
  controls.lens.set(1)
  zoomed()
  memorial = new MemorialWalk(record, scene.renderer, image, look, {
    controls,
    sound,
    guidance,
    run,
    stop,
    save,
    zoomed,
    schedule: scheduleSave,
    back: backToRiver,
  })
  bloom.memorial = record
  void save()
}
async function portal() {
  if (!walking() || visit || lookoutPose || memorial || !bloom || !unlocked(bloom) || !nearby()) return
  loading(true)
  try {
    await startMemorial()
    sound.arrival()
  } catch (e) {
    console.error(e)
    toast('메모리얼가든을 열 수 없어요. 잠시 후 다시 시도해 주세요.')
  } finally {
    loading(false)
  }
}
button('portal').onclick = portal
function closeMemorial() {
  memorial?.dispose()
  memorial = undefined
  guidance.reset()
  controls.lens.set(1)
  zoomed()
}
function backToRiver() {
  if (!memorial || memorial.busy || !bloom?.memorial) return
  stop()
  bloom.memorial.active = false
  closeMemorial()
  scene!.resize()
  syncJourney()
  void save()
  run()
}

button('return').onclick = () => {
  if (memorial) closeMemorial()
  arrival.end()
  setLookout(false)
  void save()
  resetHome()
}

function syncJourney() {
  const current = bloom!
  const phase = stage(current)
  const coins = phase === 'coins' ? current.quest!.coins : undefined
  scene!.coins.show(coins, current.silver ?? [])
  maps.select(maps.silver ?? nextStop(current))
  button('destination').hidden = !current.site
  $('flower-key').hidden = !current.site
  $('coin-key').hidden = !coins
  $('routes').classList.toggle('coins', !!coins)
  if (coins) $('coin-key').querySelector('b')!.textContent = '코인 ' + coins.length + '/4'
  if (current.site) {
    const name = document.createElement('span')
    name.textContent = ' · ' + current.site.name
    button('destination').replaceChildren(icon('flower'), '내 꽃', name)
  }
  for (const [i, place] of places.entries()) {
    const el = button('route-' + place.id)
    const done = coins?.includes(place.id)
    el.classList.toggle('collected', !!done)
    const number = el.querySelector('b')!
    number.replaceChildren(done ? icon('check') : String(i + 1))
    el.setAttribute('aria-label', place.name + (coins ? (done ? ' 수집 완료' : ' 코인') : ''))
  }
  updateDestinations()
  rendered = undefined
}

function learn(task: Lesson) {
  if (!bloom || memorial || lookoutPose || !practice(bloom, task)) return
  if (stage(bloom) === 'coins') {
    syncJourney()
    sound.chime()
  } else sound.coin()
  void save()
  rendered = undefined
}

function nearby() {
  const site = bloom!.site
  return Boolean(site && distance(site, bloom!.pose) <= 4.6 && passable(bloom!.pose, site))
}
// Which trail to lay on the ground: gold toward the coins, then pink toward the
// flower until the visitor is close enough to see it.
function trail() {
  if (lookoutPose || maps.silver) return
  if (stage(bloom!) === 'coins') return 'coins'
  if (stage(bloom!) === 'flower' && !bloom!.found && !maps.target && !nearby()) return 'flower'
}
function groundPath() {
  if (memorial || !bloom) return
  const kind = trail()
  scene!.guide(kind ? maps.path(bloom.pose) : undefined, bloom.pose, kind === 'flower')
}
function hud() {
  const step = maps.paint(mini, cameraPose(), true, bloom!.pose)
  drawHud(step)
  if (maps.silver && !lookoutPose) silverTask(bloom!, maps.silver, step)
  guidance.update(bloom!, touch(), Boolean(lookoutPose), maps.target, Boolean(maps.silver))
}
function drawHud(step: ReturnType<GardenMap['paint']>) {
  const { found, site } = bloom!
  const pose = cameraPose()
  taskHud(bloom!, touch(), maps.target, step, Boolean(lookoutPose))
  if (lookoutPose) {
    $('district').textContent = '태화강 전망대 옥상'
    $('mission-title').textContent = '강 건너 십리대숲'
    $('site').textContent = '화면을 밀어 둘러보세요'
    $('aim').hidden = $('read-place').hidden = $('discover').hidden = $('face').hidden = actions.hidden = true
    return
  }
  // The path can start behind the visitor. Offer to face it.
  const kind = trail()
  const ahead = kind === 'coins' ? step : kind && maps.waypoint(pose)
  $('aim').hidden = !ahead || Math.cos(pose.yaw - bearing(pose, ahead)) > 0.5
  const place = nearbyPlace(pose)
  const target = !place && viewOfHall(pose)
  const turn =
    target && (Math.cos(pose.yaw - target.yaw) < 0.996 || Math.abs(pose.pitch - target.pitch) > 0.07)
  $('read-place').hidden = !place && !turn
  if (place || turn) {
    const title = place ? place.name + ' 안내판' : '태화루 바라보기'
    if ($('read-title').textContent !== title) {
      $('read-title').textContent = title
      $('read-place')
        .querySelector('svg')
        ?.replaceWith(icon(place ? 'book' : 'binoculars'))
    }
  }
  $('district').textContent = district(pose)
  if (!site) {
    $('discover').hidden = $('face').hidden = actions.hidden = true
    return
  }
  const near = nearby()
  $('discover').hidden = found || !near || !scene!.projection().visible
  $('face').hidden = found || !near || !$('discover').hidden
  actions.hidden = !found || !near
  $('portal').hidden = !unlocked(bloom!)
  if (!found && !bloom!.greeted && !$('discover').hidden) {
    bloom!.greeted = true
    arrival.begin()
    sound.arrival()
    void save()
  }
  if (!near) arrival.end()
  $('site').textContent = site.name
  if (maps.target && (!near || maps.target === place)) {
    $('site').textContent = '내 꽃 · ' + site.name
    $('mission-title').textContent = maps.target.name + (place === maps.target ? ' 도착' : ' 가는 길')
    return
  }
  $('mission-title').textContent = near
    ? found
      ? unlocked(bloom!)
        ? '꽃 뒤의 포탈이 열렸어요'
        : '기념사진을 남겨보세요'
      : $('discover').hidden
        ? '주위를 둘러보세요'
        : '내 꽃을 눌러보세요'
    : found
      ? '꽃 가까이 가서 촬영하세요'
      : '내 꽃을 찾아보세요'
}
function run() {
  if (!frameId && walking()) {
    if (!lastFrame) {
      visit?.resume()
      memorial?.resume()
    }
    frameId = requestAnimationFrame(tick)
  }
}
function tick(t: number) {
  frameId = 0
  if (!walking()) return
  const dt = lastFrame ? (t - lastFrame) / 1000 : 0
  lastFrame = t
  if (memorial) {
    memorial.tick(t, dt)
    run()
    return
  }
  if (visit) {
    if (visit.tick(scene!, dt, slowFrames >= 2)) {
      finishFilm()
    } else {
      if (!dt) lastFrame = performance.now()
      run()
    }
    return
  }
  guidance.tick(dt)
  const current = bloom!
  const site = current.site
  const pose = cameraPose()
  const x = pose.x,
    z = pose.z
  controls.update(pose, dt, Boolean(lookoutPose))
  if (!lookoutPose && !site) {
    walked += Math.hypot(pose.x - x, pose.z - z)
    if (walked >= 1.4) learn('walk')
    const coin = collect(current)
    if (coin) {
      if (current.site) {
        scene!.plant(current.site, image)
        sound.chime()
      } else sound.coin()
      $('toast').hidden = true
      syncJourney()
      reward(coin, current)
      void save()
    }
  }
  if (!lookoutPose) {
    const coin = collectSilver(current)
    if (coin) {
      void save()
      const next = remainingSilver(current)[0]
      const tracking = maps.silver
      if (!next || tracking === coin) maps.select(next ?? nextStop(current))
      scene!.coins.show(stage(current) === 'coins' ? current.quest?.coins : undefined, current.silver)
      updateDestinations()
      rendered = undefined
      if (!next) {
        playFilm('stone')
        return
      }
      sound.coin()
      reward(coin, current)
    }
  }
  if (!lookoutPose && site && distance(site, pose) < 1.46) {
    // Keep the head in view even if the player walks directly at the flower.
    const angle = bearing(site, pose)
    pose.x = site.x + Math.sin(angle) * 1.46
    pose.z = site.z - Math.cos(angle) * 1.46
    if (!canWalk(pose)) Object.assign(pose, { x, z })
  }
  const moved =
    !rendered ||
    pose.x !== rendered.x ||
    pose.z !== rendered.z ||
    pose.yaw !== rendered.yaw ||
    pose.pitch !== rendered.pitch
  if (dt > 0.065) slowFrames = Math.min(6, slowFrames + 1)
  else if (moved && dt > 0 && dt < 0.027) slowFrames = Math.max(0, slowFrames - 0.12)
  const lowPower = slowFrames >= 2
  const interval = scene!.animated ? (lowPower ? 70 : 32) : 50
  if (moved) {
    settling = lowPower && rendered !== undefined
    groundPath()
    scene!.render(pose, t, settling, Boolean(lookoutPose))
    lastWater = t
    if (rendered && !lookoutPose) scheduleSave()
    rendered = { ...pose }
    hud()
  } else if (
    (settling && t - lastWater > 170) ||
    (!settling && (scene!.animated || !lowPower) && t - lastWater > interval)
  ) {
    scene!.render(pose, t, false, Boolean(lookoutPose), lowPower && scene!.animated)
    lastWater = t
    settling = false
  }
  if (!lookoutPose && $('mixer').hidden && $('looks').hidden)
    field.tick(scene!, current, look, t, dt, pose.x !== x || pose.z !== z, moved)
  if (!lookoutPose && !$('arrival').hidden) arrival.paint(dt, scene!.projection())
  run()
}

function selectObject(x: number, y: number) {
  if (lookoutPose || memorial) return
  if (
    bloom?.found &&
    unlocked(bloom) &&
    nearby() &&
    scene!.portal.hit(scene!.camera, (2 * x) / view.clientWidth - 1, 1 - (2 * y) / view.clientHeight)
  ) {
    void portal()
    return
  }
  const sign = scene!.signAt(x, y)
  if (sign) {
    if (sign !== nearbyPlace(bloom!.pose)) return toast('안내판 가까이 다가가 보세요.')
    return readPlace()
  }
  if (!bloom!.site) return
  const target = scene!.projection()
  if (!target.visible || Math.hypot(x - target.x, y - target.y) > Math.max(34, target.radius * 1.15)) return
  if (!nearby()) return toast('꽃 가까이 다가가 보세요.')
  if (!bloom!.found) discover()
}
function discover() {
  if (!walking() || !nearby() || !scene!.projection().visible) return
  arrival.end()
  bloom!.found = true
  scene!.portal.set(unlocked(bloom!), true)
  rendered = undefined
  sound.chime()
  void save()
  hud()
  toast('내 꽃을 찾았어요!', 2100)
}
button('discover').onclick = discover
button('aim').onclick = () => {
  const { pose } = bloom!
  const step = maps.waypoint(pose)
  if (!step) return
  if (controls.lens.set(1)) zoomed()
  pose.yaw = bearing(pose, step)
  pose.pitch = -0.2
  rendered = undefined
  void save()
}
button('face').onclick = button('frame').onclick = () => {
  const { pose, site } = bloom!
  if (!site) return
  if (controls.lens.set(1)) zoomed()
  pose.yaw = bearing(pose, site)
  const d = distance(pose, site)
  pose.pitch = Math.atan2(d > 2.15 ? -0.52 : -0.33, d)
  $('toast').hidden = true
}
button('shoot').onclick = async () => {
  if (!walking() || !bloom?.site || !bloom.found || !nearby()) return
  stop()
  try {
    busy = true
    await document.fonts.ready
    const now = performance.now()
    scene!.render(bloom.pose, now, false, false, false, true)
    rendered = undefined
    const t = scene!.projection()
    if (
      !t.visible ||
      t.x < t.radius ||
      t.x > view.clientWidth - t.radius ||
      t.y < t.radius ||
      t.y > view.clientHeight - t.radius
    ) {
      return toast('‘꽃 보기’를 눌러 꽃송이를 화면에 담아주세요.')
    }
    const { pose, site, notes } = bloom
    const pictures = await scene!.capture(pose, now, (frame) =>
      postcard(frame, image, site, ribbonReady(notes)),
    )
    for (const url of photos) URL.revokeObjectURL(url)
    photos = pictures.map((blob) => URL.createObjectURL(blob))
    button('ribbon').hidden = photos.length === 1
    showPicture(false)
    await $<HTMLImageElement>('result').decode()
    $('toast').hidden = true
    $('preview').hidden = false
    $('garden').inert = true
    app.classList.add('modal')
    sound.chime()
  } catch {
    toast('사진을 만들지 못했어요. 다시 촬영해 주세요.')
  } finally {
    busy = false
    run()
  }
}
function showPicture(adorned: boolean) {
  const url = photos[adorned ? 1 : 0]
  $<HTMLImageElement>('result').src = url
  $<HTMLAnchorElement>('download').href = url
  button('ribbon').setAttribute('aria-pressed', String(adorned))
}
button('ribbon').onclick = () => showPicture(button('ribbon').getAttribute('aria-pressed') !== 'true')
button('again').onclick = () => {
  $('preview').hidden = true
  $('garden').inert = false
  app.classList.remove('modal')
  run()
}
function faceHall() {
  const { pose } = bloom!
  const target = viewOfHall(pose)
  if (!target) return
  controls.stop()
  Object.assign(pose, target)
  // Rotation can invalidate the previous frame while the plaque is open.
  // Persist an explicit turn even when there is no previous pose to diff.
  rendered = undefined
  void save()
  if (pose.z > 80) toast('태화루 · 북쪽 난간에 서면 더 잘 보여요', 2400)
}
function readPlace() {
  if (!walking() || lookoutPose || visit) return
  if (memorial) return memorial.aim()
  const { pose } = bloom!
  const place = nearbyPlace(pose)
  if (!place) return faceHall()
  $('reward').hidden = true
  stop()
  const hall = place.id === 'hall'
  placeCard.classList.toggle('hall-board', hall)
  $('hall-address').hidden = $('hall-more').hidden = $('face-hall').hidden = !hall
  $('place-area').textContent = hall ? place.area : '0' + (places.indexOf(place) + 1) + '  ·  ' + place.area
  $('place-name').textContent = place.name
  $('place-feature').textContent = place.feature
  $('place-story').textContent = place.story
  $('place-detail').textContent = place.detail
  $('ascend').hidden = place.id !== 'tower'
  const c = $<HTMLCanvasElement>('place-picture').getContext('2d')!
  c.setTransform(2, 0, 0, 2, 0, 0)
  drawPlace(c, place.id)
  placeCard.showModal()
  placeCard.scrollTop = 0
}
function playFilm(kind: Film) {
  if (visit || (kind === 'stars' && !lookoutPose)) return
  stop()
  arrival.end()
  visit = new Cinema(kind, sound)
  run()
}
function finishFilm() {
  if (!visit) return
  const stone = visit.kind === 'stone'
  closeMixer()
  controls.stop()
  field.pause()
  visit.end(scene!)
  visit = undefined
  rendered = undefined
  lastFrame = 0
  if (stone) {
    bloom!.memory = 'watched'
    void save()
    // Draw the actual Samho bank before the lesson, so the visitor sees
    // the new location even with their first frame paused behind a dialog.
    scene!.render(bloom!.pose, performance.now())
    hud()
    showLesson()
  } else run()
}
button('pause-film').onclick = () => visit?.toggle()
button('skip-film').onclick = finishFilm
button('film-map').onclick = () => button('open-map').click()
button('riddle').onclick = () => {
  if (!lookoutPose || !walking() || visit) return
  stop()
  secret.open()
}
secret.panel.onclose = () => {
  secret.reset()
  run()
}
function setLookout(elevated: boolean) {
  secret.reset()
  controls.stop()
  field.pause()
  $('riddle').hidden = !elevated
  lookoutPose = elevated ? scene!.terracePose() : undefined
  $('descend').hidden = !elevated
  if (elevated) $('read-place').hidden = true
  $('garden').classList.toggle('elevated', elevated)
  rendered = undefined
}
button('read-place').onclick = readPlace
button('close-place').onclick = () => placeCard.close()
placeCard.onclose = run
button('face-hall').onclick = () => {
  faceHall()
  placeCard.close()
  run()
}
button('ascend').onclick = () => {
  placeCard.close()
  setLookout(true)
  // The close event is dispatched in a later frame. Start the new view now.
  run()
}
button('descend').onclick = () => setLookout(false)
function paintMap() {
  maps.paint(chart, cameraPose(), false, bloom!.pose)
}
function updateDestinations() {
  silverCounter(bloom!, maps.silver)
  button('destination').setAttribute('aria-pressed', String(!maps.target && !maps.silver))
  for (const place of places) {
    button('route-' + place.id).setAttribute('aria-pressed', String(maps.target === place))
  }
}
function chooseRoute(place?: Destination) {
  maps.select(place)
  updateDestinations()
  if (!$('map').hidden) paintMap()
  rendered = undefined
}
button('destination').onclick = () => {
  if (bloom?.site) chooseRoute()
}
for (const [i, place] of places.entries()) {
  const target = document.createElement('button')
  target.id = 'route-' + place.id
  const number = document.createElement('b')
  number.textContent = String(i + 1)
  target.append(number, place.name)
  target.onclick = () => chooseRoute(place)
  $('routes').append(target)
}
controls.setupMap(() => maps, paintMap, chooseRoute)
button('open-map').onclick = () => {
  if (!walking()) return
  if (memorial) return memorial.openMap()
  if (!visit) learn('map')
  stop()
  maps.reset()
  $('map').hidden = false
  $('garden').inert = true
  app.classList.add('modal')
  paintMap()
}
button('close-map').onclick = () => {
  $('map').hidden = true
  $('garden').inert = false
  app.classList.remove('modal')
  stop()
  run()
}
function closeLooks() {
  $('looks').hidden = true
  button('choose-look').setAttribute('aria-expanded', 'false')
}
function lookLabel() {
  app.dataset.look = look
  $('look-name').textContent = looks[look]
  button('choose-look').title = '배경 화풍 바꾸기 · ' + looks[look]
  for (const id of choices) button('look-' + id).setAttribute('aria-pressed', String(id === look))
}
const canChooseLook = () => !visit && !memorial?.busy && (screen === 'garden' ? walking() : unblocked())
function changeLook(next: Look) {
  if (!canChooseLook()) return
  controls.stop()
  field.pause()
  look = next
  if (screen === 'garden') {
    scene!.setLook(look)
    memorial?.setLook(look)
  }
  rendered = undefined
  lookLabel()
  try {
    localStorage.setItem('garden-look', look)
    const url = new URL(location.href)
    if (url.searchParams.has('look')) {
      url.searchParams.set('look', look)
      history.replaceState(null, '', url)
    }
  } catch {
    /* Per-session choices remain available. */
  }
}
for (const [i, name] of choices.entries()) {
  const choice = document.createElement('button')
  choice.id = 'look-' + name
  const key = document.createElement('kbd')
  key.textContent = String(i + 1)
  choice.append(document.createElement('i'), looks[name], key, icon('check'))
  choice.setAttribute('aria-label', looks[name])
  choice.onclick = () => {
    changeLook(name)
    closeLooks()
    button('choose-look').focus({ preventScroll: true })
  }
  $('looks').append(choice)
}
lookLabel()
button('choose-look').onclick = () => {
  if (!canChooseLook()) return
  if (!$('looks').hidden) return closeLooks()
  controls.stop()
  field.pause()
  closeMixer()
  $('looks').hidden = false
  button('choose-look').setAttribute('aria-expanded', 'true')
}
document.addEventListener(
  'pointerdown',
  (e) => {
    const target = e.target as Element
    if (!target.closest('#looks,#choose-look')) closeLooks()
    if (!target.closest('#mixer,#sound')) closeMixer()
  },
  { capture: true },
)
function readBook() {
  if (!walking() || visit || lookoutPose || memorial) return
  stop()
  openBook(bloom!, (at) => scene!.panorama(at, bloom!.pose), field.latest)
}
button('field-open').onclick = readBook
button('close-book').onclick = () => {
  fieldbook.close()
  // Resume the observation clock now, even if the browser defers 'close'.
  run()
}
fieldbook.onclose = run

function readAlbum() {
  if (!walking() || visit || lookoutPose || memorial) return
  stop()
  openAlbum(bloom!, maps.silver, chooseRoute)
}
button('silver').onclick = readAlbum
button('close-album').onclick = () => album.close()
album.onclose = run
button('next-silver').onclick = () => {
  album.close()
  chooseRoute(remainingSilver(bloom!)[0])
}
button('main-route').onclick = () => {
  album.close()
  chooseRoute(nextStop(bloom!))
}
button('memory-open').onclick = () => {
  album.close()
  showLesson()
}
button('continue-walk').onclick = button('close-lesson').onclick = () => lesson.close()
lesson.onclose = run
button('revisit').onclick = () => {
  lesson.close()
  playFilm('stone')
}
button('mission').onclick = () => {
  if (!walking() || visit) return
  if (memorial) return memorial.openMap()
  if (maps.silver && !lookoutPose) return readAlbum()
  stop()
  drawJournal(bloom!, touch(), (place) => {
    maps.select(place)
    updateDestinations()
    rendered = undefined
    run()
  })
  journal.showModal()
  journal.scrollTop = 0
}
button('close-journal').onclick = () => journal.close()
journal.onclose = run
button('journal-map').onclick = () => {
  journal.close()
  button('open-map').click()
}
button('guide').onclick = () => {
  stop()
  help.showModal()
}
button('close-help').onclick = () => help.close()
help.onclose = run
const volume = $<HTMLInputElement>('volume')
function closeMixer() {
  $('mixer').hidden = true
  button('sound').setAttribute('aria-expanded', 'false')
}
function showVolume() {
  const level = volume.value + '%'
  $('volume-value').textContent = level
  volume.setAttribute('aria-valuetext', level)
  volume.style.setProperty('--level', level)
  button('sound').title = '음량 조절 · ' + level
  button('sound').replaceChildren(icon(volume.valueAsNumber ? 'sound' : 'mute'))
}
button('sound').onclick = () => {
  if (!$('mixer').hidden) return closeMixer()
  closeLooks()
  controls.stop()
  field.pause()
  $('mixer').hidden = false
  button('sound').setAttribute('aria-expanded', 'true')
  volume.focus({ preventScroll: true })
}
volume.oninput = () => {
  try {
    sound.setVolume(volume.valueAsNumber)
    visit?.resume()
    memorial?.resume()
  } catch {
    volume.value = '0'
    toast('이 브라우저에서는 소리를 재생할 수 없어요.')
  }
  showVolume()
}
volume.onchange = () => sound.coin()
volume.onkeydown = (event) => {
  // Native range keys must never steer the visitor or solve the rooftop puzzle.
  if (event.key !== 'Escape') event.stopPropagation()
}
$('utilities').addEventListener('focusout', (e) => {
  if (!(e.relatedTarget as Element | null)?.closest('#mixer,#sound')) closeMixer()
})
window.addEventListener('keydown', (e) => {
  if (lookoutPose && !visit && !document.hidden && !lost && (walking() || secret.panel.open)) {
    secret.key(e)
  }
  if (!unblocked()) return
  if (memorial?.watching && walking()) {
    if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      memorial.toggle()
    } else if (e.code === 'Escape' && $('mixer').hidden) {
      // Do not let this same Escape cancel the newly opened story dialog.
      e.preventDefault()
      memorial.skip()
      return
    }
    if (e.code !== 'Escape') return
  }
  if (visit && walking() && e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault()
    visit.toggle()
    return
  }
  if (
    !visit &&
    walking() &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey &&
    ['Minus', 'Equal', 'Digit0', 'NumpadAdd', 'NumpadSubtract', 'Numpad0'].includes(e.code)
  ) {
    e.preventDefault()
    const sign = e.code === 'Minus' || e.code === 'NumpadSubtract' ? -1 : 1
    if (controls.lens.set(e.code.endsWith('0') ? 1 : controls.lens.value + sign * 0.2)) zoomed()
    return
  }
  if (canChooseLook() && !e.repeat && !e.metaKey && !e.altKey && !e.ctrlKey && /^Digit[123]$/.test(e.code)) {
    changeLook(choices[Number(e.code.slice(-1)) - 1])
    return
  }
  if (e.code === 'Escape') {
    if (!$('mixer').hidden) {
      closeMixer()
      button('sound').focus({ preventScroll: true })
      return
    }
    if (!$('looks').hidden) {
      closeLooks()
      button('choose-look').focus()
      return
    }
    if (!$('map').hidden) button('close-map').click()
    else if (!$('preview').hidden) button('again').click()
    else if (visit) finishFilm()
    else if (lookoutPose) setLookout(false)
  }
  if (e.code === 'KeyN' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey) readBook()
  if (e.code === 'KeyE' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey) readPlace()
  if (screen === 'editor' && e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    drawing.undo(e.shiftKey)
  }
  if (screen === 'garden' && e.code === 'KeyM' && !e.repeat && $('preview').hidden) {
    button($('map').hidden ? 'open-map' : 'close-map').click()
  }
})
// The mask and stadium viewers drag their own DOM elements. Release their
// captures too, otherwise the old pointer can turn a newly resized model.
const captures = new Map<number, Element>()
app.addEventListener('gotpointercapture', (e) => captures.set(e.pointerId, e.target as Element))
app.addEventListener('lostpointercapture', (e) => captures.delete(e.pointerId))
function resize() {
  for (const [id, target] of captures) {
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id)
  }
  captures.clear()
  stop()
  if (screen === 'garden') {
    scene!.resize()
    memorial?.resize()
    rendered = undefined
    if (!$('map').hidden) paintMap()
    run()
  }
}
// Browser chrome and the home-screen window can settle on different frames.
// Size the viewport first, then resize WebGL only when the actual app changes.
function measureViewport() {
  const viewport = window.visualViewport
  if (viewport && viewport.scale !== 1) return
  // While rotating, WebKit can briefly report the previous orientation.
  const height = viewport && Math.abs(viewport.width - innerWidth) < 1 ? viewport.height : innerHeight
  const style = document.documentElement.style
  if (height > 0) style.setProperty('--measured-height', height + 'px')
  if (innerHeight > 0) style.setProperty('--window-height', innerHeight + 'px')
}
window.addEventListener('resize', measureViewport)
window.visualViewport?.addEventListener('resize', measureViewport)
window.addEventListener('pageshow', measureViewport)
measureViewport()
// Insets sometimes settle after the window has finished rotating. A map's
// CSS box can then change independently of the WebGL viewport.
const layout = new ResizeObserver((entries) => {
  if (entries.some(({ target }) => target === app)) return resize()
  if (screen !== 'garden') return
  for (const { target, contentRect } of entries) {
    if (!contentRect.width || !contentRect.height) continue
    if (target === chart) paintMap()
    else memorial?.resize()
  }
})
for (const element of [app, chart, $('mem-chart'), $('mem-model')]) layout.observe(element)
window.addEventListener('blur', stop)
window.addEventListener('focus', run)
document.addEventListener('visibilitychange', () => {
  if (!visit) sound.pause(document.hidden)
  if (document.hidden) {
    stop()
    if (changes) void save()
  } else {
    measureViewport()
    run()
  }
})
window.addEventListener('pagehide', () => {
  if (changes) void save()
})
view.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  lost = true
  stop()
  toast('그래픽 연결이 끊겼어요. 복구되지 않으면 새로고침해 주세요.', 8000)
})
view.addEventListener('webglcontextrestored', () => {
  lost = false
  $('toast').hidden = true
  resize()
})
// Reaching this point means the entry script and its dependencies loaded.
$('boot-error').remove()
void init()
