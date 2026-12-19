import { icon } from '../icons.ts'
import film from './flight/ulsan-night.mp4?url'
import skyline from './flight/skyline.webp'
import pipes from './flight/pipes.webp'
import harbour from './flight/harbour.webp'

const stills = [skyline, pipes, harbour]
const notes = [
  '산 아래 공장마다 켜진 작업등 사이로\n차량의 붉은 불빛이 지나갑니다.',
  '분별탑 곁의 철골 사이로\n배관과 작업 계단이 이어집니다.',
  '부두에서 고도를 높이면\n울산항 수면에 비친 불빛이 펼쳐집니다.',
]
const clock = (seconds: number) => '0:' + String(Math.floor(seconds)).padStart(2, '0')

/** The coin story stays open underneath the flight. The player never writes
 * quest progress and releases all media and input handlers on close. */
export function showFlight(panel: HTMLDialogElement, done: () => void) {
  const find = <T extends HTMLElement>(name: string) => panel.querySelector<T>('#flight-' + name)!
  const movie = find<HTMLVideoElement>('video')
  const still = find<HTMLImageElement>('still')
  const message = find('message')
  const seek = find<HTMLInputElement>('seek')
  const time = find('clock')
  const play = find<HTMLButtonElement>('play')
  const fit = find('fit')
  const clean = find('clean')
  const chapters = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-flight]'))
  const controller = new AbortController()
  const { signal } = controller
  let selected = -1

  function controls(label: string, symbol: 'pause' | 'play' | 'redo') {
    play.replaceChildren(icon(symbol))
    play.setAttribute('aria-label', label)
    play.title = label
  }

  function position(t: number) {
    const duration = Number(seek.max)
    seek.value = String(t)
    seek.style.setProperty('--progress', (100 * t) / duration + '%')
    time.textContent = clock(t) + ' / ' + clock(duration)
    seek.setAttribute('aria-valuetext', time.textContent)
    let index = 0
    chapters.forEach((btn, i) => {
      if (t >= Number(btn.dataset.flight)) index = i
    })
    if (index === selected) return
    selected = index
    chapters.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === selected)))
    still.src = stills[index]
    still.alt = chapters[index].textContent!.trim()
    panel.style.setProperty('--night', 'url("' + stills[index] + '")')
    find('note').textContent = notes[index]
  }

  function clearView(value: boolean) {
    panel.classList.toggle('clean', value)
    if (value) panel.focus()
    else clean.focus()
  }

  function unavailable() {
    if (signal.aborted) return
    panel.classList.remove('clean')
    movie.hidden = true
    still.hidden = false
    seek.disabled = true
    play.disabled = false
    controls('다시 불러오기', 'redo')
    message.textContent = '영상을 불러오지 못했어요. 아래에서 장면 사진을 고를 수 있어요.'
  }

  async function start() {
    try {
      await movie.play()
    } catch (error) {
      if (signal.aborted) return
      if (!(error instanceof DOMException)) return unavailable()
      if (error.name === 'NotSupportedError') unavailable()
      // A browser in power saving mode may require a second tap to play.
      if (error.name === 'NotAllowedError' && !movie.error) controls('재생', 'play')
    }
  }

  function load() {
    play.disabled = seek.disabled = true
    message.textContent = '야경 영상을 불러오고 있어요.'
    controls('재생', 'play')
    // Keep play() in the tap gesture. A normal same-origin URL lets WebKit
    // reopen this film reliably and ask the worker for just the seek range.
    movie.muted = true
    movie.preload = 'auto'
    movie.poster = still.src
    movie.src = film
    void start()
  }

  chapters.forEach((btn, i) => {
    btn.querySelector('img')!.src = stills[i]
    btn.addEventListener(
      'click',
      () => {
        const t = Number(btn.dataset.flight)
        if (!seek.disabled) {
          const ended = movie.ended
          movie.currentTime = t
          if (ended) void start()
        }
        position(t)
      },
      { signal },
    )
  })

  movie.addEventListener(
    'loadedmetadata',
    () => {
      if (!Number.isFinite(movie.duration) || movie.duration <= 0) return unavailable()
      message.textContent = ''
      seek.max = String(movie.duration)
      if (Number(seek.value) > 0) movie.currentTime = Number(seek.value)
      play.disabled = seek.disabled = false
      movie.hidden = false
      still.hidden = true
      if (document.hidden) movie.pause()
    },
    { signal },
  )
  movie.addEventListener('error', unavailable, { signal })
  // Some media engines dispatch pause after error. Preserve the retry
  // action and selected still until a fresh source has actually loaded.
  function playbackChanged() {
    if (movie.hidden || movie.ended) return
    if (movie.paused) controls('재생', 'play')
    else controls('일시 정지', 'pause')
  }
  movie.addEventListener('playing', playbackChanged, { signal })
  movie.addEventListener('pause', playbackChanged, { signal })
  movie.addEventListener(
    'ended',
    () => {
      if (movie.hidden) return
      panel.classList.remove('clean')
      controls('다시 재생', 'redo')
    },
    { signal },
  )
  movie.addEventListener(
    'timeupdate',
    () => {
      if (!movie.hidden) position(movie.currentTime)
    },
    { signal },
  )
  seek.addEventListener(
    'input',
    () => {
      movie.currentTime = Number(seek.value)
      position(movie.currentTime)
    },
    { signal },
  )
  play.addEventListener(
    'click',
    () => {
      if (movie.hidden) load()
      else if (movie.paused) {
        if (movie.currentTime >= movie.duration) movie.currentTime = 0
        void start()
      } else movie.pause()
    },
    { signal },
  )
  fit.addEventListener(
    'click',
    () => {
      fit.setAttribute('aria-pressed', String(panel.classList.toggle('cover')))
    },
    { signal },
  )
  clean.addEventListener('click', () => clearView(true), { signal })
  panel.querySelector('.flight-stage')!.addEventListener(
    'click',
    () => {
      clearView(!panel.classList.contains('clean'))
    },
    { signal },
  )
  find('close').addEventListener('click', () => panel.close(), { signal })
  panel.addEventListener(
    'keydown',
    (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (panel.classList.contains('clean') && ['Escape', 'Enter', 'Tab'].includes(e.key)) {
        e.preventDefault()
        clearView(false)
      } else if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        if (!e.repeat) play.click()
      }
    },
    { signal },
  )
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        movie.pause()
        panel.classList.remove('clean')
      }
    },
    { signal },
  )
  panel.addEventListener(
    'close',
    () => {
      controller.abort()
      movie.pause()
      movie.removeAttribute('src')
      movie.removeAttribute('poster')
      movie.load()
      done()
    },
    { once: true },
  )
  panel.classList.remove('cover', 'clean')
  fit.setAttribute('aria-pressed', 'false')
  movie.hidden = true
  still.hidden = false
  position(0)
  panel.showModal()
  // Space pauses the movie immediately, without activating the close button.
  panel.focus()
  load()
}
