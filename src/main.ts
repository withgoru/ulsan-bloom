import { looks, initialLook, type Look } from './looks.ts'
import { Arrival } from './arrival.ts'
import { drawPlace } from './elevations.ts'
import { places, type Place } from './places.ts'
import { Controls } from './controls.ts'
import { imageFrom, trim } from './drawing.ts'
import { icon, mountIcons } from './icons.ts'
import { GardenMap } from './map.ts'
import { postcard } from './postcard.ts'
import type { Garden } from './scene/index.ts'
import { Sound } from './sound.ts'
import { gardenRecord, validLocation, validPose, type Bloom } from './storage.ts'
import { $, button, confirmDialog, editor, petals, toast } from './ui.ts'
import { canWalk, passable, nearbyPlace } from './walk.ts'
import { bearing, distance, district, sites, start, version, type Pose } from './world.ts'

mountIcons()
petals()
const app = $('app'),
  view = $<HTMLCanvasElement>('view')
const help = $<HTMLDialogElement>('help')
const placeCard = $<HTMLDialogElement>('place-card')
const arrival = new Arrival($<HTMLCanvasElement>('arrival'))
let lookoutPose: Pose | undefined
const cameraPose = () => lookoutPose ?? bloom!.pose
const mini = $<HTMLCanvasElement>('mini'),
  chart = $<HTMLCanvasElement>('chart')
const actions = document.querySelector<HTMLElement>('.camera-actions')!
const drawing = editor()
const sound = new Sound()
let look = initialLook()
const choices = Object.keys(looks) as Look[]
const orientation = matchMedia('(max-aspect-ratio:1/1)')
let screen: 'home' | 'editor' | 'garden' = 'home'
let bloom: Bloom | undefined
let image: HTMLCanvasElement
let scene: Garden | undefined
let maps: GardenMap
let busy = false,
  lost = false,
  storageWarning = false
let url = '',
  tipsTimer = 0,
  lastFrame = 0,
  lastWater = 0,
  frameId = 0
let rendered: Pose | undefined
let slowFrames = 0,
  settling = false
let saveTimer = 0,
  changes = false
const landscape = () => !orientation.matches
const unblocked = () =>
  landscape() &&
  !busy &&
  !placeCard.open &&
  !help.open &&
  !$<HTMLDialogElement>('confirm').open &&
  !document.hidden
const walking = () =>
  unblocked() && screen === 'garden' && !lost && Boolean($('map').hidden && $('preview').hidden)
const controls = new Controls(walking, cameraPose, selectObject)
const touch = () => navigator.maxTouchPoints > 0 || matchMedia('(any-pointer:coarse)').matches
// Consume only direct manipulation gestures. Otherwise a fast completed stroke
// may be treated as a fling, suppressing the very next palette or action tap.
for (const surface of [$('art'), view, $('pad'), chart]) {
  surface.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false })
}
if (touch()) app.classList.add('touch')
app.addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType === 'touch') app.classList.add('touch')
  },
  { capture: true },
)

