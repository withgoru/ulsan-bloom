import { $, button, toast } from './ui.ts'

// Chrome exposes a one-use prompt. Safari and embedded browsers need manual steps.
interface InstallPrompt extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

async function registerOffline() {
  try {
    // Restricted frames can throw even on reading navigator.serviceWorker.
    await navigator.serviceWorker?.register('./sw.js', { updateViaCache: 'none' })
  } catch {
    // Online play and IndexedDB do not depend on the offline cache.
  }
}

export function setupInstall(touch: boolean, stop: () => void) {
  const dialog = $<HTMLDialogElement>('install')
  const open = button('open-install')
  const add = button('install-app')
  const appWindow = matchMedia('(display-mode: standalone), (display-mode: fullscreen)')
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (touch && navigator.platform === 'MacIntel')
  const standalone = () => appWindow.matches || ('standalone' in navigator && navigator.standalone === true)
  let prompt: InstallPrompt | undefined
  let installed = false

  function refresh() {
    const inApp = standalone()
    const classes = document.documentElement.classList
    classes.toggle('standalone', inApp)
    classes.toggle('ios-standalone', inApp && (apple || 'standalone' in navigator))
    open.hidden = !touch || installed || inApp
    if (open.hidden && dialog.open) dialog.close()
    add.hidden = !prompt
    $('install-browser').textContent = prompt
      ? '아래 ‘홈 화면에 추가’를 누르고 설치를 확인하세요.'
      : apple
        ? 'Safari에서 이 페이지를 열고 공유 버튼을 누르세요. 안 보이면 더 보기(…)를 여세요.'
        : 'Chrome에서 이 페이지를 열고 오른쪽 위 메뉴(⋮)를 누르세요.'
    $('install-action').hidden = Boolean(prompt)
    $('install-action').textContent = apple
      ? '‘홈 화면에 추가’를 선택하세요. ‘웹 앱으로 열기’가 보이면 켜고 ‘추가’를 누르세요.'
      : '‘홈 화면에 추가’ 또는 ‘앱 설치’를 선택한 뒤 설치를 확인하세요.'
  }
  function finish() {
    if (installed) return
    installed = true
    prompt = undefined
    refresh()
    if (touch && !$('home').hidden) toast('설치가 끝나면 홈 화면에서 분홍 꽃 아이콘을 열어 주세요.', 5000)
  }

  open.onclick = () => {
    stop()
    dialog.showModal()
    dialog.scrollTop = 0
  }
  button('close-install').onclick = () => dialog.close()
  appWindow.addEventListener('change', refresh)
  window.addEventListener('pageshow', refresh)
  window.addEventListener('beforeinstallprompt', (event) => {
    if (!touch || installed || standalone()) return
    event.preventDefault()
    prompt = event as InstallPrompt
    refresh()
  })
  window.addEventListener('appinstalled', finish)
  add.onclick = async () => {
    const request = prompt
    if (!request) return
    prompt = undefined
    add.disabled = true
    try {
      await request.prompt()
      if ((await request.userChoice).outcome === 'accepted') finish()
    } catch {
      // The native prompt can expire. The manual instructions remain available.
    } finally {
      add.disabled = false
      refresh()
      if (dialog.open && add.hidden) button('close-install').focus()
    }
  }
  refresh()

  if (import.meta.env.PROD) void registerOffline()
  return dialog
}
