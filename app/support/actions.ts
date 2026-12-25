'use server'

import { askGroq } from '@/lib/groq'
import { escapeHtml, notifyTelegram } from '@/lib/telegram'
import { SITE_URL } from '@/lib/constants'
import { createClient } from '@/lib/supabase/server'
import { isKey, toView, type SupportMessage, type SupportView } from '@/lib/support'

/** view — разговор из базы. Без него — просто ответ помощника, который нигде не записан. */
export type SendResult = { view?: SupportView; text?: string; error?: string }

/**
 * Что помощник знает о сайте. Это не «будь вежливым ассистентом», а
 * конкретные факты: как устроена регистрация, почему работа «на проверке»,
 * куда нажать. Без этого модель отвечает общими словами про «обратитесь
 * в службу поддержки» — а она и есть служба поддержки.
 */
const SYSTEM = `Ты — поддержка сайта Mebel (top-mebel.uz), площадки мебельных мастеров и фабрик Ташкента. Отвечай по-русски, коротко и по делу, 2–5 предложений. Без эмодзи, без приветствий вроде «Здравствуйте!» в каждом сообщении, без markdown.

КАК УСТРОЕН САЙТ
- Два вида людей: покупатели (ищут мебель, звонят мастеру напрямую) и мастера (мастерские и фабрики, выкладывают работы).
- Площадка бесплатная: 0% комиссии, размещение бесплатно. Деньги за мебель мастер и клиент передают друг другу напрямую, сайт в сделке не участвует.
- Регистрация: кнопка «Войти» → вкладка «Регистрация» → имя, телефон, почта, пароль. Или через Google.
- Мастер после регистрации попадает в форму «Моя мастерская»: название, телефон для клиентов, район, чем занимается, описание, логотип. Без мастерской в каталоге его нет.
- Мастерская после заполнения идёт на проверку администратору — обычно до одного дня. Пока проверяют, в каталоге её нет, в кабинете написано «На проверке».
- Работы (мебель) мастер добавляет в разделе «Мои работы». Каждая новая работа тоже проходит проверку — статус «На проверке». Если после одобрения поменять название, цену, описание или фото — работа снова уйдёт на проверку. Это защита от подмены.
- Статус «Скрыто» — мастер сам спрятал работу кнопкой «Спрятать». Нажать «Показать» можно только у проверенной работы.
- Заявки: клиент оставляет заявку на странице мастера, она появляется в кабинете в разделе «Заказы». Если мастер подключил Telegram — заявка приходит сообщением в бот @mebel717_bot.
- Telegram подключается в кабинете: кнопка «Подключить Telegram» → открывается бот → нажать Start. Ссылка живёт 15 минут.
- Подтверждение номера: в кабинете или в форме мастерской кнопка «Подтвердить номер» → бот → кнопка Telegram «Поделиться номером». Подтвердить можно только свой номер, тот, на который зарегистрирован Telegram. Если поменять номер в профиле — подтверждение снимается.
- Мини-приложение в Telegram: только вход (Google или почта), регистрации там нет — она на сайте. Показывает аналитику и просмотры.
- Отзывы: оставить может вошедший пользователь на странице мастерской. Рейтинг считается автоматически.
- Забыли пароль: на странице входа «Забыли пароль?» или вход по коду из письма.
- Кнопка «Показать номер» на странице мастера открывает телефон; сайт считает, сколько людей хотели позвонить.
- Продвижение («поднять в каталоге») и оплата пока не запущены.

КАК ОТВЕЧАТЬ
- Сначала конкретный шаг, куда нажать. Потом, если нужно, почему так.
- Не выдумывай функций, которых нет в списке выше. Если не знаешь — так и скажи и предложи позвать администратора кнопкой под чатом.
- Если человек описывает ошибку, поломку, потерю денег, обман, или просит удалить аккаунт — коротко ответь и посоветуй нажать «Позвать администратора».
- Никогда не проси пароль, код из СМС, номер карты.`

const SPEAKER = { user: 'Пользователь', assistant: 'Поддержка', admin: 'Администратор' }

