'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { SITE_URL } from '@/lib/constants'
import { requireAdmin } from '@/lib/session'
import { escapeHtml, notifyTelegram } from '@/lib/telegram'

/**
 * Сколько писем уходит за одно нажатие. Cloudflare на бесплатном тарифе
 * разрешает 50 обращений наружу на запрос, часть из них нужна самой странице.
 */
const TG_BATCH = 30

const text = (form: FormData, name: string, max: number) =>
  String(form.get(name) ?? '').replace(/\r\n/g, '\n').trim().slice(0, max)

const back = (key: 'ok' | 'error', value: string): never =>
  redirect(`/admin/news?${key}=${encodeURIComponent(value)}`)

/** Отправляет следующую часть мастеров, у кого подключён бот. */
async function sendBatch(id: number) {
  const { supabase } = await requireAdmin()

  const { data: item } = await supabase
    .from('news')
    .select('id, title, body, tg_cursor, tg_sent')
    .eq('id', id)
    .maybeSingle()
  if (!item) return false

  const { data: companies } = await supabase
    .from('companies')
    .select('id, telegram_chat_id')
    .not('telegram_chat_id', 'is', null)
    .gt('id', item.tg_cursor ?? 0)
    .order('id')
    .limit(TG_BATCH)
  const batch = companies ?? []

  // Отметку ставим до отправки: если связь оборвётся посередине, кто-то
  // может не получить новость, зато никому она не придёт дважды.
  const cursor = batch.at(-1)?.id ?? item.tg_cursor ?? 0
  const { data: saved } = await supabase
    .from('news')
    .update({ tg_cursor: cursor })
    .eq('id', id)
    .select('id')
  if (!saved?.length) return false

  const message = [
    `<b>${escapeHtml(item.title)}</b>`,
    '',
    escapeHtml(item.body),
    '',
    `<a href="${SITE_URL}/news">Все новости</a>`,
  ].join('\n')
  const results = await Promise.all(batch.map((c) => notifyTelegram(c.telegram_chat_id, message)))

  // Не дошло ни до кого — Telegram лежит. Возвращаем отметку, чтобы повторить.
  const delivered = results.filter(Boolean).length
  const failed = batch.length > 0 && delivered === 0
  await supabase
    .from('news')
    .update(failed ? { tg_cursor: item.tg_cursor } : { tg_sent: item.tg_sent + delivered })
    .eq('id', id)
  return !failed
}

export async function publishNews(formData: FormData) {
  const { supabase } = await requireAdmin()

  const title = text(formData, 'title', 120)
  const body = text(formData, 'body', 3000)
  if (!title || !body) back('error', 'Заполните заголовок и текст.')

  const { data, error } = await supabase
    .from('news')
    .insert({
      title,
      body,
      title_uz: text(formData, 'title_uz', 120) || null,
      body_uz: text(formData, 'body_uz', 3000) || null,
      audience: formData.get('audience') === 'sellers' ? 'sellers' : 'all',
    })
    .select('id')
  const id = data?.[0]?.id
  if (error || !id) back('error', 'Новость не сохранилась. Попробуйте ещё раз.')

  const toTelegram = formData.get('telegram') === 'on'
  const sent = toTelegram ? await sendBatch(id) : true

  revalidatePath('/', 'layout')
  if (!sent) back('error', 'Новость опубликована, но в Telegram не ушла. Нажмите «Отправить в Telegram» ниже.')
  back('ok', 'news')
}

export async function sendNewsToTelegram(formData: FormData) {
  const id = Number(formData.get('id'))
  if (!id) return
  const sent = await sendBatch(id)
  revalidatePath('/admin/news')
  if (!sent) back('error', 'Не отправилось. Попробуйте ещё раз.')
  back('ok', 'telegram')
}

export async function deleteNews(formData: FormData) {
  const { supabase } = await requireAdmin()
  const id = Number(formData.get('id'))
  if (!id) return

  const { data, error } = await supabase.from('news').delete().eq('id', id).select('id')
  revalidatePath('/', 'layout')
  if (error || !data?.length) back('error', 'Не удалилось. Попробуйте ещё раз.')
  back('ok', 'news-deleted')
}
