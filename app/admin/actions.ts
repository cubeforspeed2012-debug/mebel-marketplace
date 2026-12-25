'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { SITE_URL } from '@/lib/constants'
import { escapeHtml, notifyTelegram } from '@/lib/telegram'
import { safePath } from '@/lib/safe-path'
import { requireAdmin } from '@/lib/session'

/**
 * База отказала — возвращаемся туда же и говорим об этом. Раньше отказ
 * молча терялся: кнопка нажималась, а мастерская оставалась в очереди.
 */
function fail(formData: FormData, fallback: string): never {
  const back = safePath(formData.get('back'), fallback)
  redirect(`${back}?error=${encodeURIComponent('Не сохранилось. Обновите страницу и попробуйте ещё раз.')}`)
}

/** Одобрить, заблокировать или вернуть мастерскую на проверку. */
export async function setCompanyStatus(formData: FormData) {
  const { supabase } = await requireAdmin()

  const id = Number(formData.get('id'))
  const status = String(formData.get('status') ?? '')
  const note = String(formData.get('note') ?? '').trim() || null

  if (!id || !['pending', 'active', 'blocked'].includes(status)) return

  const { data: before } = await supabase
    .from('companies')
    .select('name, slug, status, telegram_chat_id')
    .eq('id', id)
    .maybeSingle()

  // select() возвращает изменённые строки: пусто — значит, база не пустила
  const { data: saved, error } = await supabase
    .from('companies')
    .update({ status, moderation_note: note, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id')
  if (error || !saved?.length) fail(formData, '/admin/approvals')

  /*
   * Мастер ждёт решения и проверять сайт каждый час не будет. Пишем ему
   * сами, в тот же чат, куда приходят заявки, и сразу даём кнопку
   * в кабинет — там его цифры и оттуда добавляют работы.
   *
   * Только при смене состояния: повторное нажатие «Одобрить» не должно
   * слать человеку то же сообщение второй раз.
   */
  if (before?.telegram_chat_id && before.status !== status) {
    const cabinet = { text: 'Открыть кабинет', url: `${SITE_URL}/tg` }
    const name = escapeHtml(before.name ?? 'Ваша мастерская')

    if (status === 'active') {
      await notifyTelegram(
        before.telegram_chat_id,
        [
          `<b>Мастерская «${name}» одобрена.</b>`,
          '',
          'Вы в каталоге — клиенты уже могут вас найти.',
          'Дальше добавьте работы с фотографиями: без них карточку почти не открывают.',
        ].join('\n'),
        cabinet,
      )
    } else if (status === 'blocked') {
      await notifyTelegram(
        before.telegram_chat_id,
        [
          `<b>Мастерская «${name}» пока скрыта из каталога.</b>`,
          note ? `\nПричина: ${escapeHtml(note)}` : '',
          '\nИсправьте и мы посмотрим ещё раз.',
        ].join('\n'),
        cabinet,
      )
    }
  }

  revalidatePath('/admin')
  revalidatePath('/admin/approvals')
  revalidatePath(`/admin/company/${id}`)
  revalidatePath('/catalog')
  revalidatePath('/companies')
  // Кабинет мастера: чтобы он увидел новое состояние сразу, без обновления
  revalidatePath('/dashboard')
  if (before?.slug) revalidatePath(`/company/${before.slug}`)
}

/** Подтвердить оплату продвижения — пока вручную, до подключения Payme и Click. */
export async function confirmPromotion(formData: FormData) {
  const { supabase } = await requireAdmin()

  const id = Number(formData.get('id'))
  if (!id) return

  const { data: promo } = await supabase
    .from('promotions')
    .select('id, company_id, product_id, hours')
    .eq('id', id)
    .maybeSingle()

  if (!promo) return

  const startsAt = new Date()
  const endsAt = new Date(startsAt.getTime() + promo.hours * 60 * 60 * 1000)

  const { data: saved, error } = await supabase
    .from('promotions')
    .update({
      status: 'active',
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
    })
    .eq('id', id)
    .select('id')
  if (error || !saved?.length) fail(formData, '/admin')

  // Поднимаем в каталоге: либо конкретный товар, либо всю мастерскую
  if (promo.product_id) {
    await supabase
      .from('products')
      .update({ boosted_until: endsAt.toISOString() })
      .eq('id', promo.product_id)
  } else {
    await supabase
      .from('companies')
      .update({ boosted_until: endsAt.toISOString() })
      .eq('id', promo.company_id)
  }

  revalidatePath('/admin')
  revalidatePath('/catalog')
}

/** Заблокировать или разблокировать аккаунт. Заблокированный войти не может. */
export async function setUserBlocked(formData: FormData) {
  const { supabase } = await requireAdmin()

  const userId = String(formData.get('user_id') ?? '')
  const blocked = String(formData.get('blocked') ?? '') === '1'
  if (!userId) return

  const { error } = await supabase.rpc('admin_set_user_blocked', {
    p_user: userId,
    p_blocked: blocked,
  })

  redirect(error ? `/admin/users?error=${encodeURIComponent(error.message)}` : '/admin/users?ok=block')
}

/** Удалить аккаунт вместе с мастерской. Действие необратимое. */
export async function deleteUser(formData: FormData) {
  const { supabase } = await requireAdmin()

  const userId = String(formData.get('user_id') ?? '')
  if (!userId) return

  const { error } = await supabase.rpc('admin_delete_user', { p_user: userId })

  revalidatePath('/admin')
  revalidatePath('/companies')
  revalidatePath('/catalog')

  redirect(error ? `/admin/users?error=${encodeURIComponent(error.message)}` : '/admin/users?ok=delete')
}

/**
 * Решение по работе: пустить в каталог или отклонить.
 *
 * Одобрение помечаем отдельным полем moderated, а не только статусом:
 * по нему сторож в базе отличает «эту работу уже смотрели» от «новая».
 * Одобренную мастер волен сам прятать и показывать, а вот поменял
 * содержимое или фото — она вернётся сюда же на повторную проверку.
 */
export async function setProductStatus(formData: FormData) {
  const { supabase } = await requireAdmin()

  const id = Number(formData.get('id'))
  const status = String(formData.get('status') ?? '')

  if (!id || !['active', 'hidden', 'pending'].includes(status)) return

  const { data: saved, error } = await supabase
    .from('products')
    .update({
      status,
      // Отклонённую работу мастер поправит и пришлёт снова — тогда
      // она опять будет непроверенной, поэтому метку ставим только
      // вместе с допуском в каталог.
      moderated: status === 'active',
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('id')
  if (error || !saved?.length) fail(formData, '/admin/approvals')

  revalidatePath('/admin/approvals')
  revalidatePath('/catalog')
  revalidatePath('/dashboard/products')
}

/** Ответ администратора: человек увидит его в чате на сайте. */
export async function replySupport(id: number, text: string): Promise<{ error?: string }> {
  const { supabase } = await requireAdmin()
  const clean = String(text ?? '').trim().slice(0, 4000)
  if (!Number(id) || !clean) return { error: 'Напишите ответ' }

  const { data, error } = await supabase.rpc('support_admin_reply', { p_id: Number(id), p_text: clean })
  if (error) {
    if (error.code === 'PGRST202') {
      return { error: 'Чат ещё не включён в базе. Запустите в Supabase файл 0033_support_chat.sql.' }
    }
    return { error: 'Ответ не отправился. Попробуйте ещё раз.' }
  }

  // У мастера может быть подключён бот — тогда ответ придёт и туда
  const userId = (data as { user_id?: string } | null)?.user_id
  if (userId) {
    const { data: company } = await supabase
      .from('companies')
      .select('telegram_chat_id')
      .eq('owner_user_id', userId)
      .not('telegram_chat_id', 'is', null)
      .limit(1)
    const chat = company?.[0]?.telegram_chat_id
    if (chat) {
      await notifyTelegram(
        chat,
        `<b>Ответ поддержки Mebel</b>\n\n${escapeHtml(clean.slice(0, 3000))}\n\n<a href="${SITE_URL}/support">Открыть переписку</a>`,
      )
    }
  }

  revalidatePath('/admin/support', 'layout')
  return {}
}

/** Вопрос решён: разговор уходит в закрытые. */
export async function closeSupportTicket(formData: FormData) {
  const { supabase } = await requireAdmin()
  const id = Number(formData.get('id'))
  if (!id) return

  const { data: saved, error } = await supabase
    .from('support_tickets')
    .update({ status: 'done', updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id')
  if (error || !saved?.length) fail(formData, `/admin/support/${id}`)

  revalidatePath('/admin/support', 'layout')
  redirect('/admin/support?ok=support-done')
}
