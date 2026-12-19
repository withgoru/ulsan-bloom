// Keep the movie available on machines without WebGL. Use the same dialog
// and controls as the game's petrochemical coin, without opening a save.
import html from '../../../index.html?raw'
import { mountIcons } from '../../../src/icons.ts'
import { showFlight } from '../../../src/memorial/flight.ts'
import '../../../src/flight.css'

const template = document.createElement('template')
template.innerHTML = html
const panel = template.content.querySelector('#mem-flight')
document.body.append(panel)
mountIcons()

export function watch() {
  if (panel.open) return
  showFlight(panel, () => {
    if (location.hash === '#night') history.replaceState(null, '', location.pathname + location.search)
  })
}
