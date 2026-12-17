import { Scene, WebGLRenderer } from 'three'
import html from '../../../index.html?raw'
import { mountIcons } from '../../../src/icons.ts'
import { Structure } from '../../../src/scene/structure.ts'
import { shipyard } from '../../../src/memorial/yard/drydock.ts'
import { YardVisit } from '../../../src/memorial/yard/visit.ts'
import '../../../src/yard.css'

export function createViewer() {
  // Only the shipyard dialog is inserted. The game never starts or opens its database.
  const template = document.createElement('template')
  template.innerHTML = html
  const panel = template.content.querySelector('#mem-yard')
  const renderer = new WebGLRenderer()
  const canvas = renderer.domElement
  canvas.id = 'model'
  canvas.hidden = true
  const body = new Structure()
  shipyard(body)
  body.show(new Scene(), { x: 0, z: 0 }, 0, 0)
  const view = new YardVisit(renderer, body.root)
  document.body.append(canvas, panel)
  mountIcons()

  const resize = new ResizeObserver(() => view.draw())
  canvas.addEventListener('webglcontextrestored', () => view.draw())
  panel.querySelector('#yard-close').addEventListener('click', () => panel.close())
  panel.addEventListener('close', () => {
    if (location.hash && [...document.querySelectorAll('[data-stop]')].some((el) => el.dataset.stop === location.hash.slice(1))) {
      history.replaceState(null, '', location.pathname + location.search)
    }
    resize.disconnect()
    view.unmount()
    canvas.hidden = true
  })
  return (stop) => {
    canvas.hidden = false
    panel.showModal()
    try {
      view.mount(panel)
      resize.observe(canvas)
      if (stop !== 'lng') {
        panel.querySelector('[data-yard="' + (stop === 'section' ? 'deck' : stop) + '"]').click()
        if (stop === 'section') panel.querySelector('#yard-cut').click()
      }
      panel.querySelector('.yard-drag').focus()
    } catch (error) {
      panel.close()
      throw error
    }
  }
}
