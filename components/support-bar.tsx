'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useDict } from '@/components/locale-provider'
import { SUPPORT_STORE } from '@/lib/support'

/** Чаще раза в минуту не спрашиваем, даже если человек листает быстро */
const EVERY = 60_000
let checkedAt = 0

/**
 * «Администратор ответил вам» под шапкой. Человек задал вопрос и ушёл
 * смотреть каталог — без этой полосы он бы не узнал, что ответ уже есть.
 * Спрашиваем сервер, только если разговор с администратором открыт.
 */
export function SupportBar() {
  const dict = useDict()
  const pathname = usePathname()
  const [answered, setAnswered] = useState(false)
  const inChat = pathname === '/support'

  useEffect(() => {
    if (inChat) {
      checkedAt = 0
      return
    }
    let store: { key?: string; waiting?: boolean } | null = null
    try {
      store = JSON.parse(localStorage.getItem(SUPPORT_STORE) ?? 'null')
    } catch {
      return
    }
    if (!store?.key || !store.waiting || Date.now() - checkedAt < EVERY) return
    checkedAt = Date.now()

    let alive = true
    fetch('/api/support', { method: 'POST', body: JSON.stringify({ key: store.key }) })
      .then((r) => r.json())
      .then((r: { view?: { unread?: boolean } | null }) => {
        if (alive) setAnswered(Boolean(r.view?.unread))
      })
      .catch(() => {
        // Нет связи — спросим на следующей странице
      })
    return () => {
      alive = false
    }
  }, [inChat, pathname])

  if (!answered || inChat || pathname.startsWith('/admin')) return null

  return (
    <Link href="/support" prefetch={false} onClick={() => setAnswered(false)} className="block bg-accent text-white">
      <span className="mx-auto flex min-h-11 max-w-6xl items-center gap-2 px-4 text-sm">
        <span className="font-semibold">{dict.news.supportReply}</span>
        <span className="underline underline-offset-4">{dict.news.read}</span>
      </span>
    </Link>
  )
}
