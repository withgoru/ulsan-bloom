import { Drawing, renderFlower } from './drawing.ts'
import { templates, palette, blank } from './templates.ts'
import { icon } from './icons.ts'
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
  const drawing = new Drawing($<HTMLCanvasElement>('art'), refresh)
  const select = $<HTMLSelectElement>('template-select')
  const choices = templates.map((t) => {
    const choice = document.createElement('button')
    const thumb = document.createElement('canvas')
    thumb.width = thumb.height = 144
    thumb.setAttribute('aria-hidden', 'true')
    renderFlower(thumb.getContext('2d')!, { ...blank(t), fills: t.areas.map((area) => area.example) })
    const caption = document.createElement('span')
    caption.textContent = t.name
    choice.append(thumb, caption)
    choice.title = t.name
    choice.setAttribute('aria-label', t.name)
    choice.dataset.template = t.id
    choice.onclick = () => drawing.choose(t)
    $('templates').append(choice)
    select.add(new Option(t.name, t.id))
    return choice
  })
  select.onchange = () => drawing.choose(templates[select.selectedIndex])
  let target = 0
  let other = 3
  const swatches = palette.map(([name, color], i) => {
    const chip = document.createElement('button')
    chip.className = 'swatch'
    chip.title = name
    chip.setAttribute('aria-label', name)
    chip.style.background = color
    chip.style.color = [3, 4, 6, 9, 12].includes(i) ? '#183c32' : 'white'
    chip.append(icon('check'))
    chip.onclick = () => {
      const [a, b] = drawing.color
      if (b === undefined) drawing.color = [i]
      else {
        // Selecting the opposite endpoint swaps the two. Both stay usable.
        if (target === 0) drawing.color = [i, b === i ? a : b]
        else drawing.color = [a === i ? b : a, i]
        target = 1
      }
      drawing.erase = false
      refresh()
    }
    button('erase').before(chip)
    return chip
  })
  const pressed = (el: HTMLElement, on: boolean) => el.setAttribute('aria-pressed', String(on))
  function refresh() {
    const { template, fills } = drawing.flower
    select.value = template
    choices.forEach((el) => pressed(el, el.dataset.template === template))
    $('flower-name').textContent = templates[select.selectedIndex].name
    const count = fills.filter(Boolean).length
    // Dismiss the empty-design hint on the first fill.
    if (count && $('app').dataset.screen === 'editor') $('toast').hidden = true
    $('fill-count').textContent = count + ' / ' + fills.length
    const [a, b] = drawing.color
    const gradient = b !== undefined
    if (!gradient) target = 0
    pressed(button('solid'), !gradient)
    pressed(button('gradient'), gradient)
    pressed(button('erase'), drawing.erase)
    const sample = $('sample')
    const name = gradient ? palette[a][0] + ' → ' + palette[b][0] : palette[a][0]
    sample.style.background = gradient
      ? 'linear-gradient(90deg,' + palette[a][1] + ',' + palette[b][1] + ')'
      : palette[a][1]
    sample.setAttribute('aria-label', '선택한 색 · ' + name)
    sample.title = name
    $('endpoints').hidden = !gradient
    if (gradient) {
      for (const [index, id] of ['color-a', 'color-b'].entries()) {
        const el = button(id)
        const [label, hex] = palette[index === 0 ? a : b]
        el.querySelector('i')!.style.background = hex
        el.title = (index === 0 ? '첫 색 · ' : '끝 색 · ') + label
        el.setAttribute('aria-label', el.title)
        pressed(el, target === index && !drawing.erase)
      }
    }
    swatches.forEach((el, i) => pressed(el, !drawing.erase && i === drawing.color[target]))
    button('undo').disabled = !drawing.canUndo
    button('redo').disabled = !drawing.canRedo
    button('clear').disabled = !count
    button('fill-empty').disabled = count === fills.length
  }
  button('solid').onclick = () => {
    other = drawing.color[1] ?? other
    drawing.color = [drawing.color[0]]
    drawing.erase = false
    refresh()
  }
  button('gradient').onclick = () => {
    const [a, b] = drawing.color
    drawing.color = [a, b ?? (a === other ? (a === 3 ? 0 : 3) : other)]
    target = 0
    drawing.erase = false
    refresh()
  }
  function endpoint(index: number) {
    target = index
    drawing.erase = false
    refresh()
  }
  button('color-a').onclick = () => endpoint(0)
  button('color-b').onclick = () => endpoint(1)
  button('swap').onclick = () => {
    const [a, b] = drawing.color
    if (b !== undefined) drawing.color = [b, a]
    endpoint(target)
  }
  button('erase').onclick = () => {
    drawing.erase = !drawing.erase
    refresh()
  }
  button('undo').onclick = () => drawing.undo()
  button('redo').onclick = () => drawing.undo(true)
  button('clear').onclick = () => drawing.clear()
  button('fill-empty').onclick = () => drawing.fillEmpty()
  refresh()
  return drawing
}
