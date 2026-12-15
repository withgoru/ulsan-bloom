import { Drawing } from './drawing.ts'
import { random } from './world.ts'

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as T
export const button = (id: string) => $<HTMLButtonElement>(id)
let timeout: number
export function toast(message: string, duration = 3100) {
  clearTimeout(timeout)
  $('toast').textContent = message
  $('toast').hidden = false
  timeout = window.setTimeout(() => ($('toast').hidden = true), duration)
}

export function confirmDialog(title: string, body: string, action: string) {
  const dialog = $<HTMLDialogElement>('confirm')
  $('question').textContent = title
  $('explain').textContent = body
  $('yes').textContent = action
  $('yes').onclick = () => dialog.close('yes')
  $('cancel').onclick = () => dialog.close('no')
  dialog.returnValue = ''
  dialog.showModal()
  return new Promise<boolean>((resolve) =>
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true }),
  )
}

export function petals() {
  const rand = random(713)
  for (let i = 0; i < 17; i++) {
    const el = document.createElement('i')
    el.style.cssText = `--x:${rand() * 105}%;--s:${0.9 + rand() * 1.8}vmin;--d:${10 + rand() * 11}s;--t:${-rand() * 20}s;opacity:${0.52 + rand() * 0.43}`
    $('petals').append(el)
  }
}

export function editor() {
  const colors = [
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
  ]
  const art = $<HTMLCanvasElement>('art'),
    custom = $<HTMLInputElement>('custom')
  const drawing = new Drawing(art, refresh)
  const weights = $<HTMLInputElement>('weight')
  const tip = $('brush-tip')
  const buttons = colors.map(([name, tone]) => {
    const chip = document.createElement('button')
    chip.className = 'swatch'
    chip.title = name
    chip.setAttribute('aria-label', name)
    chip.style.background = tone
    chip.onclick = () => {
      drawing.color = tone
      drawing.erase = false
      refresh()
    }
    custom.parentElement!.before(chip)
    return chip
  })
  function refresh() {
    const selected = colors.findIndex(([, color]) => color === drawing.color)
    buttons.forEach((el, i) => el.setAttribute('aria-pressed', String(i === selected)))
    custom.parentElement!.classList.toggle('selected', selected === -1)
    button('brush').setAttribute('aria-pressed', String(!drawing.erase))
    button('erase').setAttribute('aria-pressed', String(drawing.erase))
    button('undo').disabled = !drawing.canUndo
    button('redo').disabled = !drawing.canRedo
    $('stroke-value').textContent = String(drawing.size)
    tip.style.background = drawing.erase ? 'white' : drawing.color
  }
  custom.oninput = () => {
    drawing.color = custom.value
    drawing.erase = false
    refresh()
  }
  $('brush').onclick = () => {
    drawing.erase = false
    refresh()
  }
  $('erase').onclick = () => {
    drawing.erase = true
    refresh()
  }
  weights.oninput = () => {
    drawing.size = Number(weights.value)
    refresh()
  }
  $('undo').onclick = () => drawing.undo()
  $('redo').onclick = () => drawing.undo(true)
  $('clear').onclick = () => drawing.clear()
  art.onpointermove = (e) => {
    if (e.pointerType !== 'mouse') return
    const b = art.getBoundingClientRect()
    tip.style.width = tip.style.height = (drawing.size * b.width) / art.width + 'px'
    tip.style.left = e.clientX - b.left + 'px'
    tip.style.top = e.clientY - b.top + 'px'
    tip.hidden = false
  }
  art.onpointerleave = () => (tip.hidden = true)
  refresh()
  return drawing
}
