export type SupportRole = 'user' | 'assistant' | 'admin'
export type SupportMessage = { role: SupportRole; text: string; at?: string }
export type SupportStatus = 'ai' | 'open' | 'answered' | 'done'

/** Разговор глазами человека, который пишет в поддержку. */
export type SupportView = {
  id: number
  key: string
  status: SupportStatus
  unread: boolean
  messages: SupportMessage[]
}

/** Ключ разговора и «жду ответа» — в браузере человека. */
export const SUPPORT_STORE = 'mebel-support'

/**
 * Переписку приносит браузер посетителя, и лежать в ней может что угодно.
 * Берём только то, что умеем показать: иначе одно кривое сообщение
 * роняло бы администратору всю страницу.
 */
export function cleanMessages(raw: unknown): SupportMessage[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((item) => {
    const m = item as Partial<SupportMessage> | null
    if (!m || typeof m.text !== 'string' || !m.text) return []
    const role: SupportRole = m.role === 'admin' || m.role === 'assistant' ? m.role : 'user'
    return [{ role, text: m.text, at: typeof m.at === 'string' ? m.at : undefined }]
  })
}

export function toView(raw: unknown): SupportView | null {
  const v = raw as (Partial<SupportView> & { messages?: unknown }) | null
  if (!v?.id || !v.key) return null
  return {
    id: v.id,
    key: v.key,
    status: v.status ?? 'ai',
    unread: Boolean(v.unread),
    messages: cleanMessages(v.messages),
  }
}

export const isKey = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)

export function messageTime(at: string | undefined): string | null {
  const date = at ? new Date(at) : null
  if (!date || Number.isNaN(date.getTime())) return null
  return date.toLocaleString('ru-RU', {
    timeZone: 'Asia/Tashkent',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}
