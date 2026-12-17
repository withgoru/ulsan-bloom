// Vite-only exhibit. Load the same controls, materials and camera as the game.
// The static photographs and their links also work without a WebGL context.
const message = document.querySelector('#runtime')
const stops = [...document.querySelectorAll('[data-stop]')]
let model
const hint = '드래그로 회전하고 두 손가락이나 휠로 확대하세요. 산책 기록은 바뀌지 않습니다.'

async function enter(stop) {
  message.textContent = '입체 모형을 준비하고 있습니다.'
  try {
    model ??= import('./model.js').then(({ createViewer }) => createViewer())
    const open = await model
    open(stop)
    message.textContent = hint
  } catch (error) {
    message.textContent = '입체 모형을 열 수 없습니다. 아래 게임 화면을 눌러 크게 보세요.'
    console.warn('Shipyard preview unavailable', error)
  }
}

for (const button of stops) {
  button.hidden = false
  button.addEventListener('click', () => enter(button.dataset.stop))
}
message.textContent = hint
function byLink() {
  const target = location.hash.slice(1)
  if (!stops.some((button) => button.dataset.stop === target)) return
  enter(target)
}
window.addEventListener('hashchange', byLink)
byLink()
