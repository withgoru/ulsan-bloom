import type { WebGLRenderer } from 'three'
import type { Controls } from '../controls.ts'
import type { Guidance } from '../guidance.ts'
import { icon } from '../icons.ts'
import type { Look } from '../looks.ts'
import type { Sound } from '../sound.ts'
import { $, button, toast } from '../ui.ts'
import { bearing, distance, type Pose } from '../world.ts'
import { playBeat, step } from './score.ts'
import { danceSeconds } from './dance.ts'
import { showFlight } from './flight.ts'
import { MemorialMap } from './map.ts'
import { stamp } from './medals.ts'
import {
  acknowledge,
  available,
  canDance,
  countGold,
  countSilk,
  districtAt,
  faceNext,
  gather,
  goal,
  has,
  isGold,
  restored,
  route,
  walkable,
  type Mark,
  type MemorialRecord,
  type Route,
} from './plan.ts'
import { directions, names, stories, themes } from './stories.ts'
import { MemorialWorld, type Feature, type Shot } from './world.ts'

type Host = {
  controls: Controls
  sound: Sound
  guidance: Guidance
  save: () => Promise<void>
  schedule: () => void
  stop: () => void
  run: () => void
  back: () => void
  zoomed: () => void
}
const yard = $<HTMLDialogElement>('mem-yard')
const pony = $<HTMLDialogElement>('mem-pony')
const flight = $<HTMLDialogElement>('mem-flight')
const venue = $<HTMLDialogElement>('mem-venue')
const study = $<HTMLDialogElement>('mem-mask')
const atlas = $<HTMLDialogElement>('mem-atlas')
const article = $<HTMLDialogElement>('mem-article')
const portrait = $<HTMLImageElement>('portrait')
const mini = $<HTMLCanvasElement>('mini')
const duration = (id: Feature) =>
  id === 'dance' ? danceSeconds : id === 'finish' ? 6.8 : id === 'base' ? 4.8 : id === 'ship' ? 5.2 : 2.95
const reduced = matchMedia('(prefers-reduced-motion:reduce)')

export class MemorialWalk {
  private record: MemorialRecord
  private host: Host
  private world: MemorialWorld
  private map: MemorialMap
  private portrait = portrait.src
  private lastTarget?: Mark
  private path: Route = []
  private last?: Pose
  private lastFrame = 0
  private draft = false
  private slowFrames = 0
  private shot?: Shot
  private age = 0
  private paused = false
  private reading = false
  private dirty = true
  private playingAgain = false
  get pose() {
    return this.record.pose
  }
  get blocked() {
    return atlas.open || article.open || study.open
  }
  get busy() {
    return this.blocked || !!this.shot
  }
  get watching() {
    return !!this.shot && !this.reading
  }

