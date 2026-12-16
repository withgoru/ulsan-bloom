const locations = {
  arch: '십리대밭교',
  pavilion: '만회정',
  bamboo: '십리대숲',
  milky: '은하수 다리',
  tower: '태화강 전망대',
  terrace: '전망대 옥상',
}
const looks = [
  ['plain', '햇살 정원', '밝은 연두색과 파란 강물, 둥근 나무를 살린 화풍입니다.'],
  ['film', '강변 필름', '기본 화풍입니다. 아치와 도심이 물에 비치고, 잎 사이로 빛이 들어옵니다.'],
  ['ink', '수묵 담채', '처마와 대나무를 가는 먹선으로 두르고 종이결에 옅은 색을 얹었습니다.'],
]
const get = (id) => document.getElementById(id)
const large = get('large')
const gallery = get('gallery')
// Include the play links when the game and the comparison are served together.
const path = location.pathname.replace(/index\.html$/, '')
const garden = path.endsWith('/verification/looks/')
  ? '../../quests/'
  : path.endsWith('/docs/evidence/looks/') && /^https?:$/.test(location.protocol)
    ? '../../../'
    : undefined
let shot = 'arch',
  pair = [0, 1]
function setPressed(container, index) {
  Array.from(container.children).forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)))
}
function compare() {
  const [a, b] = pair
  for (const [i, img, label] of [
    [a, 'before', 'left'],
    [b, 'after', 'right'],
  ]) {
    get(img).src = shot + '-' + looks[i][0] + '.webp'
    get(label).textContent = looks[i][1]
    get(img).alt = locations[shot] + ' · ' + looks[i][1]
  }
  get('split').setAttribute('aria-label', looks[a][1] + '과 ' + looks[b][1] + '의 경계')
  get('split').value = 50
  slide()
}
function slide() {
  const x = get('split').value
  get('viewer').style.setProperty('--pos', x + '%')
  get('split').setAttribute(
    'aria-valuetext',
    looks[pair[0]][1] + ' ' + x + '%, ' + looks[pair[1]][1] + ' ' + (100 - x) + '%',
  )
}
function select() {
  const id = location.hash.slice(1)
  shot = Object.hasOwn(locations, id) ? id : 'arch'
  setPressed(get('locations'), Object.keys(locations).indexOf(shot))
  get('chosen').textContent = locations[shot]
  for (const [i, img] of gallery.querySelectorAll('img').entries()) {
    img.src = shot + '-' + looks[i][0] + '.webp'
    img.alt = locations[shot] + ' · ' + looks[i][1] + ' 확대'
  }
  compare()
}
function control(target, name, click) {
  const el = document.createElement('button')
  el.textContent = name
  el.onclick = click
  target.append(el)
  return el
}
for (const [id, title] of Object.entries(locations)) {
  control(get('locations'), title, () => {
    location.hash = id
  })
}
for (const [i, [id, title, text]] of looks.entries()) {
  const card = document.createElement('article')
  const img = new Image()
  const frame = control(card, '', () => {
    const zoom = large.querySelector('img')
    zoom.src = img.src
    zoom.alt = img.alt.replace(' 확대', '')
    large.showModal()
  })
  frame.className = 'frame'
  frame.append(img)
  const heading = document.createElement('div')
  heading.className = 'title'
  heading.innerHTML =
    '<span class="number">0' +
    (i + 1) +
    '</span><h3>' +
    title +
    '</h3>' +
    (i === 1 ? '<small>추천</small>' : '')
  const caption = document.createElement('p')
  caption.textContent = text
  card.append(heading, caption)
  if (garden) {
    const link = document.createElement('a')
    link.href = garden + '?look=' + id
    link.textContent = title + (i === 2 ? '로' : '으로') + ' 산책하기 ↗'
    card.append(link)
  }
  gallery.append(card)
}
const labels = ['햇살 · 필름', '햇살 · 담채', '필름 · 담채']
for (const [i, indices] of [
  [0, 1],
  [0, 2],
  [1, 2],
].entries()) {
  control(get('pairs'), labels[i], () => {
    pair = indices
    setPressed(get('pairs'), i)
    compare()
  })
}
get('split').oninput = slide
large.onclick = () => large.close()
window.addEventListener('hashchange', select)
setPressed(get('pairs'), 0)
select()
