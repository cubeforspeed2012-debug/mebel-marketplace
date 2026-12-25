'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { LiquidTabs, type TabItem } from '@/components/liquid-tabs'
import { useDict } from '@/components/locale-provider'

/* Иконки одной толщины — набор должен читаться как один комплект */

function IconHome(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-[21px]" fill={active ? 'currentColor' : 'none'}
         strokeWidth={1.8} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 10.5 12 3.5l9 7V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
    </svg>
  )
}

function IconSearch(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" strokeWidth={active ? 2.4 : 1.8}
         stroke="currentColor" strokeLinecap="round" aria-hidden>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </svg>
  )
}

function IconMasters(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" strokeWidth={active ? 2.4 : 1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19.5c0-3.2 2.7-5.2 6-5.2s6 2 6 5.2" />
      <path d="M16.5 6.2a3 3 0 0 1 0 5.6M18 19.5c0-2.3-.9-4-2.4-5" />
    </svg>
  )
}

function IconWorks(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" strokeWidth={active ? 2.4 : 1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3.5 9.5 12 4l8.5 5.5v9L12 20l-8.5-1.5v-9Z" />
      <path d="M3.5 9.5 12 13l8.5-3.5M12 13v7" />
    </svg>
  )
}

function IconPanel(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" strokeWidth={active ? 2.4 : 1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v8.5h8.5" />
    </svg>
  )
}

function IconProfile(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" strokeWidth={active ? 2.4 : 1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20c0-3.6 3.3-6 7.5-6s7.5 2.4 7.5 6" />
    </svg>
  )
}

type TabKey =
  | 'home'
  | 'catalog'
  | 'masters'
  | 'profile'
  | 'overview'
  | 'orders'
  | 'portfolio'
  | 'approvals'
  | 'support'
  | 'favorites'

type Tab = Omit<TabItem, 'label'> & { key: TabKey; match: (path: string) => boolean }

function IconHeart(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-[21px]" fill={active ? 'currentColor' : 'none'}
         strokeWidth={1.8} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 20s-7.5-4.7-7.5-9.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 3C19.5 15.3 12 20 12 20Z" />
    </svg>
  )
}

function IconChart(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" strokeWidth={active ? 2.4 : 1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 19.5h16" />
      <path d="M7 16v-5M12 16V7M17 16v-3" />
    </svg>
  )
}

function IconOrders(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" strokeWidth={active ? 2.4 : 1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4" y="3.5" width="16" height="17" rx="2.5" />
      <path d="M8 9h8M8 13h8M8 17h4" />
    </svg>
  )
}

function IconCheck(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" strokeWidth={active ? 2.6 : 2}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 12.5 9.5 18 20 6.5" />
    </svg>
  )
}

function IconChat(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" strokeWidth={active ? 2.4 : 1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 5.5h16v11h-9L6.5 20v-3.5H4v-11Z" />
      <path d="M8 9.5h8M8 12.5h5" />
    </svg>
  )
}

const HOME: Tab = { href: '/', key: 'home', icon: IconHome, match: (p) => p === '/' }
const CATALOG: Tab = {
  href: '/catalog',
  key: 'catalog',
  icon: IconSearch,
  match: (p) => p.startsWith('/catalog') || p.startsWith('/product'),
}
const MASTERS: Tab = {
  href: '/companies',
  key: 'masters',
  icon: IconMasters,
  match: (p) => p.startsWith('/companies') || p.startsWith('/company'),
}
const FAVORITES: Tab = {
  href: '/favorites',
  key: 'favorites',
  icon: IconHeart,
  match: (p) => p.startsWith('/favorites'),
}
const PROFILE: Tab = {
  href: '/profile',
  key: 'profile',
  icon: IconProfile,
  match: (p) => p.startsWith('/profile') || p.startsWith('/account') || p.startsWith('/auth'),
}

/*
 * У каждого своё меню, и в нём только то, чем он пользуется каждый день.
 * Гость и покупатель смотрят и ищут. Мастер работает: заказы, портфолио,
 * цифры. Администратор разбирает очередь и следит за площадкой.
 */
