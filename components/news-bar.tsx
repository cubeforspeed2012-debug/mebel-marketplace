'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useSyncExternalStore } from 'react'
import { useDict } from '@/components/locale-provider'

const SEEN_KEY = 'mebel-news-seen'
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function seenId(): number {
  try {
    return Number(localStorage.getItem(SEEN_KEY) ?? 0)
  } catch {
    return 0
  }
}

function markSeen(id: number) {
  try {
    if (seenId() < id) localStorage.setItem(SEEN_KEY, String(id))
  } catch {
    // Хранилище закрыто настройками — полоса покажется ещё раз
  }
  listeners.forEach((listener) => listener())
}

/**
 * Полоса «есть новость» под шапкой. Висит, пока человек не открыл новость
 * или не закрыл полосу. Прочитанное помним на самом телефоне: так это
 * работает и у гостя без аккаунта.
 */
export function NewsBar({ id, title }: { id: number; title: string }) {
  const dict = useDict()
  const pathname = usePathname()
  // На сервере считаем прочитанной: полоса не мигнёт у того, кто её уже закрыл
  const seen = useSyncExternalStore(subscribe, seenId, () => id)
  const onNews = pathname.startsWith('/news')

  useEffect(() => {
    if (onNews) markSeen(id)
  }, [onNews, id])

  if (onNews || seen >= id) return null

  return (
    <div className="bg-oak text-oak-ink">
      <div className="mx-auto flex max-w-6xl items-center gap-3 pl-4 pr-1.5">
        <Link href="/news" prefetch={false} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-sm">
          <span className="truncate font-semibold">{title}</span>
          <span className="shrink-0 underline underline-offset-4">{dict.news.read}</span>
        </Link>
        <button
          type="button"
          onClick={() => markSeen(id)}
          aria-label={dict.news.close}
          className="press flex size-11 shrink-0 items-center justify-center"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden>
            <path d="M5 5l14 14M19 5 5 19" />
          </svg>
        </button>
      </div>
    </div>
  )
}
