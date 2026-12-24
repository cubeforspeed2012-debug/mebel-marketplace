/*
 * Минимальный служебный работник. Он нужен браузеру, чтобы считать сайт
 * приложением и предложить установку. Кэш держим маленький и осторожный:
 * страницы всегда берём из сети, чтобы человек не увидел вчерашний каталог,
 * а из кэша отдаём только когда сети нет совсем.
 */

const CACHE = 'mebel-v2'
const OFFLINE_FALLBACK = '/'

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(OFFLINE_FALLBACK)))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

/* Личные страницы на телефоне не храним: после выхода их не должно остаться */
const PRIVATE = /^\/(admin|dashboard|profile|account|favorites|auth|welcome|tg)(\/|$)/

/*
 * Сервер бывает занят и отвечает 503, а через мгновение уже свободен.
 * Раньше человек видел пустой экран и обновлял сам — теперь повторяем за него.
 */
async function load(request) {
  let response = await fetch(request.clone())
  for (const wait of [250, 700]) {
    if (response.status !== 503) break
    await new Promise((done) => setTimeout(done, wait))
    response = await fetch(request.clone())
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Трогаем только обычные GET-запросы за своими страницами. Файлы сборки
  // и картинки браузер хранит сам, посредник их только задерживал бы.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (/^\/(_next|textures|furniture)\//.test(url.pathname)) return

  event.respondWith(
    load(request)
      .then((response) => {
        if (request.mode === 'navigate' && response.ok && !PRIVATE.test(url.pathname)) {
          const copy = response.clone()
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)))
        }
        return response
      })
      .catch(async () => {
        const cached = await caches.match(request)
        if (cached) return cached
        if (request.mode === 'navigate') return (await caches.match(OFFLINE_FALLBACK)) ?? Response.error()
        return Response.error()
      }),
  )
})