const SETS: Record<'guest' | 'buyer' | 'seller' | 'admin', Tab[]> = {
  guest: [HOME, CATALOG, FAVORITES, PROFILE],
  buyer: [HOME, CATALOG, FAVORITES, PROFILE],
  /*
   * У мастера пять кнопок: каталог посмотреть чужие работы, а дальше его
   * дело. Приподнятого «+» тут нет — он перекрыл бы среднюю кнопку,
   * а добавить работу можно прямо в разделе «Работы».
   */
  seller: [
    CATALOG,
    { href: '/dashboard', key: 'overview', icon: IconChart, match: (p) => p === '/dashboard' || p.startsWith('/dashboard/clients') || p.startsWith('/dashboard/promotion') },
    { href: '/dashboard/orders', key: 'orders', icon: IconOrders, match: (p) => p.startsWith('/dashboard/orders') },
    { href: '/dashboard/products', key: 'portfolio', icon: IconWorks, match: (p) => p.startsWith('/dashboard/products') },
    PROFILE,
  ],
  admin: [
    { href: '/admin', key: 'overview', icon: IconPanel, match: (p) => p === '/admin' || p.startsWith('/admin/company') || p.startsWith('/admin/users') || p.startsWith('/admin/news') },
    { href: '/admin/approvals', key: 'approvals', icon: IconCheck, match: (p) => p.startsWith('/admin/approvals') },
    // «Аккаунты» остались вкладкой в самой панели: туда заходят редко, а люди ждут ответа каждый день
    { href: '/admin/support', key: 'support', icon: IconChat, match: (p) => p.startsWith('/admin/support') },
    CATALOG,
    { ...PROFILE, match: (p) => p.startsWith('/profile') || p.startsWith('/account') || p.startsWith('/dashboard') },
  ],
}

/**
 * Нижнее меню — одно и то же на телефоне и на компьютере: столешница у края экрана,
 * кромка, которая переезжает к открытому разделу, и приподнятая кнопка главного действия посередине.
 * Оно есть на каждой странице, поэтому выход из любого раздела всегда рядом.
 */
export function TabBar({
  role = 'guest',
  newOrders = 0,
  pending = 0,
  openTickets = 0,
}: {
  role?: 'guest' | 'buyer' | 'seller' | 'admin'
  /** Новые заказы мастера */
  newOrders?: number
  /** Мастерские, ждущие решения администратора */
  pending?: number
  /** Люди, ждущие ответа администратора */
  openTickets?: number
}) {
  const dict = useDict()
  const pathname = usePathname()
  useSearchParams() // держим компонент в Suspense-границе вместе с навигацией

  // На ознакомительной странице человек ещё не внутри приложения, и меню
  // спорит с кнопками «Войти» и «Стать мастером». Внутри Telegram у окна
  // своя навигация, наша вторая только мешает.
  if (pathname.startsWith('/about') || pathname.startsWith('/tg')) return null

  const tabs = SETS[role]
  const activeIndex = tabs.findIndex((tab) => tab.match(pathname))

  // Цифры на значках — чтобы не заходить в раздел просто «посмотреть, нет ли нового»
  const badges: Partial<Record<TabKey, number>> = { orders: newOrders, approvals: pending, support: openTickets }

  // Приподнятый «+» помещается только когда кнопок четыре: иначе он
  // встанет прямо поверх средней, и по ней нельзя будет попасть
  const canAdd = (role === 'seller' || role === 'admin') && tabs.length <= 4
  const tight = tabs.length > 4

  return (
    <nav
      aria-label={dict.nav.home}
      className="dock fixed inset-x-0 bottom-0 z-50 flex justify-center pb-[env(safe-area-inset-bottom)]"
    >
      <div className="relative w-full max-w-lg px-1">
        <LiquidTabs
          items={tabs.map((tab) => ({
            ...tab,
            label: dict.nav[tab.key],
            badge: badges[tab.key],
          }))}
          activeIndex={activeIndex}
          tight={tight}
        />

        {/* Главное действие — приподнятая кнопка по центру */}
        {canAdd && (
        <Link
          href="/dashboard/products/new"
          aria-label={dict.nav.add}
          className="press absolute -top-7 left-1/2 flex size-14 -translate-x-1/2 items-center justify-center rounded-2xl bg-accent text-white transition-colors duration-200 hover:bg-accent-deep"
        >
          <svg viewBox="0 0 24 24" className="size-7" fill="none" strokeWidth={2.2}
               stroke="currentColor" strokeLinecap="round" aria-hidden>
            <path d="M12 5v14M5 12h14" />
          </svg>
        </Link>
        )}
      </div>
    </nav>
  )
}
