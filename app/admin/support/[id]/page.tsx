import Link from 'next/link'
import { notFound } from 'next/navigation'
import { closeSupportTicket } from '@/app/admin/actions'
import { SubmitButton } from '@/components/submit-button'
import { requireAdmin } from '@/lib/session'
import { cleanMessages, messageTime, type SupportStatus } from '@/lib/support'
import { AdminReply } from './admin-reply'

export const metadata = { title: 'Разговор' }

const STATE: Record<SupportStatus, string> = {
  ai: 'Отвечает помощник. Напишете вы — он замолчит.',
  open: 'Человек ждёт вашего ответа.',
  answered: 'Вы ответили.',
  done: 'Разговор закрыт. Можно написать ещё, он откроется снова.',
}

/** Один разговор: вся переписка с помощником и ответ администратора. */
export default async function AdminSupportThread({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin()
  const id = Number((await params).id)
  if (!Number.isSafeInteger(id) || id < 1) notFound()

  const { data } = await supabase
    .from('support_tickets')
    .select('id, user_id, contact, page, status, admin_note, created_at, transcript')
    .eq('id', id)
    .limit(1)
  const ticket = data?.[0]
  if (!ticket) notFound()

  const { data: people } = ticket.user_id
    ? await supabase.from('profiles').select('full_name, phone').eq('id', ticket.user_id).limit(1)
    : { data: null }
  const person = people?.[0]

  const messages = cleanMessages(ticket.transcript)
  const contact = (ticket.contact as string | null) || (person?.phone as string | null) || null
  const mail = contact?.includes('@')
  const status = ticket.status as SupportStatus

  return (
    <div className="max-w-3xl">
      <Link href="/admin/support" className="inline-flex min-h-9 items-center text-sm text-accent">
        ← Все разговоры
      </Link>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-text [overflow-wrap:anywhere]">
            {person?.full_name || contact || 'Гость'}
          </h1>
          <p className="mt-1 text-sm text-text-muted">{STATE[status] ?? ''}</p>
          {contact && (
            <p className="mt-1 text-sm text-text-muted">
              {mail ? 'Почта: ' : 'Телефон: '}
              <a
                href={mail ? `mailto:${contact}` : `tel:${contact.replace(/[^\d+]/g, '')}`}
                className="underline underline-offset-4 [overflow-wrap:anywhere]"
              >
                {contact}
              </a>
            </p>
          )}
        </div>
        {status !== 'done' && (
          <form action={closeSupportTicket}>
            <input type="hidden" name="id" value={ticket.id} />
            <SubmitButton pendingLabel="Закрываем…" className="rounded-xl bg-sand px-4 py-2.5 text-sm text-text hover:bg-accent-soft">
              Закрыть разговор
            </SubmitButton>
          </form>
        )}
      </div>

      <div className="mt-5 rounded-3xl bg-paper">
        <div className="space-y-3 p-4 sm:p-5">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'admin' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.role === 'admin'
                    ? 'bg-accent text-white'
                    : m.role === 'user'
                      ? 'bg-accent-soft text-text'
                      : 'border border-line text-text-muted'
                }`}
              >
                <div className="mb-0.5 text-xs opacity-75">
                  {m.role === 'admin' ? 'Вы' : m.role === 'user' ? 'Человек' : 'Помощник'}
                  {messageTime(m.at) && ` · ${messageTime(m.at)}`}
                </div>
                <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</p>
              </div>
            </div>
          ))}
          {ticket.admin_note && (
            <p className="text-xs text-text-muted">Ваша заметка: {ticket.admin_note}</p>
          )}
        </div>
        <AdminReply id={ticket.id} count={messages.length} />
      </div>
    </div>
  )
}