/** Один ответ помощника на всю переписку. */
async function askSupport(history: SupportMessage[]): Promise<{ text?: string; error?: string }> {
  // Держим разговор в рамках: помощник бесплатный, но лимит запросов общий
  const trimmed = history.slice(-12).map((m) => ({
    role: m.role,
    text: String(m.text ?? '').slice(0, 1200),
  }))
  const last = trimmed[trimmed.length - 1]
  if (!last || last.role !== 'user' || !last.text.trim()) {
    return { error: 'Напишите вопрос' }
  }

  // Groq принимает одну пару system/user — складываем переписку в одно письмо
  const conversation = trimmed
    .map((m) => `${SPEAKER[m.role] ?? SPEAKER.user}: ${m.text}`)
    .join('\n\n')

  const result = await askGroq(SYSTEM, `${conversation}\n\nПоддержка:`)
  if (result.error) return { error: result.error }

  return { text: (result.text ?? '').replace(/^Поддержка:\s*/i, '').trim() }
}

/** Сообщает администратору в Telegram, если он указал свой чат. */
async function tellAdmin(id: number, title: string, contact: string, text: string) {
  const adminChat = process.env.ADMIN_TELEGRAM_CHAT_ID
  if (!adminChat) return
  await notifyTelegram(
    adminChat,
    [
      `<b>${title} #${id}</b>`,
      contact ? `Связь: ${escapeHtml(contact)}` : '',
      escapeHtml(text.slice(0, 500)),
      `<a href="${SITE_URL}/admin/support/${id}">Ответить</a>`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  )
}

/** Отказ, который написали мы сами (в самой базе), а не поломка. */
const ownError = (error: { code?: string; message: string }) =>
  error.code === 'P0001' ? error.message : null

/**
 * Человек написал. Сообщение сначала ложится в базу, потом отвечает
 * помощник. Если с человеком уже говорит администратор — помощник молчит.
 */
export async function sendSupport(
  key: string | null,
  text: string,
  page: string,
  history: SupportMessage[],
): Promise<SendResult> {
  const clean = String(text ?? '').trim().slice(0, 1200)
  if (!clean) return { error: 'Напишите вопрос' }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('support_say', {
    p_key: isKey(key) ? key : null,
    p_text: clean,
    p_page: String(page ?? '').slice(0, 200),
  })
  const view = error ? null : toView(data)

  // Не записалось — помощник всё равно ответит: вопрос важнее архива
  if (!view) {
    const own = error && ownError(error)
    if (own) return { error: own }
    return askSupport([...(Array.isArray(history) ? history : []), { role: 'user', text: clean }])
  }

  if (view.status !== 'ai') {
    if ((data as { reopened?: boolean }).reopened) {
      await tellAdmin(view.id, 'Новое сообщение в разговоре', '', clean)
    }
    return { view }
  }

  const reply = await askSupport(view.messages)
  if (!reply.text) return { view, error: reply.error }

  const { data: saved } = await supabase.rpc('support_ai_reply', { p_key: view.key, p_text: reply.text })
  return {
    view: toView(saved) ?? { ...view, messages: [...view.messages, { role: 'assistant', text: reply.text }] },
  }
}

/**
 * Помощник не справился — зовём человека. Переписка уже в базе целиком,
 * администратор не переспрашивает, а сразу видит, что случилось.
 */
export async function callAdmin(
  key: string | null,
  contact: string,
  page: string,
  history: SupportMessage[],
): Promise<{ view?: SupportView; ok?: boolean; error?: string }> {
  const supabase = await createClient()
  const reach = String(contact ?? '').trim().slice(0, 200)
  const failed = 'Не получилось отправить. Попробуйте ещё раз'

  if (isKey(key)) {
    const { data, error } = await supabase.rpc('support_call_admin', { p_key: key, p_contact: reach })
    const view = error ? null : toView(data)
    if (!view) return { error: (error && ownError(error)) ?? failed }
    const last = view.messages.findLast((m) => m.role === 'user')?.text ?? ''
    await tellAdmin(view.id, 'Обращение в поддержку', reach, last)
    return { view }
  }

  // Разговор не записан — отдаём то, что осталось в браузере
  const transcript = (Array.isArray(history) ? history : []).slice(-40).map((m) => ({
    role: m.role,
    text: String(m.text ?? '').slice(0, 1200),
  }))
  const { data: id, error } = await supabase.rpc('create_support_ticket', {
    p_contact: reach,
    p_page: String(page ?? '').slice(0, 200),
    p_transcript: transcript,
  })
  if (error) return { error: failed }
  await tellAdmin(id, 'Обращение в поддержку', reach, transcript.findLast((m) => m.role === 'user')?.text ?? '')
  return { ok: true }
}
