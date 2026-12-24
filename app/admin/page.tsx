import Link from 'next/link'
import { formatPhone, formatPrice, WORK_TYPES } from '@/lib/constants'
import { requireAdmin } from '@/lib/session'
import { hasAiKey } from '@/lib/groq'
import { confirmPromotion } from './actions'
import { ViewsChart } from './views-chart'
import { SubmitButton } from '@/components/submit-button'

export const metadata = { title: 'Управление площадкой' }

const STATUS_LABEL: Record<string, string> = {
  pending: 'На проверке',
  active: 'В каталоге',
  blocked: 'Заблокирована',
}

type CompanyStats = {
  company_id: number
  name: string
  slug: string | null
  status: string
  district: string | null
  work_type: keyof typeof WORK_TYPES | null
  phone_public: string | null
  created_at: string
  views_count: number
  products_count: number
  clients_count: number
  orders_count: number
  new_orders: number
  done_orders: number
}

type Overview = {
  companies_total: number
  companies_pending: number
  companies_active: number
  products_total: number
  orders_total: number
  orders_new: number
  clients_total: number
  users_total: number
  views_today: number
  views_week: number
  views_total: number
}

/* Крупная плитка со сводкой. Одна из них светлая — на неё падает взгляд первым. */
function Stat({
  label,
  value,
  hint,
  highlight = false,
}: {
  label: string
  value: number | string
  hint?: string
  highlight?: boolean
}) {
  return (
    <div
      className={`rounded-3xl p-4 sm:p-5 ${
        highlight ? 'bg-accent text-white' : 'bg-paper text-text'
      }`}
    >
      <div className={`text-sm ${highlight ? 'text-white/80' : 'text-text-muted'}`}>{label}</div>
      <div className="mt-3 text-3xl font-semibold">{value}</div>
      {hint && (
        <div className={`mt-2 text-xs ${highlight ? 'text-white/70' : 'text-text-muted'}`}>
          {hint}
        </div>
      )}
    </div>
  )
}

