// Runtime and the offline evidence recorder share this clock, including the
// duration, camera moves and transitions.
export const films = {
  stars: { title: '별을 따라 헤엄치는 고래', place: '태화강 전망대', duration: 18 },
  stone: { title: '바위에 남은 기억', place: '삼호지구 강변', duration: 23 },
} as const
export type Film = keyof typeof films

export function subtitle(kind: Film, t: number) {
  if (kind === 'stars') return ''
  if (t < 3.8) return '은화 여덟 개가 모여, 강물이 움직입니다.'
  if (t > 4.4 && t < 7.55) return '은화에 새긴 여덟 가지 형상을 찾아보세요.'
  if (t > 12.9 && t < 17.5) return '바위는 긴 세월 비바람을 맞으며 닳아갑니다.'
  if (t > 18.2) return '새김이 사라지면 어떤 이야기를 잃게 될까요?'
  return ''
}
