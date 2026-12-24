'use client'

import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export type TabItem = {
  href: string
  label: string
  icon?: (active: boolean) => React.ReactNode
  /** Цифра на значке: новые заказы, мастерские на проверке */
  badge?: number
}

// На сервере useLayoutEffect ругается — подменяем на обычный эффект
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * Навигация: кромка у активного раздела не перепрыгивает, а перетекает —
 * передний край уходит вперёд, задний отстаёт, кромка на лету растягивается.
 *
 * Важно: капсула едет сразу по нажатию, не дожидаясь загрузки страницы.
 * Иначе меню «залипает» на секунду и кажется, что оно тормозит.
 */
export function LiquidTabs({
  items,
  activeIndex,
  variant = 'bar',
  tight = false,
}: {
  items: TabItem[]
  activeIndex: number
  variant?: 'bar' | 'inline'
  /** Кнопок больше четырёх — ужимаем подписи, чтобы влезли на телефоне */
  tight?: boolean
}) {
  const listRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const previous = useRef<DOMRect | null>(null)
  const firstRender = useRef(true)

  // Куда пользователь нажал прямо сейчас — до того, как страница успела смениться
  const [optimistic, setOptimistic] = useState<number | null>(null)
  const shown = optimistic ?? activeIndex

  // Страница догрузилась — снимаем опережающую подсветку
  useEffect(() => {
    if (optimistic !== null && optimistic === activeIndex) setOptimistic(null)
  }, [activeIndex, optimistic])

  useIsomorphicLayoutEffect(() => {
    const list = listRef.current
    const pill = pillRef.current
    const target = itemRefs.current[shown]

    if (!list || !pill || !target || shown < 0) {
      if (pill) pill.style.opacity = '0'
      return
    }

    const listBox = list.getBoundingClientRect()
    const box = target.getBoundingClientRect()

    pill.style.opacity = '1'
    pill.style.left = `${box.left - listBox.left}px`
    pill.style.width = `${box.width}px`
    // Внизу экрана — полоска по верхнему краю, в шапке — подложка на всю кнопку
    pill.style.top = variant === 'bar' ? '0px' : `${box.top - listBox.top}px`
    pill.style.height = variant === 'bar' ? '4px' : `${box.height}px`

    const from = previous.current
    previous.current = box

    // Первый показ — просто встаём на место, без перелёта
    if (!from || firstRender.current) {
      firstRender.current = false
      return
    }

    const dx = from.left - box.left
    if (Math.abs(dx) < 1) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Чем длиннее прыжок, тем сильнее растяжение — но в разумных пределах
    const stretch = 1 + Math.min(Math.abs(dx) / 220, 0.3)
    const startScale = from.width / box.width

    pill.animate(
      [
        { transform: `translateX(${dx}px) scaleX(${startScale})` },
        { transform: `translateX(${dx * 0.42}px) scaleX(${stretch})`, offset: 0.45 },
        { transform: 'translateX(0) scaleX(1)' },
      ],
      {
        duration: reduced ? 1 : 420,
        easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
        fill: 'none',
      },
    )
  }, [shown, items.length, variant])

  const bar = variant === 'bar'

  return (
    <div
      ref={listRef}
      className={`relative flex ${bar ? 'w-full items-center' : 'items-center gap-1'}`}
    >
      {/* Капсула живёт под содержимым и перетекает между разделами */}
      <span
        ref={pillRef}
        aria-hidden
        className={`pointer-events-none absolute left-0 top-0 opacity-0 ${
          bar ? 'bg-accent' : 'rounded-xl bg-accent-soft'
        }`}
        style={{ transformOrigin: 'center', willChange: 'transform' }}
      />

      {items.map((item, index) => {
        const active = index === shown

        return (
          <Link
            key={item.href + item.label}
            href={item.href}
            /*
             * Раньше здесь стояло prefetch — браузер заранее собирал все
             * соседние разделы. Выглядело быстро, но один клик по меню
             * поднимал на сервере полтора десятка страниц, и каждая заново
             * спрашивала у Supabase, кто вошёл. Бесплатный тариф от такого
             * напора замолкал, и вошедшего выкидывало на регистрацию.
             *
             * Капсула и так уезжает сразу по нажатию, не дожидаясь загрузки,
             * поэтому на глаз переход остался таким же быстрым.
             */
            prefetch={false}
            onClick={() => setOptimistic(index)}
            ref={(el) => {
              itemRefs.current[index] = el
            }}
            aria-current={active ? 'page' : undefined}
            className={
              bar
                ? `press relative z-10 flex min-w-0 flex-1 flex-col items-center gap-1 pb-2 pt-2.5 font-semibold transition-colors duration-200 ${
                    tight ? 'px-0.5 text-[0.625rem]' : 'px-1 text-[0.6875rem]'
                  } ${active ? 'text-accent' : 'text-text-muted'}`
                : `relative z-10 rounded-xl px-4 py-2 text-sm transition-colors duration-200 ${
                    active ? 'font-semibold text-accent' : 'text-text-muted hover:text-text'
                  }`
            }
          >
            {item.icon && (
              <span className="relative">
                {item.icon(active)}
                {item.badge ? (
                  <span
                    className="absolute -right-2 -top-1 min-w-[1.05rem] rounded-full px-1 text-center text-[0.5625rem] font-semibold leading-[1.05rem] bg-accent text-white"
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                ) : null}
              </span>
            )}
            <span className="max-w-full truncate">{item.label}</span>
          </Link>
        )
      })}
    </div>
  )
}