/* Цветная плитка воронки — цвет закреплён за этапом, чтобы читалось с одного взгляда */
function Funnel({
  label,
  value,
  caption,
  tone,
}: {
  label: string
  value: number
  caption: string
  tone: 'blue' | 'orange' | 'yellow' | 'green'
}) {
  const tones = {
    blue: 'bg-accent text-white',
    orange: 'bg-oak text-oak-ink',
    yellow: 'bg-[#e8c14a] text-[#3b2f10]',
    green: 'bg-[#4b9d63] text-white',
  }

  return (
    <div className={`rounded-3xl p-5 ${tones[tone]}`}>
      <div className="text-sm opacity-80">{label}</div>
      <div className="mt-3 text-3xl font-semibold">{value}</div>
      <div className="mt-2 text-xs opacity-75">{caption}</div>
    </div>
  )
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { status: filter } = await searchParams
  const { supabase, profile } = await requireAdmin()

  const since = new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  const [overviewResult, companiesResult, promotionsResult, visitsResult, worksResult] = await Promise.all([
    supabase.rpc('admin_overview'),
    supabase.rpc('admin_company_stats'),
    supabase
      .from('promotions')
      .select('*, companies (id, name)')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase.from('site_visits').select('day, views').gte('day', since).order('day'),
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ])

  const overview = (overviewResult.data?.[0] ?? null) as Overview | null
  const allCompanies = (companiesResult.data ?? []) as CompanyStats[]
  const companies = filter ? allCompanies.filter((c) => c.status === filter) : allCompanies
  const promotions = promotionsResult.data ?? []
  const waiting = (overview?.companies_pending ?? 0) + (worksResult.count ?? 0)

  // Воронка по всей площадке — складываем счётчики мастерских
  const sum = (pick: (c: CompanyStats) => number) => allCompanies.reduce((t, c) => t + pick(c), 0)
  const newOrders = sum((c) => c.new_orders)
  const doneOrders = sum((c) => c.done_orders)
  const totalOrders = overview?.orders_total ?? sum((c) => c.orders_count)
  const inWork = Math.max(0, totalOrders - newOrders - doneOrders)

  // Дни без посещений в базе не хранятся — дорисуем нулями, иначе график «рвётся»
  const visitsByDay = new Map(
    (visitsResult.data ?? []).map((v) => [v.day as string, v.views as number]),
  )
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(Date.now() - (13 - i) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    return { day: date, views: visitsByDay.get(date) ?? 0 }
  })

  const name = (profile?.full_name ?? '').split(' ')[0] || 'администратор'

  // Само значение не показываем и не логируем — только факт наличия
  const aiReady = await hasAiKey()

  return (
    <div className="space-y-6">
      {/* Приветствие */}
      <div>
        <h1 className="text-2xl font-semibold text-text sm:text-3xl">Привет, {name}</h1>
        <p className="mt-2 text-sm text-text-muted">
          Посещения, мастерские и заявки по всей площадке.
        </p>
      </div>

      {/* Сводка */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat
          label="Просмотров сегодня"
          value={overview?.views_today ?? 0}
          hint={`За неделю ${overview?.views_week ?? 0} · всего ${overview?.views_total ?? 0}`}
          highlight
        />
        <Stat
          label="Мастерских в каталоге"
          value={overview?.companies_active ?? 0}
          hint={`На проверке ${overview?.companies_pending ?? 0} · всего ${overview?.companies_total ?? 0}`}
        />
        <Stat
          label="Заявок всего"
          value={totalOrders}
          hint={`Новых ${overview?.orders_new ?? newOrders}`}
        />
        <Stat
          label="Мебели в каталоге"
          value={overview?.products_total ?? 0}
          hint={`Клиентов у мастеров ${overview?.clients_total ?? 0}`}
        />
      </div>

      {/* График и воронка */}
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ViewsChart days={days} />
          <p className="mt-3 text-xs leading-relaxed text-text-muted">
            Просмотры считаются при каждом открытии страницы мастера или товара —
            это не уникальные люди, а обращения к площадке.
          </p>

          {/* Быстрые дела и состояние помощника — под графиком, чтобы колонка не пустовала */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Link
              href="/admin/approvals"
              className="rounded-3xl bg-paper p-5 transition-colors hover:bg-sand"
            >
              <div className="font-semibold text-text">Одобрение</div>
              <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                {waiting > 0
                  ? `Ждут решения: мастерских ${overview?.companies_pending ?? 0}, работ ${worksResult.count ?? 0}`
                  : 'Очередь разобрана'}
              </p>
            </Link>

            <Link
              href="/admin/users"
              className="rounded-3xl bg-paper p-5 transition-colors hover:bg-sand"
            >
              <div className="font-semibold text-text">Аккаунты</div>
              <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                Всего людей на площадке: {overview?.users_total ?? 0}
              </p>
            </Link>

            <Link
              href="/admin/news"
              className="rounded-3xl bg-paper p-5 transition-colors hover:bg-sand sm:col-span-2"
            >
              <div className="font-semibold text-text">Написать всем</div>
              <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                Новость увидят на сайте, мастерам можно отправить и в Telegram
              </p>
            </Link>

            {/* Видит ли сайт ключ помощника. Само значение не показываем и не пишем в логи */}
            <div className="rounded-3xl bg-paper p-5 sm:col-span-2">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`size-2.5 rounded-full ${aiReady ? 'bg-status-done' : 'bg-status-error'}`}
                  aria-hidden
                />
                <span className="font-semibold text-text">Помощник для мастеров</span>
                <span
                  className={`rounded-xl px-3 py-1 text-xs font-medium ${
                    aiReady
                      ? 'bg-status-done/15 text-status-done'
                      : 'bg-status-error/15 text-status-error'
                  }`}
                >
                  {aiReady ? 'Работает' : 'Ключа нет'}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">
                {aiReady
                  ? 'Мастера могут нажать «Помочь с текстом» в профиле мастерской: помощник напишет описание и подскажет, что доделать, чтобы звонили чаще.'
                  : 'Добавьте ключ Groq в настройках воркера как Secret с именем GROQ_API_KEY — и помощник заработает.'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-1">
          <Funnel label="Новые заявки" value={newOrders} caption="ждут звонка мастера" tone="blue" />
          <Funnel label="В работе" value={inWork} caption="замер, договор, производство" tone="orange" />
          <Link href="/admin/approvals" className="block">
            <Funnel
              label="Мастерские на проверке"
              value={overview?.companies_pending ?? 0}
              caption="нажмите, чтобы разобрать"
              tone="yellow"
            />
          </Link>
          <Funnel label="Завершено" value={doneOrders} caption="мебель у клиента" tone="green" />
        </div>
      </div>

      {/* Ждут подтверждения оплаты */}
      {promotions.length > 0 && (
        <section className="rounded-3xl bg-paper p-6">
          <h2 className="text-lg font-semibold text-text">Продвижение ждёт оплаты</h2>
          <div className="mt-4 space-y-3">
            {promotions.map((promo) => (
              <div
                key={promo.id}
                className="flex flex-wrap items-center gap-4 rounded-2xl bg-sand p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-text">
                    {(promo.companies as { name?: string } | null)?.name ?? 'Мастерская'}
                  </div>
                  <div className="text-sm text-text-muted">
                    {promo.hours} ч · {formatPrice(promo.amount)} ·{' '}
                    {new Date(promo.created_at).toLocaleDateString('ru-RU')}
                  </div>
                </div>
                <form action={confirmPromotion}>
                  <input type="hidden" name="id" value={promo.id} />
                  <SubmitButton
                    pendingLabel="Запускаем…"
                    className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-deep"
                  >
                    Оплата получена — запустить
                  </SubmitButton>
                </form>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Мастерские */}
      <section className="rounded-3xl bg-paper p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-text">Мастерские</h2>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin"
              className={`press rounded-xl px-4 py-2 text-sm transition-colors ${
                !filter
                  ? 'bg-accent font-semibold text-white'
                  : 'bg-sand text-text-muted hover:text-text'
              }`}
            >
              Все
            </Link>
            {Object.entries(STATUS_LABEL).map(([value, label]) => (
              <Link
                key={value}
                href={`/admin?status=${value}`}
                className={`press rounded-xl px-4 py-2 text-sm transition-colors ${
                  filter === value
                    ? 'bg-accent font-semibold text-white'
                    : 'bg-sand text-text-muted hover:text-text'
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        {companies.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-line p-12 text-center text-text-muted">
            Мастерских пока нет.
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="stack-table w-full lg:min-w-[760px] text-left text-sm">
              <thead className="text-xs text-text-muted">
                <tr>
                  <th className="px-4 py-3 font-normal">Мастерская</th>
                  <th className="px-4 py-3 font-normal">Статус</th>
                  <th className="px-4 py-3 text-right font-normal">Просмотры</th>
                  <th className="px-4 py-3 text-right font-normal">Мебель</th>
                  <th className="px-4 py-3 text-right font-normal">Клиенты</th>
                  <th className="px-4 py-3 text-right font-normal">Заявки</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {companies.map((company) => (
                  <tr
                    key={company.company_id}
                    className="border-t border-line transition-colors hover:bg-sand"
                  >
                    <td className="px-4 py-4">
                      <Link
                        href={`/admin/company/${company.company_id}`}
                        className="font-semibold text-text hover:text-accent"
                      >
                        {company.name}
                      </Link>
                      <div className="mt-0.5 text-xs text-text-muted">
                        {company.work_type && WORK_TYPES[company.work_type]}
                        {company.district && ` · ${company.district}`}
                        {company.phone_public && ` · ${formatPhone(company.phone_public)}`}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-xl px-3 py-1 text-xs font-medium ${
                          company.status === 'active'
                            ? 'bg-status-done/15 text-status-done'
                            : company.status === 'blocked'
                              ? 'bg-status-error/15 text-status-error'
                              : 'bg-status-process/15 text-status-process'
                        }`}
                      >
                        {STATUS_LABEL[company.status]}
                      </span>
                    </td>
                    <td data-label="Просмотры" className="px-4 py-4 text-right text-text">{company.views_count}</td>
                    <td data-label="Мебель" className="px-4 py-4 text-right text-text">{company.products_count}</td>
                    <td data-label="Клиенты" className="px-4 py-4 text-right text-text">{company.clients_count}</td>
                    <td data-label="Заявки" className="px-4 py-4 text-right text-text">
                      {company.orders_count}
                      {company.new_orders > 0 && (
                        <span className="ml-1.5 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-white">
                          {company.new_orders}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Link
                        href={`/admin/company/${company.company_id}`}
                        className="press rounded-xl bg-sand px-4 py-2 text-xs text-text transition-colors hover:bg-accent hover:text-white"
                      >
                        Открыть
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
