import Link from 'next/link'
import { Suspense } from 'react'
import { signOut } from '@/app/auth/actions'
import { requireAdmin } from '@/lib/session'
import { AdminNotice } from './notice'
import { AdminRail, AdminTabs } from './admin-shell'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase } = await requireAdmin()

  // Что ждёт решения: цифры нужны и в ленте, и в полосе разделов на телефоне
  const [companies, products, tickets] = await Promise.all([
    supabase.from('companies').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('support_tickets').select('id', { count: 'exact', head: true }).eq('status', 'open'),
  ])
  const waiting = {
    '/admin/approvals': (companies.count ?? 0) + (products.count ?? 0),
    '/admin/support': tickets.count ?? 0,
  }

  const today = new Date().toLocaleDateString('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    // Сервер живёт по Гринвичу: без этого после полуночи тут был вчерашний день
    timeZone: 'Asia/Tashkent',
  })

  return (
    <div className="min-h-screen px-4 py-5 sm:p-5">
      <div className="mx-auto flex max-w-[1400px] gap-4">
        <Suspense fallback={<div className="hidden w-[68px] shrink-0 rounded-3xl bg-paper lg:block" />}>
          <AdminRail waiting={waiting} />
        </Suspense>

        <div className="min-w-0 flex-1">
          {/* Верхняя строка: дата, выход, профиль */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm text-text-muted">Сегодня, {today}</div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/"
                className="press rounded-xl bg-sand px-4 py-2 text-sm text-text transition-colors hover:bg-accent-soft"
              >
                На сайт
              </Link>
              <Link
                href="/dashboard"
                className="press rounded-xl bg-sand px-4 py-2 text-sm text-text transition-colors hover:bg-accent-soft"
              >
                Кабинет мастера
              </Link>
              <form action={signOut}>
                <button
                  type="submit"
                  className="press rounded-xl bg-sand px-4 py-2 text-sm text-text-muted transition-colors hover:bg-accent-soft hover:text-text"
                >
                  Выйти
                </button>
              </form>
            </div>
          </div>

          <Suspense fallback={null}>
            <AdminTabs waiting={waiting} />
            <AdminNotice />
          </Suspense>

          {children}
        </div>
      </div>
    </div>
  )
}
