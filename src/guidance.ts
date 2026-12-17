import { $ } from './ui.ts'
import { lessons, stage, type Lesson } from './journey.ts'
import type { Bloom } from './storage.ts'
import type { Place } from './places.ts'

const exercise: Record<Lesson, [string, string]> = {
  walk: ['WASD나 방향키로 걸어보세요', '왼쪽 패드를 밀어 걸어보세요'],
  look: ['화면을 드래그해 둘러보세요', '오른쪽 화면을 밀어 둘러보세요'],
  map: ['M 키로 지도를 열어보세요', '오른쪽 아래 지도를 눌러보세요'],
}

// Each prompt is introduced once per walk. The large type uses the walk
// clock, so reading the map or turning the phone never costs reading time.
export class Guidance {
  private seen = new Set<string>()
  private current = ''
  private remaining = 0
  private el = $('tips')

  reset() {
    this.seen.clear()
    this.current = ''
    this.remaining = 0
  }
  show(id: string, message: string) {
    if (this.current === id && this.el.textContent === message) return
    this.current = id
    this.el.textContent = message
    this.remaining = this.seen.has(id) ? 0 : 4
    this.el.classList.toggle('introducing', this.remaining > 0)
    this.seen.add(id)
  }
  update(bloom: Bloom, touch: boolean, elevated: boolean, target?: Place, silver = false) {
    if (elevated) return this.show('roof', '강의 암호를 풀어보세요')
    if (silver) return this.show('silver', '파란 점선을 따라 은화를 찾으세요')
    switch (stage(bloom)) {
      case 'practice': {
        const key = lessons.find((k) => !bloom.quest!.practice.includes(k))!
        return this.show(key, exercise[key][touch ? 1 : 0])
      }
      case 'coins':
        if (target && bloom.quest!.coins.includes(target.id))
          return this.show('stamped', '수첩에서 다음 명소를 고르세요')
        return this.show('coins', '금빛 길을 따라 코인 4개를 모으세요')
      case 'flower':
        if (target) return this.show('detour', '지도의 내 꽃을 누르면 꽃길이 보여요')
        if (!$('face').hidden) return this.show('turn', '꽃 쪽으로 시선을 돌려보세요')
        if (!$('discover').hidden) return this.show('choose', '내가 색칠한 꽃을 눌러보세요')
        if (bloom.found && document.querySelector('.camera-actions:not([hidden]) #portal:not([hidden])'))
          return this.show('portal', '꽃 뒤의 문을 누르면 새 정원으로 가요')
        if (bloom.found && document.querySelector('.camera-actions:not([hidden])'))
          return this.show('photo', '촬영한 사진은 JPG로 저장할 수 있어요')
        return this.show('flower', '분홍빛 길을 따라 내 꽃을 찾으세요')
    }
  }
  tick(dt: number) {
    if (this.remaining <= 0) return
    this.remaining -= dt
    if (this.remaining <= 0) this.el.classList.remove('introducing')
  }
}
