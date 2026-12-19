// The shipyard and the Pony display borrow the walking canvas. Capture all
// gestures on the top dialog so a pinch never moves the walker behind it.
interface Orbit {
  turn: (dx: number, dy: number) => void
  reset: () => void
  zoom: (k: number) => void
  scale: () => number
  redraw: () => void
}

export function inspect(panel: HTMLElement, signal: AbortSignal, controls: Orbit) {
  const { turn, zoom, reset, scale, redraw } = controls
  const id = panel.id.replace('mem-', '')
  const drag = panel.querySelector<HTMLElement>('.model-drag')!
  const hidden = (value: boolean) => {
    panel.classList.toggle('clear-view', value)
    if (value) drag.focus()
    else panel.querySelector<HTMLButtonElement>('#' + id + '-clean')!.focus()
    redraw()
  }
  const click = (name: string, fn: () => void) =>
    panel.querySelector<HTMLButtonElement>('#' + id + '-' + name)!.addEventListener('click', fn, { signal })
  click('plus', () => zoom(scale() + 0.2))
  click('minus', () => zoom(scale() - 0.2))
  click('fit', () => reset())
  click('clean', () => hidden(true))
  const fingers = new Map<number, { x: number; y: number }>()
  const gap = () => {
    const [a, b] = Array.from(fingers.values())
    return Math.hypot(b.x - a.x, b.y - a.y)
  }
  let moving = false
  drag.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || fingers.size >= 2) return
      drag.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      moving = fingers.size > 1
    },
    { signal },
  )
  drag.addEventListener(
    'pointermove',
    (e) => {
      const p = fingers.get(e.pointerId)
      if (!p || !drag.hasPointerCapture(e.pointerId)) return
      const dx = p.x - e.clientX,
        dy = e.clientY - p.y
      if (!moving && Math.abs(dx) + Math.abs(dy) < 3) return
      moving = true
      const before = fingers.size === 2 ? gap() : 0
      p.x = e.clientX
      p.y = e.clientY
      if (before > 0) {
        zoom((scale() * gap()) / before)
      } else turn((dx * 4.04) / drag.clientWidth, (dy * 1.67) / drag.clientHeight)
    },
    { signal },
  )
  drag.addEventListener(
    'pointerup',
    (e) => {
      if (panel.classList.contains('clear-view') && !moving && fingers.has(e.pointerId)) hidden(false)
    },
    { signal },
  )
  drag.addEventListener('lostpointercapture', (e) => fingers.delete(e.pointerId), { signal })
  drag.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(scale() - Math.sign(e.deltaY) * 0.2)
    },
    { passive: false, signal },
  )
  panel.addEventListener(
    'keydown',
    (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (panel.classList.contains('clear-view') && ['Escape', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        hidden(false)
        return
      }
      if (e.key === '0') reset()
      if (e.key === '+' || e.key === '=') zoom(scale() + 0.2)
      if (e.key === '-') zoom(scale() - 0.2)
      if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        turn(
          e.key === 'ArrowLeft' ? -0.105 : e.key === 'ArrowRight' ? 0.105 : 0,
          e.key === 'ArrowUp' ? 0.084 : e.key === 'ArrowDown' ? -0.084 : 0,
        )
      }
    },
    { signal },
  )
}
