'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

/* Разделы управления. Один список — и для ленты слева, и для полосы на телефоне. */

const SECTIONS = [
  {
    href: '/admin',
    label: 'Сводка',
    icon: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 3.5v8.5h8.5" />
      </>
    ),
  },
  {
    href: '/admin/approvals',
    label: 'Одобрение',
    icon: (
      <>
        <path d="M4 12.5 9.5 18 20 6.5" />
      </>
    ),
  },
  {
    href: '/admin/users',
    label: 'Аккаунты',
    icon: (
      <>
        <circle cx="12" cy="8" r="3.4" />
        <path d="M5 19.5c0-3.4 3.1-5.6 7-5.6s7 2.2 7 5.6" />
      </>
    ),
  },
  {
    href: '/admin/support',
    label: 'Поддержка',
    icon: (
      <>
        <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V16H6.5A2.5 2.5 0 0 1 4 13.5v-7Z" />
      </>
    ),
  },
  {
    href: '/admin/news',
    label: 'Новости',
    icon: (
      <>
        <path d="M4 10v4h3l7 4V6l-7 4H4Z" />
        <path d="M17.5 9a4 4 0 0 1 0 6" />
      </>
    ),
  },
  {
    href: '/profile',
    label: 'Мой профиль',
    icon: (
      <>
        <circle cx="12" cy="8" r="3.6" />
        <path d="M4.5 20c0-3.6 3.3-6 7.5-6s7.5 2.4 7.5 6" />
      </>
    ),
  },
]

function useActiveSection() {
  const pathname = usePathname()
  const search = useSearchParams()

  return (href: string) => {
    if (href === '/admin') return pathname === '/admin' && search.get('status') !== 'pending'
    return pathname === href || pathname.startsWith(`${href}/`)
  }
}

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" strokeWidth={1.7}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  )
}

/** Сколько дел ждёт в разделе: адрес раздела → число */
type Waiting = Record<string, number>

/** Узкая лента слева — на компьютере она всегда на виду. */
export function AdminRail({ waiting }: { waiting: Waiting }) {
  const isActive = useActiveSection()

  return (
    <nav
      aria-label="Разделы управления"
      className="hidden w-[68px] shrink-0 flex-col items-center gap-2 rounded-3xl bg-paper py-5 lg:flex"
    >
      <Link
        href="/"
        aria-label="На сайт"
        className="mb-4"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" className="size-10" />
      </Link>

      {SECTIONS.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          title={item.label}
          aria-label={item.label}
          className={`press relative flex size-11 items-center justify-center rounded-2xl transition-colors duration-200 ${
            isActive(item.href)
              ? 'bg-accent text-white'
              : 'text-text-muted hover:bg-sand hover:text-text'
          }`}
        >
          <Icon>{item.icon}</Icon>

          {waiting[item.href] > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[0.625rem] font-semibold text-white">
              {waiting[item.href]}
            </span>
          )}
        </Link>
      ))}
    </nav>
  )
}

/**
 * Полоса разделов на телефоне. Ленты слева там нет, а в нижнем меню место
 * только на пять кнопок — до «Поддержки» с телефона было не добраться.
 */
export function AdminTabs({ waiting }: { waiting: Waiting }) {
  const isActive = useActiveSection()

  return (
    <nav
      aria-label="Разделы управления"
      className="-mx-4 mb-6 flex flex-wrap gap-x-3.5 border-b border-line px-4 sm:mx-0 sm:px-0 lg:hidden"
    >
      {SECTIONS.filter((item) => item.href.startsWith('/admin')).map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={isActive(item.href) ? 'page' : undefined}
          className={`-mb-px flex min-h-11 shrink-0 items-center gap-1.5 border-b-[3px] text-sm ${
            isActive(item.href)
              ? 'border-accent font-semibold text-text'
              : 'border-transparent text-text-muted'
          }`}
        >
          {item.label}
          {waiting[item.href] > 0 && (
            <span className="rounded-full bg-accent px-1.5 text-xs font-semibold text-white">
              {waiting[item.href]}
            </span>
          )}
        </Link>
      ))}
    </nav>
  )
}
