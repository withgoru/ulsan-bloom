import { films, subtitle, type Film } from './films.ts'
import { icon } from './icons.ts'
import type { Garden } from './scene/index.ts'
import type { Sound } from './sound.ts'
import { $, button } from './ui.ts'

export class Cinema {
  readonly kind: Film
  private seconds = 0
  private sound: Sound
  private paused = false
  private dirty = true
  private lastPaint = -1
  private slowFrames = 0

  constructor(kind: Film, sound: Sound) {
    this.kind = kind
    this.sound = sound
    $('app').dataset.cinema = kind
    $('film-title').textContent = films[kind].title
    $('film-location').textContent = films[kind].place
    $('cinema').hidden = false
    $('subtitle').textContent = ''
    $('reward').hidden = $('toast').hidden = true
    this.updateControls()
  }
  private updateControls() {
    const btn = button('pause-film')
    btn.replaceChildren(icon(this.paused ? 'play' : 'pause'))
    btn.setAttribute('aria-label', this.paused ? '재생' : '일시 정지')
    $('cinema').classList.toggle('paused', this.paused)
  }
  toggle() {
    this.paused = !this.paused
    this.dirty = true
    this.sound.pause(this.paused)
    this.updateControls()
  }
  hold() {
    this.sound.pause(true)
    this.dirty = true
  }
  resume() {
    this.sound.pause(this.paused)
  }
  tick(garden: Garden, dt: number, compact: boolean) {
    const { duration } = films[this.kind]
    // The initial frame may compile a new shader. Don't count that time
    // against the audience or advance a hidden scene.
    if (!this.paused) this.seconds += Math.max(0, dt)
    const t = this.seconds
    if (t >= duration) return true
    if (!this.dirty && (this.paused || t - this.lastPaint < 0.016)) return false
    // A pending film can start on page load, before the garden has measured
    // frame time. Avoid paying for a full-size shader on every slow frame.
    if (!this.paused && dt > 0 && this.slowFrames < 2) this.slowFrames = dt > 0.065 ? this.slowFrames + 1 : 0
    garden.renderFilm(this.kind, t, (compact || this.slowFrames >= 2) && !this.paused)
    this.lastPaint = t
    this.dirty = false
    const text = subtitle(this.kind, t)
    if ($('subtitle').textContent !== text) $('subtitle').textContent = text
    const time = String(Math.floor(t)).padStart(2, '0')
    $('film-time').textContent = '0:' + time + ' / 0:' + duration
    $('film-progress').style.transform = 'scaleX(' + t / duration + ')'
    $('cinema').style.setProperty('--credit', String(Math.min(1, Math.max(0, (4.28 - t) * 1.25))))
    $('cinema').style.setProperty('--fade', String(Math.max(0, 1 - t * 2.3, 1 - (duration - t) * 2.1)))
    if (!this.paused) this.sound.river(t, this.kind)
    return false
  }
  end(garden: Garden) {
    this.sound.endRiver()
    this.sound.pause(false)
    garden.finishFilm()
    $('cinema').hidden = true
    delete $('app').dataset.cinema
  }
}
