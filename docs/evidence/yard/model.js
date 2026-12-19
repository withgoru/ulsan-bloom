import { Scene, WebGLRenderer } from 'three'
import html from '../../../index.html?raw'
import { mountIcons } from '../../../src/icons.ts'
import { Structure } from '../../../src/scene/structure.ts'
import { shipyard } from '../../../src/memorial/yard/drydock.ts'
import { YardVisit } from '../../../src/memorial/yard/visit.ts'
import { sedan } from '../../../src/memorial/motor.ts'
import { PonyVisit } from '../../../src/memorial/pony/visit.ts'
import '../../../src/yard.css'

export function createViewer() {
  // The same dialogs and renderer as the game, without opening a saved walk.
  const template = document.createElement('template')
  template.innerHTML = html
  const renderer = new WebGLRenderer()
  const canvas = renderer.domElement
  canvas.id = 'model'
  canvas.hidden = true
  document.body.append(canvas)
  let active
  const draw = () => active?.view.draw()
  const resize = new ResizeObserver(draw)
  canvas.addEventListener('webglcontextrestored', draw)
  function display(id, build, Viewer) {
    const panel = template.content.querySelector('#mem-' + id)
    const body = new Structure()
    build(body)
    body.show(new Scene(), { x: 0, z: 0 }, 0, 0)
    const view = new Viewer(renderer, body.root)
    document.body.append(panel)
    mountIcons()
    panel.querySelector('#' + id + '-close').addEventListener('click', () => panel.close())
    panel.addEventListener('close', () => {
      if (active?.panel !== panel || panel.open) return
      // A close event can arrive after navigation to another exhibit.
      if (location.hash === '#' + active.stop) {
        history.replaceState(null, '', location.pathname + location.search)
      }
      resize.disconnect()
      view.unmount()
      active = undefined
      canvas.hidden = true
    })
    return { panel, view }
  }
  let car, yard
  return (stop) => {
    const isCar = stop === 'pony' || stop === 'grille'
    const next = isCar ? (car ??= display('pony', sedan, PonyVisit)) : (yard ??= display('yard', shipyard, YardVisit))
    if (active && active !== next) {
      active.view.unmount()
      active.panel.close()
    }
    active = next
    active.stop = stop
    const { panel, view } = next
    canvas.hidden = false
    if (!panel.open) panel.showModal()
    try {
      view.mount(panel)
      resize.observe(canvas)
      if (isCar && stop === 'grille') panel.querySelector('[data-pony="grille"]').click()
      if (!isCar && stop !== 'lng') {
        panel.querySelector('[data-yard="' + (stop === 'section' ? 'deck' : stop) + '"]').click()
        if (stop === 'section') panel.querySelector('#yard-cut').click()
      }
      panel.querySelector('.model-drag').focus()
    } catch (error) {
      panel.close()
      throw error
    }
  }
}
