/**
 * Вход в сайт на Cloudflare: память готовых страниц для гостей.
 *
 * На бесплатном тарифе Cloudflare даёт запросу считанные миллисекунды
 * процессора, а собрать страницу каталога стоит дороже. Каждый четвёртый
 * заход срывался с ошибкой 1102: человек видел пустой экран. Гостям страница
 * нужна одна и та же, поэтому собираем её один раз и дальше отдаём готовой —
 * это почти ничего не стоит и быстрее, чем ходить в базу.
 *
 * Вошедших (есть кука sb-…) память не касается совсем: у них свои имена,
 * заявки и сердечки, и чужому человеку такая страница попасть не должна.
 */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore: файл появляется после сборки OpenNext
import { default as site } from './.open-next/worker.js'
import { PREFETCH_HEADER } from './lib/prefetch'
import { visitorTagFrom } from './lib/visitor-tag'

type Ctx = { waitUntil(promise: Promise<unknown>): void }
type Env = {
  CF_VERSION_METADATA?: { id: string }
  NEXT_PUBLIC_SUPABASE_URL?: string
  NEXT_PUBLIC_SUPABASE_ANON_KEY?: string
}

/** Столько страница считается свежей */
const FRESH_MS = 60_000
/**
 * Столько отдаём прошлую версию, пока в фоне собирается новая. Старую увидит
 * только первый зашедший после перерыва, следующий — уже новую.
 */
const KEEP_MS = 6 * 60 * 60_000

const PAGES = /^\/(?:$|(?:catalog|companies|about|news|terms|privacy)$|(?:product|company)\/[^/]+$)/
/** Здесь мастер и администратор меняют то, что видят гости */
const EDITORS = /^\/(?:admin|dashboard|profile|welcome)(?:\/|$)/
/** Метки рекламы: на страницу не влияют, а ссылку делают «новой» для каждого */
const AD_PARAMS = /^(?:utm_.+|fbclid|gclid|yclid|igsh|igshid)$/
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|lighthouse/i

/** Внутренние заголовки Next: от них зависит, какой кусок страницы вернётся */
const ROUTER_HEADERS = [
  'rsc',
  'next-router-state-tree',
  'next-router-prefetch',
  'next-router-segment-prefetch',
  'next-hmr-refresh',
]
const PASS_HEADERS = [
  ...ROUTER_HEADERS,
  'next-url',
  'accept',
  'accept-language',
  'user-agent',
  'host',
  'cf-connecting-ip',
  'x-forwarded-proto',
]

const STORED_AT = 'x-stored-at'
const NO_STORE = 'private, no-cache, no-store, max-age=0, must-revalidate'

const pages = () => (caches as unknown as { default: Cache }).default
const refreshing = new Set<string>()

async function sha(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Отметка «мастер или администратор только что что-то поменял» */
const changedKey = (url: URL) => `${url.origin}/__pages/changed`

/**
 * Запрос гостя без всего лишнего. Собираем страницу именно по нему:
 * тогда в общую память не попадёт ничего, что прислал конкретный человек.
 */
function guestRequest(request: Request, url: URL) {
  const cookie = request.headers.get('cookie') ?? ''
  const lang = /(?:^|;\s*)lang=uz(?:;|$)/.test(cookie) ? 'uz' : 'ru'
  const theme = /(?:^|;\s*)theme=dark(?:;|$)/.test(cookie) ? 'dark' : 'light'

  const clean = new URL(url)
  for (const name of [...clean.searchParams.keys()]) {
    if (AD_PARAMS.test(name)) clean.searchParams.delete(name)
  }

  const headers = new Headers({ cookie: `lang=${lang}; theme=${theme}` })
  for (const name of PASS_HEADERS) {
    const value = request.headers.get(name)
    if (value !== null) headers.set(name, value)
  }

  return { lang, theme, clean, request: new Request(clean, { headers }) }
}

/**
 * Просмотр засчитываем и тогда, когда страница пришла из памяти: мастер
 * смотрит в эти цифры. Повторы одного человека за день отсеивает база.
 */
async function countView(url: URL, request: Request, env: Env) {
  const [, kind, raw] = url.pathname.split('/')
  const base = env.NEXT_PUBLIC_SUPABASE_URL
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if ((kind !== 'product' && kind !== 'company') || !base || !key) return

  const headers = { apikey: key, 'content-type': 'application/json' }
  let id = /^\d+$/.test(raw) ? Number(raw) : null
  if (id === null && kind === 'company') {
    const slug = encodeURIComponent(decodeURIComponent(raw))
    const found = await fetch(`${base}/rest/v1/companies?select=id&slug=eq.${slug}`, { headers })
    id = ((await found.json()) as { id: number }[])[0]?.id ?? null
  }
  if (id === null) return

  await fetch(`${base}/rest/v1/rpc/bump_views`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ p_kind: kind, p_id: id, p_visitor: await visitorTagFrom(request.headers) }),
  })
}

