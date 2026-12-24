import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { SITE_URL } from '@/lib/constants'
import { tooManyRequests } from '@/lib/rate-limit'
import { PREFETCH_HEADER } from '@/lib/prefetch'
import { AUTH_COOKIE_OPTIONS } from './cookies'


/**
 * Тестовый адрес: перед именем воркера стоит ветка или номер версии.
 * Само служебное имя без приставки сюда не подходит и переезжает как раньше.
 */
const PREVIEW_HOST = /^[a-z0-9-]+-mebel-marketplace\.cubeforspeed2012\.workers\.dev$/

/**
 * Приводит адрес к единственному правильному.
 *
 * Сайт отвечает по нескольким именам сразу: рабочее top-mebel.uz,
 * служебное имя воркера на workers.dev и www. Браузер хранит вход
 * отдельно для каждого имени, и человек, вошедший на одном, на другом
 * оказывается гостем. Со стороны это выглядит дико: вышел — а сайт
 * пускает, вошёл — а через минуту выкинуло. На деле это просто два
 * разных хранилища.
 *
 * Отдельно это лечит вход через Google: если он возвращает человека
 * на служебный адрес, мы перенаправим ещё до разбора кода входа —
 * одноразовый код уедет вместе с адресом, и сессия ляжет куда надо.
 *
 * Локальную разработку не трогаем. Тестовые адреса веток тоже: Cloudflare
 * собирает каждую ветку отдельно, и новый вид сайта смотрят там до того,
 * как он попадёт на top-mebel.uz. С перенаправлением посмотреть было негде.
 */
function toCanonicalHost(request: NextRequest): URL | null {
  const host = request.headers.get('host') ?? ''
  if (!host || host.startsWith('localhost') || host.startsWith('127.0.0.1')) return null

  /*
   * Машины по перенаправлению не ходят. Telegram стучится к нам по адресу,
   * который мы ему когда-то назвали, и на ответ «переехало» он просто
   * разводит руками: сообщение считается недоставленным, бот молчит.
   * Люди приходят на страницы — их и переводим, а служебные входы
   * оставляем работать по любому адресу.
   */
  if (request.nextUrl.pathname.startsWith('/api/')) return null

  const target = new URL(SITE_URL).host
  if (host === target) return null

  if (PREVIEW_HOST.test(host)) return null

  const url = request.nextUrl.clone()
  url.host = target
  url.protocol = 'https:'
  url.port = ''
  return url
}

/** Ключ входа истекает в ближайшие две минуты (или уже истёк). */
function sessionExpiresSoon(request: NextRequest): boolean {
  const parts = request.cookies
    .getAll()
    .filter((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name))
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
  if (!parts.length) return false

  try {
    const raw = parts.map((c) => c.value).join('')
    const json = raw.startsWith('base64-')
      ? atob(raw.slice(7).replace(/-/g, '+').replace(/_/g, '/'))
      : raw
    const { expires_at: expiresAt } = JSON.parse(json) as { expires_at?: number }
    return !expiresAt || expiresAt * 1000 - Date.now() < 120_000
  } catch {
    return true
  }
}

/** Страницы, куда пускаем только после входа. */
const PROTECTED = ['/dashboard', '/admin', '/account']

/**
 * Продлевает сессию на каждом запросе и закрывает кабинет от неавторизованных.
 * Без этого вход «слетал» бы через час.
 */
export async function updateSession(request: NextRequest) {
  // Один сайт — один адрес. Иначе вход живёт в двух местах сразу.
  const canonical = toCanonicalHost(request)
  if (canonical) return NextResponse.redirect(canonical, 308)

  // Слишком частые запросы с одного адреса отбиваем до похода в базу.
  const blocked = await tooManyRequests(request)
  if (blocked) return blocked

  let response = NextResponse.next({ request })

  // Браузер заранее подтягивает соседние разделы, чтобы переход был
  // мгновенным: один клик по меню — и вперёд уезжает под полтора десятка
  // страниц. Продлевать сессию на каждой такой заготовке незачем — это
  // десятки лишних вопросов к Supabase на один переход, и на бесплатном
  // тарифе он от такого напора замолкает. Сессию продлит настоящий переход.
  //
  // Но если ключ входа вот-вот кончится, заготовку не делаем вовсе. Страница
  // сама попросила бы у Supabase новый ключ, а сохранить его в браузер отсюда
  // нельзя: старый уже погашен, новый потерян, и человека выкидывало бы.
  // Пустой ответ браузер понимает как «заготовки нет» и откроет раздел обычно.
  //
  // Метку ставит worker.ts: свою собственную Next прячет от этого места.
  if (request.headers.has(PREFETCH_HEADER)) {
    return sessionExpiresSoon(request) ? new NextResponse(null, { status: 204 }) : response
  }

  /*
   * Гость без куки входа: продлевать нечего, проверять некого. Отвечаем сразу,
   * не спрашивая Supabase. Это большая часть посещений — гости и Google, —
   * и на каждом из них раньше уходило время на разбор сессии. На бесплатном
   * тарифе Cloudflare даёт на запрос считанные миллисекунды, и лишняя работа
   * выливалась в ошибку 1102 вместо страницы.
   */
  const path = request.nextUrl.pathname
  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith('sb-') && c.name.includes('auth-token') && !c.name.includes('code-verifier'))

  if (!hasAuthCookie) {
    if (PROTECTED.some((prefix) => path.startsWith(prefix))) {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/auth'
      redirectUrl.search = ''
      redirectUrl.searchParams.set('next', path)
      return NextResponse.redirect(redirectUrl)
    }
    return response
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // Ключей нет — не роняем весь сайт. Каталог покажется, кабинет попросит войти.
  if (!url || !key) {
    if (PROTECTED.some((prefix) => path.startsWith(prefix))) {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/auth'
      return NextResponse.redirect(redirectUrl)
    }
    return response
  }

  /*
   * Когда продлить вход не вышло, библиотека Supabase стирает куки — и делает
   * это, даже если сервер просто ответил «слишком много запросов». Человек
   * терял вход на ровном месте. Поэтому стирание сначала придерживаем
   * и выполняем, только когда Supabase прямо сказал, что вход недействителен.
   */
  let erase: (() => void) | null = null

  const supabase = createServerClient(
    url,
    key,
    {
      cookieOptions: AUTH_COOKIE_OPTIONS,
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          const apply = () => {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
            response = NextResponse.next({ request })
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, { ...AUTH_COOKIE_OPTIONS, ...options }),
            )
          }
          if (cookiesToSet.every(({ value }) => !value)) erase = apply
          else apply()
        },
      },
    },
  )

  const { data, error } = await supabase.auth.getUser()
  const user = data.user

  const authStatus = (error as { status?: number } | null)?.status ?? 0
  const authBusy = Boolean(error) && (authStatus === 0 || authStatus === 429 || authStatus >= 500)
  if (!authBusy) (erase as (() => void) | null)?.()

  const needsAuth = PROTECTED.some((prefix) => path.startsWith(prefix))

  // Supabase молчит (занят, оборвалась сеть), а куки входа на месте —
  // человек вошёл, просто ответа сейчас нет. Выгонять его на регистрацию
  // нельзя: он решит, что аккаунт пропал, и уйдёт навсегда.
  if (needsAuth && !user && !authBusy) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth'
    url.search = ''
    url.searchParams.set('next', path)
    const redirect = NextResponse.redirect(url)
    // Недействительный вход стираем и здесь, иначе он вернётся со следующей страницей
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    return redirect
  }

  return response
}
