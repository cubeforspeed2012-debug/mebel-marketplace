import Link from 'next/link'
import { requireAdmin } from '@/lib/session'
import { cleanMessages, messageTime, type SupportStatus } from '@/lib/support'

export const metadata = { title: 'Поддержка' }

type Row = {
  id: number
  user_id: string | null
  contact: string | null
  status: SupportStatus
  created_at: string
  updated_at: string | null
  transcript: unknown
}

const COLUMNS = 'id, user_id, contact, status, created_at, updated_at, transcript'
const SPEAKER = { user: '', assistant: 'Помощник: ', admin: 'Вы: ' }

/**
 * Все разговоры с поддержкой, и те, где справился помощник.
 * Сверху — кто ждёт ответа. Нажал на строку — открылась переписка.
 */
export default async function AdminSupportPage() {
  const { supabase } = await requireAdmin()

  // Ждущих берём отдельно: их не должны вытеснить сотни бесед с помощником
  const [{ data: waiting }, { data: others }] = await Promise.all([
    supabase.from('support_tickets').select(COLUMNS).eq('status', 'open').order('updated_at').limit(100),
    supabase
      .from('support_tickets')
      .select(COLUMNS)
      .neq('status', 'open')
      .order('updated_at', { ascending: false })
      .limit(100),
  ])
  const open = (waiting ?? []) as Row[]
  const rest = (others ?? []) as Row[]

  const ids = [...new Set([...open, ...rest].flatMap((t) => (t.user_id ? [t.user_id] : [])))]
  const { data: people } = ids.length
    ? await supabase.from('profiles').select('id, full_name').in('id', ids)
    : { data: [] }
  const names = new Map((people ?? []).map((p) => [p.id as string, p.full_name as string | null]))

  const by = (status: SupportStatus) => rest.filter((t) => t.status === status)

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-semibold text-text">Поддержка</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-text-muted">
          Здесь все разговоры людей с помощником. Откройте любой и ответьте: человек увидит ваш ответ
          в чате на сайте, а помощник в этом разговоре замолчит.
        </p>
      </div>

      <Group title="Ждут вашего ответа" rows={open} names={names} empty="Никто не ждёт." />
      <Group title="Вы ответили" rows={by('answered')} names={names} />
      <Group title="Говорили с помощником" rows={by('ai')} names={names} />

      {by('done').length > 0 && (
        <details>
          <summary className="cursor-pointer py-1 text-sm font-semibold text-text-muted">
            Закрытые: {by('done').length}
          </summary>
          <div className="mt-3">
            <Group rows={by('done')} names={names} />
          </div>
        </details>
      )}
    </div>
  )
}

function Group({
  title,
  rows,
  names,
  empty,
}: {
  title?: string
  rows: Row[]
  names: Map<string, string | null>
  empty?: string
}) {
  if (rows.length === 0 && !empty) return null
  return (
    <section>
      {title && <h2 className="mb-3 font-semibold text-text">{title}</h2>}
      {rows.length === 0 ? (
        <p className="text-sm text-text-muted">{empty}</p>
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-3xl bg-paper">
          {rows.map((t) => {
            const last = cleanMessages(t.transcript).at(-1)
            const who = (t.user_id && names.get(t.user_id)) || t.contact || 'Гость'
            return (
              <Link
                key={t.id}
                href={`/admin/support/${t.id}`}
                prefetch={false}
                className="group block px-5 py-4 transition-colors hover:bg-sand"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-semibold text-text">{who}</span>
                  <span className="shrink-0 text-xs text-text-muted">
                    {messageTime(t.updated_at ?? t.created_at)}
                  </span>
                </div>
                {last && (
                  <p className="mt-1 truncate text-sm text-text-muted">
                    {SPEAKER[last.role]}
                    {last.text}
                  </p>
                )}
                {/* Нажимается вся строка, но без кнопки этого никто не угадает */}
                <span className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-white group-hover:bg-accent-deep">
                  Посмотреть чат
                </span>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