function store(key: string, response: Response) {
  const headers = new Headers(response.headers)
  headers.set('cache-control', `public, max-age=${KEEP_MS / 1000}`)
  headers.set(STORED_AT, String(Date.now()))
  headers.delete('vary')
  return pages().put(key, new Response(response.body, { status: 200, headers }))
}

const canStore = (response: Response) =>
  response.status === 200 &&
  !response.headers.has('set-cookie') &&
  /^text\/(?:html|x-component)/.test(response.headers.get('content-type') ?? '')

const worker = {
  async fetch(request: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(request.url)
    const signedIn = /(?:^|;\s*)sb-/.test(request.headers.get('cookie') ?? '')

    // Не знаем номера сборки — не запоминаем: устаревшая страница хуже медленной
    const canRemember = Boolean(process.env.OPEN_NEXT_BUILD_ID) && PAGES.test(url.pathname)
    if (request.method !== 'GET' || signedIn || !canRemember) {
      const prefetch = request.method === 'GET' && request.headers.has('next-router-prefetch')
      const marked = new Headers(request.headers)
      if (prefetch) marked.set(PREFETCH_HEADER, '1')
      else marked.delete(PREFETCH_HEADER)

      const response: Response = await site.fetch(new Request(request, { headers: marked }), env, ctx)
      // Одобрили мастерскую, сменили цену — гости должны увидеть это сразу
      if (request.method === 'POST' && signedIn && response.status < 400 && EDITORS.test(url.pathname)) {
        const mark = new Response(String(Date.now()), {
          headers: { 'cache-control': `public, max-age=${KEEP_MS / 1000}` },
        })
        ctx.waitUntil(pages().put(changedKey(url), mark).catch(() => {}))
      }
      return response
    }

    const guest = guestRequest(request, url)
    const search = new URLSearchParams(guest.clean.searchParams)
    search.delete('_rsc')
    const hash = await sha(
      JSON.stringify([
        // Новая выкладка — новая память: старая страница просила бы удалённые файлы
        process.env.OPEN_NEXT_BUILD_ID,
        env.CF_VERSION_METADATA?.id,
        url.pathname,
        search.toString(),
        guest.lang,
        guest.theme,
        BOTS.test(request.headers.get('user-agent') ?? ''),
        ...ROUTER_HEADERS.map((name) => request.headers.get(name)),
      ]),
    )
    const key = `${url.origin}/__pages/${hash}`

    // Память недоступна — просто собираем страницу, как раньше
    const [hit, changed] = await Promise.all([
      pages().match(key),
      pages().match(changedKey(url)).then((r) => r?.text()),
    ]).catch(() => [undefined, undefined] as const)

    const storedAt = Number(hit?.headers.get(STORED_AT) ?? 0)
    if (hit && storedAt > Number(changed ?? 0)) {
      if (Date.now() - storedAt > FRESH_MS && !refreshing.has(key)) {
        refreshing.add(key)
        ctx.waitUntil(
          (site.fetch(guest.request, env, ctx) as Promise<Response>)
            .then((fresh) => (canStore(fresh) ? store(key, fresh) : undefined))
            .catch(() => {})
            .finally(() => refreshing.delete(key)),
        )
      }
      if (!request.headers.has('next-router-prefetch')) {
        ctx.waitUntil(countView(url, request, env).catch(() => {}))
      }
      const headers = new Headers(hit.headers)
      headers.set('cache-control', NO_STORE)
      headers.delete(STORED_AT)
      headers.set('x-page-memory', 'hit')
      return new Response(hit.body, { status: 200, headers })
    }

    const response: Response = await site.fetch(guest.request, env, ctx)
    if (!canStore(response) || !response.body) return response

    const [forGuest, forMemory] = response.body.tee()
    ctx.waitUntil(store(key, new Response(forMemory, response)).catch(() => {}))
    return new Response(forGuest, response)
  },
}

export default worker