function stop() {
  closeLooks()
  controls.stop()
  drawing.stop()
  lastFrame = 0
  cancelAnimationFrame(frameId)
  frameId = 0
  $('brush-tip').hidden = true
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
    resuming ? '산책 이어가기' : bloom ? '그림 복구하기' : '꽃 그리기',
    icon('arrow'),
  )
  button('begin').disabled = false
  button('redraw').hidden = !resuming
  switchScreen('home')
}
async function init() {
  try {
    bloom = await gardenRecord()
    if (bloom && !validPose(bloom.pose)) bloom.pose = { ...start }
  } catch {
    resetHome()
    warnStorage()
    return
  }
  resetHome()
  if (bloom && !validLocation(bloom)) toast('지도가 바뀌었어요. 그림을 복구해 새 위치에 심어주세요.', 5500)
  try {
    if (bloom && validLocation(bloom) && sessionStorage.getItem('bloom-screen') === 'walk' && landscape())
      await enter()
  } catch {
    /* Session hints are optional. */
  }
}
function markScreen(value: 'home' | 'walk') {
  try {
    sessionStorage.setItem('bloom-screen', value)
  } catch {
    /* No persistent storage. */
  }
}
function drawNew() {
  drawing.reset()
  switchScreen('editor')
}
button('begin').onclick = async () => {
  if (!bloom) return drawNew()
  if (validLocation(bloom)) return enter()
  try {
    await drawing.restore(bloom.art)
    switchScreen('editor')
    toast('그림을 복구했어요. 다시 심으면 새 위치가 정해져요.')
  } catch {
    toast('저장된 그림을 열 수 없어요. 새로 그려주세요.')
    button('redraw').hidden = false
  }
}
button('redraw').onclick = drawNew
button('back').onclick = async () => {
  drawing.stop()
  if (
    drawing.canUndo &&
    !(await confirmDialog('처음으로 돌아갈까요?', '지금 그리고 있는 꽃송이는 사라져요.', '돌아가기'))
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
    if (!art) return toast('꽃송이를 먼저 그려주세요.')
    if (!landscape() || screen !== 'editor') return
    if (
      bloom &&
      !(await confirmDialog(
        '새 꽃을 심을까요?',
        '지금 심으면 이전 꽃과 산책 기록이 새 꽃으로 바뀌어요.',
        '새로 심기',
      ))
    )
      return
    const next: Bloom = {
      site: sites[Math.floor(Math.random() * sites.length)],
      mapVersion: version,
      pose: { ...start },
      found: false,
      art: art.art,
    }
    await enter(next, art.image)
  } catch {
    toast('그림을 저장하지 못했어요. 다시 시도해 주세요.')
  } finally {
    busy = false
    button('plant').disabled = false
  }
}

