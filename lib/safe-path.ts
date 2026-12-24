/**
 * Куда вести человека после входа.
 *
 * Адрес «next» приходит из ссылки, а ссылку может прислать кто угодно:
 * top-mebel.uz/auth?next=https://чужой-сайт. Человек видит наш домен, входит —
 * и оказывается на поддельной странице, где у него «ещё раз» спросят пароль.
 * Поэтому пускаем только по своим страницам, всё остальное меняем на запасную.
 */
export function safePath(next: unknown, fallback = '/dashboard'): string {
  if (typeof next !== 'string' || !next.startsWith('/')) return fallback

  try {
    // Разбираем так же, как браузер: «//сайт», «/\сайт» и переводы строк
    // он понимает как чужой адрес, и простая проверка на «/» их пропустит.
    const base = 'https://mebel.invalid'
    const url = new URL(next, base)
    if (url.origin !== base) return fallback
    const path = url.pathname + url.search + url.hash
    return path.startsWith('//') ? fallback : path
  } catch {
    return fallback
  }
}