  constructor(
    record: MemorialRecord,
    renderer: WebGLRenderer,
    art: HTMLCanvasElement,
    look: Look,
    host: Host,
  ) {
    this.record = record
    this.host = host
    this.world = new MemorialWorld(renderer, art)
    this.world.setLook(look)
    this.map = new MemorialMap(record, (id) => this.select(id))
    record.active = true
    $('app').classList.add('memorial')
    $('view').setAttribute('aria-label', '메모리얼가든 1인칭 시점')
    $('toast').hidden = $('reward').hidden = true
    $('task-icon').hidden = $('task-count').hidden = true
    portrait.hidden = false
    portrait.alt = ''
    const mission = button('mission')
    mission.dataset.stage = 'memorial'
    mission.title = '메모리얼가든 지도와 이야기'
    mission.setAttribute('aria-controls', 'mem-atlas')
    host.guidance.reset()
    button('mem-aim').onclick = () => this.aim()
    button('mem-back').onclick = host.back
    button('mem-hide').onclick = () => atlas.close()
    button('mem-next').onclick = button('mem-dismiss').onclick = () => article.close()
    button('mem-pause').onclick = () => this.toggle()
    button('mem-skip').onclick = () => this.skip()
    article.onclose = () => this.end()
    atlas.onclose = () => host.run()
    const inspection = (
      dialog: HTMLDialogElement,
      open: string,
      close: string,
      id: 'ship' | 'car' | 'munsu',
      view: 'yard' | 'pony' | 'venue',
    ) => {
      button(open).onclick = () => {
        if (this.shot?.id !== id || !article.open) return
        $('app').dataset.feature = view
        dialog.showModal()
        this.world[view].mount(dialog)
      }
      button(close).onclick = () => dialog.close()
      dialog.onclose = () => {
        this.world[view].unmount()
        $('app').dataset.feature = id
        this.paint(performance.now(), false)
        button(open).focus()
      }
    }
    inspection(yard, 'mem-open-yard', 'yard-close', 'ship', 'yard')
    inspection(pony, 'mem-open-car', 'pony-close', 'car', 'pony')
    button('mem-open-flight').onclick = () => {
      if (this.shot?.id !== 'petro' || !article.open || flight.open) return
      showFlight(flight, () => {
        this.paint(performance.now(), false)
        button('mem-open-flight').focus()
      })
    }
    inspection(venue, 'mem-open-venue', 'mem-close-venue', 'munsu', 'venue')
    button('mem-close-mask').onclick = () => study.close()
    study.onclose = () => {
      this.world.study.unmount()
      delete $('app').dataset.feature
      this.invalidate()
      this.paint(performance.now(), false)
      this.openMap()
      atlas.querySelector<HTMLButtonElement>('[data-replay="mask"]')?.focus()
    }
    atlas.onkeydown = (e) => {
      if (e.code === 'KeyM' && !e.repeat) {
        e.stopPropagation()
        atlas.close()
      }
    }
    if (record.pending) this.start(record.pending)
    else this.hud()
  }
  setLook(look: Look) {
    this.world.setLook(look)
    this.invalidate()
  }
  invalidate() {
    this.last = undefined
    this.dirty = true
  }
  resize() {
    this.invalidate()
    if (yard.open) return this.world.yard.draw()
    if (pony.open) return this.world.pony.draw()
    if (flight.open) return
    if (venue.open) return this.world.venue.draw()
    if (study.open) this.world.study.draw()
    if (atlas.open) this.map.paint(this.path)
    if (this.reading) this.paint(performance.now(), false)
  }
  private hud() {
    const r = this.record
    const dest = goal(r)
    const gold = countGold(r),
      silk = countSilk(r)
    const guidance = this.host.guidance
    $('district').textContent = has(r, 'base') ? districtAt(this.pose) : '삼산·여천매립장'
    $('site').textContent = '금화 ' + gold + '/9  ·  오방색 ' + silk + '/5'
    if (dest !== this.lastTarget || !this.last) {
      portrait.src = dest ? stamp(dest).toDataURL() : this.portrait
      this.lastTarget = dest
    }
    $('mem-aim').hidden = !dest
    this.path = dest ? route(this.pose, dest) : []
    const next = this.path[1]
    const metres = this.path.reduce((d, q, j) => (j ? d + distance(q, this.path[j - 1]) : d), 0)
    $('mission-title').textContent = dest
      ? names[dest] + '  ·  ' + Math.round(metres) + 'm'
      : '메모리얼가든 완성'
    if (next)
      $('mem-aim').querySelector('svg')!.style.rotate = bearing(this.pose, next) - this.pose.yaw + 'rad'
    if (!dest) guidance.show('complete', '지도에서 정원과 처용무를 다시 보세요')
    else if (dest === 'base') guidance.show('start', '첫 금화로 정원의 길을 열어 보세요')
    else if (!isGold(dest)) guidance.show('silk', '탈 문양 다섯 빛깔을 모아 처용무를 여세요')
    else guidance.show('grow', '지도에서 다음 금화를 고를 수 있어요')
    this.map.paint(this.path, mini)
  }
  aim() {
    if (this.busy || !goal(this.record)) return
    this.host.controls.stop()
    faceNext(this.record)
    if (this.host.controls.lens.set(1)) this.host.zoomed()
    this.host.schedule()
  }
  openMap() {
    if (this.busy) return
    this.host.stop()
    this.map.options()
    atlas.showModal()
    this.map.paint(this.path)
  }
  private select(id: Feature | Mark | 'mask') {
    if (id === 'mask') {
      if (!canDance(this.record)) return
      atlas.close()
      $('app').dataset.feature = 'mask'
      study.showModal()
      this.world.study.mount(study)
      return
    }
    const r = this.record
    if (id === 'dance' || id === 'finish') {
      if (id === 'dance' ? !canDance(r) : !restored(r)) return
      atlas.close()
      this.start(id, true)
    } else if (available(r, id)) {
      r.target = id
      atlas.close()
      faceNext(r)
      this.host.controls.lens.set(1)
      this.host.zoomed()
      this.host.schedule()
      this.invalidate()
    } else if (isGold(id) && has(r, id)) {
      atlas.close()
      this.start(id, true)
      this.skip()
    }
  }
  private start(id: Feature, again = false) {
    this.host.controls.stop()
    this.playingAgain = again
    this.shot = { id, t: 0 }
    this.age = 0
    this.paused = false
    this.dirty = true
    this.last = undefined
    $('app').dataset.feature = id
    $('mem-film').hidden = false
    $('toast').hidden = true
    $('mem-kicker').textContent =
      id === 'dance'
        ? '바다의 섬 · 오방색'
        : id === 'finish'
          ? '메모리얼가든 · 금화 9개'
          : id === 'ship'
            ? themes[id] + ' · 조선'
            : themes[id]
    $('mem-title').textContent =
      id === 'dance'
        ? '달빛 아래 처용무'
        : id === 'finish'
          ? '우리가 피운 정원'
          : id === 'base'
            ? '삼산·여천의 새봄'
            : id === 'ship'
              ? '말뫼의 눈물'
              : names[id]
    $('mem-caption').textContent = ''
    $('mem-time').style.transform = 'scaleX(0)'
    this.pauseButton()
    if (id === 'finish') this.host.sound.chime()
    this.host.run()
  }
  private pauseButton() {
    const btn = button('mem-pause')
    btn.replaceChildren(icon(this.paused ? 'play' : 'pause'))
    btn.setAttribute('aria-label', this.paused ? '재생' : '일시 정지')
  }
  toggle() {
    if (!this.watching) return
    this.paused = !this.paused
    this.host.sound.pause(this.paused)
    this.dirty = true
    this.pauseButton()
  }
  hold() {
    if (this.watching) this.host.sound.pause(true)
    this.dirty = true
  }
  resume() {
    this.host.sound.pause(this.watching && this.paused)
  }
  skip() {
    if (!this.shot || this.reading) return
    const { id } = this.shot
    this.host.sound.pause(false)
    this.host.sound.endRiver()
    this.reading = true
    this.host.stop()
    $('mem-film').hidden = true
    this.shot = { id, t: 1, reading: true }
    this.paint(performance.now(), false)
    const r = this.record
    const dance = id === 'dance',
      finish = id === 'finish'
    $<HTMLImageElement>('mem-badge').src = finish ? this.portrait : stamp(dance ? 'red' : id).toDataURL()
    $('mem-category').textContent = dance
      ? '처용의 오방색 · 5/5'
      : finish
        ? '메모리얼가든 · 9/9'
        : themes[id] + ' · ' + names[id]
    $('mem-headline').textContent = dance
      ? '다섯 방위에서 모인 춤'
      : finish
        ? '내 꽃이 다시 피었어요'
        : stories[id].title
    $('mem-body').textContent = dance
      ? '동쪽의 청색, 남쪽의 적색, 가운데의 황색, 서쪽의 백색, 북쪽의 흑색. 다섯 무용수가 처용의 붉은 탈을 쓰고 나쁜 기운을 물리치며 평안을 기원해요.'
      : finish
        ? '태화강에서 찾은 꽃이 이제 메모리얼가든에도 피었어요. 땅을 돌보고, 울산을 일군 세 산업과 내일을 그린 다섯 풍경을 모두 모았어요.'
        : stories[id].story
    $('mem-after').textContent = dance
      ? '울산에 전해지는 처용 설화와 처용무에서 영감을 받은 창작 공연이에요. 지도에서 다시 볼 수 있어요.'
      : finish
        ? canDance(r)
          ? '정원과 섬의 공연을 모두 열었어요. 지도에서 다시 만나 보세요.'
          : '아직 섬에서 들려올 이야기가 남았어요. 지도에서 오방색 코인을 찾아보세요.'
        : stories[id].garden
    button('mem-next').replaceChildren(
      !this.playingAgain && !finish && !dance && restored(r) ? '완성된 정원 보기' : '산책 계속하기',
      icon('arrow'),
    )
    article.classList.toggle('object-story', id !== 'base' && !dance && !finish)
    button('mem-open-yard').hidden = id !== 'ship'
    button('mem-open-car').hidden = id !== 'car'
    button('mem-open-flight').hidden = id !== 'petro'
    button('mem-open-venue').hidden = id !== 'munsu'
    article.showModal()
    article.querySelector('.mem-prose')!.scrollTop = 0
  }
  private end() {
    this.reading = false
    this.shot = undefined
    delete $('app').dataset.feature
    if (!this.playingAgain) {
      const next = acknowledge(this.record)
      if (next) {
        void this.host.save()
        this.start(next)
        return
      }
      faceNext(this.record)
      void this.host.save()
    }
    this.invalidate()
    this.host.run()
  }
  private paint(t: number, low: boolean, idle = false) {
    this.world.render(this.record, t * 0.001, this.host.controls.lens.value, this.path, this.shot, low, idle)
    this.dirty = false
    this.lastFrame = t
  }
  private movie(now: number, dt: number) {
    const shot = this.shot!
    if (this.paused && !this.dirty) return
    if (!this.paused && !this.dirty) this.age += Math.min(0.36, dt)
    const id = shot.id
    if (reduced.matches && id !== 'dance' && !this.playingAgain) this.age = duration(id)
    shot.t = this.age / duration(id)
    if (shot.t >= 1) return this.skip()
    $('mem-time').style.transform = 'scaleX(' + shot.t + ')'
    const caption =
      id === 'ship'
        ? shot.t < 0.51
          ? '2002년, 스웨덴 말뫼에서 울산으로'
          : '땅 위에서 배를 짓는 시대를 열었어요'
        : id === 'dance'
          ? this.age < 3.94
            ? '다섯 빛깔이 섬으로 모여요'
            : this.age < 13
              ? ''
              : '한데 어울려 평안을 기원해요'
          : id === 'base'
            ? '물길을 따라 산책로와 물빛극장이 열려요'
            : id === 'finish'
              ? shot.t < 0.55
                ? '울산의 아홉 이야기가 모였어요'
                : '처음 색칠한 꽃을 기억하나요?'
              : ''
    if ($('mem-caption').textContent !== caption) $('mem-caption').textContent = caption
    if (id === 'dance' && !this.paused) this.host.sound.accompany(Math.floor(this.age / step), playBeat)
    this.paint(now, this.slowFrames >= 2 && !this.paused)
  }
  tick(now: number, dt: number) {
    if (dt > 0.064) this.slowFrames = Math.min(6, this.slowFrames + 1)
    else if (dt > 0 && dt < 0.027 && now - this.lastFrame < 25)
      this.slowFrames = Math.max(0, this.slowFrames - 0.09)
    if (this.shot) return this.movie(now, dt)
    this.host.guidance.tick(dt)
    this.host.controls.update(this.pose, dt, false, walkable)
    const id = gather(this.record)
    if (id) {
      void this.host.save()
      this.host.sound.coin()
      if (this.record.pending) {
        this.start(this.record.pending)
        return this.movie(now, 0)
      }
      if (!isGold(id)) {
        const total = countSilk(this.record)
        toast(directions[id] + '의 ' + names[id] + '  ·  ' + total + '/5', 1850)
      }
    }
    const old = this.last,
      q = this.pose
    const moved = !old || q.x !== old.x || q.z !== old.z || old.yaw !== q.yaw || old.pitch !== q.pitch
    const low = this.slowFrames >= 2
    if (moved || id) {
      if (old) this.host.schedule()
      this.hud()
      this.draft = low && !!old
      this.paint(now, this.draft)
      this.last = { ...q }
    } else if (now - this.lastFrame > (this.draft ? 145 : low ? 96 : 38)) {
      this.paint(now, false, low && !this.draft)
      this.draft = false
    }
  }
  dispose() {
    this.host.controls.stop()
    this.world.dispose()
    this.map.dispose()
    this.host.sound.pause(false)
    $('app').classList.remove('memorial')
    delete $('app').dataset.feature
    $('mem-aim').hidden = $('mem-film').hidden = true
    $('view').setAttribute('aria-label', '태화강국가정원 1인칭 시점')
    portrait.src = this.portrait
    portrait.alt = '내 꽃'
    button('mission').title = '산책 수첩 열기'
    button('mission').setAttribute('aria-controls', 'journal')
    for (const id of ['mem-aim', 'mem-back', 'mem-hide', 'mem-next', 'mem-dismiss', 'mem-pause', 'mem-skip'])
      button(id).onclick = null
    button('mem-open-yard').onclick = button('yard-close').onclick = yard.onclose = null
    button('mem-open-car').onclick = button('pony-close').onclick = pony.onclose = null
    button('mem-open-flight').onclick = null
    button('mem-open-venue').onclick = button('mem-close-venue').onclick = venue.onclose = null
    button('mem-close-mask').onclick = null
    study.onclose = article.onclose = atlas.onclose = atlas.onkeydown = null
  }
}
