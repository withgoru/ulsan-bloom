export const looks = {
  plain: '햇살 정원',
  film: '강변 필름',
  ink: '수묵 담채',
}
export type Look = keyof typeof looks

export function initialLook(): Look {
  const url = new URL(location.href)
  let name = url.searchParams.get('look')
  try {
    name ??= localStorage.getItem('garden-look')
  } catch {
    /* Private browsing can disable storage. */
  }
  return name === 'ink' || name === 'film' ? name : 'plain'
}
