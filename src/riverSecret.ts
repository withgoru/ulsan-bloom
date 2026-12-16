import { $, button } from './ui.ts'

const answer = 'BLUE'

// The keyboard and the on-screen letter tiles go through the same check.
// Only the lookout routes input here. There is no global cheat buffer.
export class RiverSecret {
  readonly panel = $<HTMLDialogElement>('cipher')
  private letters = ''
  private onSolve: () => void
  private tiles = Array.from(answer, () => document.createElement('span'))

  constructor(onSolve: () => void) {
    this.onSolve = onSolve
    $('letters').append(...this.tiles)
    for (const letter of 'ULREBA') {
      const key = document.createElement('button')
      key.textContent = letter
      key.onclick = () => this.type(letter)
      $('code-keys').append(key)
    }
    button('close-cipher').onclick = () => this.panel.close()
  }
  reset() {
    this.letters = ''
  }
  open() {
    this.reset()
    this.paint()
    this.panel.showModal()
  }
  private paint() {
    this.tiles.forEach((el, i) => {
      el.textContent = this.letters[i] || ''
    })
    $('riddle-hint').textContent =
      this.letters.length === answer.length
        ? '다른 색을 떠올려 보세요. 누르면 다시 시작해요.'
        : '영어 네 글자를 차례로 눌러보세요.'
  }
  key(e: KeyboardEvent) {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    if (this.panel.open && e.code === 'Backspace') {
      this.letters = this.letters.slice(0, -1)
      this.paint()
    } else if (/^Key[A-Z]$/.test(e.code)) {
      this.type(e.code.slice(3))
    }
  }
  private type(letter: string) {
    if (this.panel.open && this.letters.length === answer.length) this.reset()
    this.letters = (this.letters + letter).slice(-answer.length)
    if (this.letters === answer) {
      this.reset()
      this.panel.close()
      this.onSolve()
    } else if (this.panel.open) this.paint()
  }
}