async function enter(next = bloom!, cut?: HTMLCanvasElement) {
  loading(true)
  try {
    const art =
      cut ??
      (await imageFrom(next.art)
        .then(trim)
        .catch(() => null))
    if (!art) {
      markScreen('home')
      button('redraw').hidden = false
      return toast('저장된 그림을 열 수 없어요. 새로 그려주세요.', 6000)
    }
    const [{ Garden }] = await Promise.all([import('./scene/index.ts'), document.fonts.ready])
    scene ??= new Garden(view)
    scene.setLook(look)
    const map = new GardenMap(next.site)
    scene.plant(next.site, art)
    maps = map
    updateDestinations()
    arrival.end()
    setLookout(false)
    image = art
    bloom = next
    $<HTMLImageElement>('portrait').src = image.toDataURL()
    $('site').textContent = bloom.site.name
    const targetName = document.createElement('span')
    targetName.textContent = ' · ' + bloom.site.name
    button('destination').replaceChildren(icon('flower'), '내 꽃', targetName)
    $('mission-title').textContent = bloom.found ? '내 꽃을 찾았어요' : '내 꽃을 찾아보세요'
    $('face').hidden = $('discover').hidden = actions.hidden = true
    markScreen('walk')
    switchScreen('garden')
    if (cut) {
      storageWarning = false
      void save()
      sound.chime()
    }
    if (landscape()) {
      scene.render(bloom.pose, performance.now())
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    }
    showTips()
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

function showTips() {
  $('tips').textContent = touch()
    ? '왼쪽 패드로 걷고, 화면을 밀어 둘러보세요'
    : 'WASD 또는 방향키로 이동  ·  마우스 드래그로 시선 이동'
  $('tips').hidden = false
  clearTimeout(tipsTimer)
  tipsTimer = window.setTimeout(() => ($('tips').hidden = true), 5300)
}
button('return').onclick = () => {
  markScreen('home')
  arrival.end()
  setLookout(false)
  void save()
  resetHome()
}

function nearby() {
  return distance(bloom!.site, bloom!.pose) <= 4.6 && passable(bloom!.pose, bloom!.site)
}
function hud() {
  const { found } = bloom!
  const pose = cameraPose()
  maps.paint(mini, pose, true, bloom!.pose)
  if (lookoutPose) {
    $('district').textContent = '태화강 전망대 옥상'
    $('mission-title').textContent = '강 건너 십리대숲'
    $('site').textContent = '화면을 밀어 둘러보세요'
    $('read-place').hidden = $('discover').hidden = $('face').hidden = actions.hidden = true
    return
  }
  const place = nearbyPlace(pose)
  $('read-place').hidden = !place
  if (place) $('read-title').textContent = place.name + ' 안내판'
  $('district').textContent = district(pose)
  const near = nearby()
  $('discover').hidden = found || !near || !scene!.projection().visible
  $('face').hidden = found || !near || !$('discover').hidden
  actions.hidden = !found || !near
  if (!found && !bloom!.greeted && !$('discover').hidden) {
    bloom!.greeted = true
    arrival.begin()
    sound.arrival()
    void save()
  }
  if (!near) arrival.end()
  $('site').textContent = bloom!.site.name
  if (maps.target && (!near || maps.target === place)) {
    $('site').textContent = '내 꽃 · ' + bloom!.site.name
    $('mission-title').textContent = maps.target.name + (place === maps.target ? ' 도착' : ' 가는 길')
    return
  }
  $('mission-title').textContent = near
    ? found
      ? '기념사진을 남겨보세요'
      : $('discover').hidden
        ? '주위를 둘러보세요'
        : '내 꽃을 눌러보세요'
    : found
      ? '꽃 가까이 가서 촬영하세요'
      : '내 꽃을 찾아보세요'
}
function run() {
  if (!frameId && walking()) frameId = requestAnimationFrame(tick)
}
function tick(t: number) {
  frameId = 0
  if (!walking()) return
  const dt = lastFrame ? (t - lastFrame) / 1000 : 0
  lastFrame = t
  const { site } = bloom!
  const pose = cameraPose()
  const x = pose.x,
    z = pose.z
  controls.update(pose, dt, Boolean(lookoutPose))
  if (!lookoutPose && distance(site, pose) < 1.46) {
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
  if (moved) {
    settling = lowPower && rendered !== undefined
    scene!.render(pose, t, settling, Boolean(lookoutPose))
    lastWater = t
    if (rendered && !lookoutPose) scheduleSave()
    rendered = { ...pose }
    hud()
  } else if ((settling && t - lastWater > 170) || (!lowPower && t - lastWater > 90)) {
    scene!.render(pose, t, false, Boolean(lookoutPose))
    lastWater = t
    settling = false
  }
  if (!lookoutPose && !$('arrival').hidden) arrival.paint(dt, scene!.projection())
  run()
}

function selectObject(x: number, y: number) {
  if (lookoutPose) return
  const sign = scene!.signAt(x, y)
  if (sign) {
    if (sign !== nearbyPlace(bloom!.pose)) return toast('안내판 가까이 다가가 보세요.')
    return readPlace()
  }
  const target = scene!.projection()
  if (!target.visible || Math.hypot(x - target.x, y - target.y) > Math.max(34, target.radius * 1.15)) return
  if (!nearby()) return toast('꽃 가까이 다가가 보세요.')
  if (!bloom!.found) discover()
}
function discover() {
  if (!walking() || !nearby() || !scene!.projection().visible) return
  arrival.end()
  bloom!.found = true
  sound.chime()
  void save()
  hud()
  toast('내 꽃을 찾았어요!', 2100)
}
button('discover').onclick = discover
button('face').onclick = button('frame').onclick = () => {
  const { pose, site } = bloom!
  pose.yaw = bearing(pose, site)
  const d = distance(pose, site)
  pose.pitch = Math.atan2(d > 2.15 ? -0.52 : -0.33, d)
  $('toast').hidden = true
}
button('shoot').onclick = async () => {
  if (!walking() || !bloom?.found || !nearby()) return
  stop()
  try {
    busy = true
    await document.fonts.ready
    scene!.render(bloom.pose, performance.now())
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
    const jpeg = await postcard(view, image, bloom.site)
    URL.revokeObjectURL(url)
    url = URL.createObjectURL(jpeg)
    const result = $<HTMLImageElement>('result')
    result.src = url
    await result.decode()
    $<HTMLAnchorElement>('download').href = url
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
button('again').onclick = () => {
  $('preview').hidden = true
  $('garden').inert = false
  app.classList.remove('modal')
  run()
}
function readPlace() {
  if (!walking() || lookoutPose) return
  const place = nearbyPlace(bloom!.pose)
  if (!place) return
  stop()
  $('place-area').textContent = '0' + (places.indexOf(place) + 1) + '  ·  ' + place.area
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
function setLookout(elevated: boolean) {
  controls.stop()
  lookoutPose = elevated ? scene!.terracePose() : undefined
  $('descend').hidden = !elevated
  if (elevated) $('read-place').hidden = true
  $('garden').classList.toggle('elevated', elevated)
  rendered = undefined
}
button('read-place').onclick = readPlace
button('close-place').onclick = () => placeCard.close()
placeCard.onclose = run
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
  button('destination').setAttribute('aria-pressed', String(!maps.target))
  for (const place of places) {
    button('route-' + place.id).setAttribute('aria-pressed', String(maps.target === place))
  }
}
function chooseRoute(place?: Place) {
  maps.select(place)
  updateDestinations()
  paintMap()
  rendered = undefined
}
button('destination').onclick = () => chooseRoute()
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
  $('look-name').textContent = looks[look]
  button('choose-look').title = '화풍 바꾸기 · ' + looks[look]
  for (const id of choices) button('look-' + id).setAttribute('aria-pressed', String(id === look))
}
function changeLook(next: Look) {
  if (!walking() || next === look) return
  controls.stop()
  look = next
  scene!.setLook(look)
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
  choice.onclick = () => changeLook(name)
  $('looks').append(choice)
}
lookLabel()
button('choose-look').onclick = () => {
  if (!walking()) return
  if (!$('looks').hidden) return closeLooks()
  controls.stop()
  $('looks').hidden = false
  button('choose-look').setAttribute('aria-expanded', 'true')
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (!(e.target as Element).closest('#looks,#choose-look')) closeLooks()
  },
  { capture: true },
)
button('guide').onclick = () => {
  stop()
  help.showModal()
}
button('close-help').onclick = () => help.close()
help.onclose = run
button('sound').onclick = () => {
  try {
    sound.toggle()
    const btn = button('sound')
    btn.setAttribute('aria-pressed', String(sound.enabled))
    btn.title = sound.enabled ? '소리 끄기' : '소리 켜기'
    btn.setAttribute('aria-label', btn.title)
    btn.replaceChildren(icon(sound.enabled ? 'sound' : 'mute'))
  } catch {
    toast('이 브라우저에서는 소리를 재생할 수 없어요.')
  }
}
window.addEventListener('keydown', (e) => {
  if (!unblocked()) return
  if (walking() && !e.repeat && !e.metaKey && !e.altKey && !e.ctrlKey && /^Digit[123]$/.test(e.code)) {
    changeLook(choices[Number(e.code.slice(-1)) - 1])
    return
  }
  if (e.code === 'Escape') {
    if (!$('looks').hidden) {
      closeLooks()
      button('choose-look').focus()
      return
    }
    if (!$('map').hidden) button('close-map').click()
    else if (!$('preview').hidden) button('again').click()
    else if (lookoutPose) setLookout(false)
  }
  if (e.code === 'KeyE' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey) readPlace()
  if (screen === 'editor' && e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    drawing.undo(e.shiftKey)
  }
  if (screen === 'garden' && e.code === 'KeyM' && !e.repeat && $('preview').hidden) {
    button($('map').hidden ? 'open-map' : 'close-map').click()
  }
})
function resize() {
  stop()
  app.inert = !landscape()
  if (!landscape()) return
  if (screen === 'garden') {
    scene!.resize()
    rendered = undefined
    if (!$('map').hidden) paintMap()
    run()
  }
}
window.addEventListener('resize', resize)
orientation.addEventListener('change', resize)
window.addEventListener('blur', stop)
window.addEventListener('focus', run)
document.addEventListener('visibilitychange', () => {
  sound.pause(document.hidden)
  if (document.hidden) {
    stop()
    if (changes) void save()
  } else run()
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
resize()
// Reaching this point means the entry script and its dependencies loaded.
$('boot-error').remove()
void init()
