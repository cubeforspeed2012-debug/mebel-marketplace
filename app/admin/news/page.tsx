import { SubmitButton } from '@/components/submit-button'
import type { News } from '@/lib/news'
import { requireAdmin } from '@/lib/session'
import { publishNews, sendNewsToTelegram } from './actions'
import { DeleteNews } from './delete-button'

export const metadata = { title: 'Новости' }

const FIELD =
  'mt-1.5 w-full rounded-xl bg-sand px-4 py-3 text-text outline-none placeholder:text-text-muted focus:ring-2 focus:ring-accent'

/** Новости: администратор пишет, полоса на сайте показывает всем. */
export default async function AdminNewsPage() {
  const { supabase } = await requireAdmin()

  const [{ data, error }, { data: masters }] = await Promise.all([
    supabase.from('news').select('*').order('id', { ascending: false }).limit(50),
    supabase.from('companies').select('id').not('telegram_chat_id', 'is', null),
  ])
  const items = (data ?? []) as News[]
  const chats = (masters ?? []).map((c) => c.id as number)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-text">Новости</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-text-muted">
          Напишите, что нового. У людей под шапкой сайта появится полоса с заголовком,
          по нажатию откроется весь текст.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-status-error/15 px-4 py-3 text-sm text-status-error">
          Новости ещё не включены в базе. Запустите в Supabase файл 0032_news.sql, и раздел заработает.
        </p>
      )}

      {!error && (
        <form action={publishNews} className="space-y-4 rounded-3xl bg-paper p-5 sm:p-6">
          <label className="block text-sm text-text-muted">
            Заголовок
            <input name="title" required maxLength={120} placeholder="Например: сайт обновился" className={FIELD} />
          </label>
          <label className="block text-sm text-text-muted">
            Текст
            <textarea name="body" required maxLength={3000} rows={6} className={FIELD} />
          </label>

          <details>
            <summary className="cursor-pointer py-1 text-sm text-accent">Добавить на узбекском</summary>
            <div className="mt-3 space-y-4">
              <label className="block text-sm text-text-muted">
                Заголовок на узбекском
                <input name="title_uz" maxLength={120} className={FIELD} />
              </label>
              <label className="block text-sm text-text-muted">
                Текст на узбекском
                <textarea name="body_uz" maxLength={3000} rows={6} className={FIELD} />
              </label>
            </div>
          </details>

          <fieldset className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-text">
            <legend className="mb-2 text-text-muted">Кто увидит</legend>
            <label className="flex min-h-9 items-center gap-2">
              <input type="radio" name="audience" value="all" defaultChecked className="size-4 accent-[var(--accent)]" />
              Все
            </label>
            <label className="flex min-h-9 items-center gap-2">
              <input type="radio" name="audience" value="sellers" className="size-4 accent-[var(--accent)]" />
              Только мастера
            </label>
          </fieldset>

          <label className="flex min-h-9 items-center gap-2 text-sm text-text">
            <input type="checkbox" name="telegram" className="size-4 accent-[var(--accent)]" />
            Отправить мастерам и в Telegram (подключили бота: {chats.length})
          </label>

          <SubmitButton
            pendingLabel="Публикуем…"
            className="w-full rounded-xl bg-accent px-6 py-3 font-semibold text-white hover:bg-accent-deep sm:w-auto"
          >
            Опубликовать
          </SubmitButton>
        </form>
      )}

      {items.map((item) => {
        const left = chats.filter((id) => id > (item.tg_cursor ?? 0)).length
        return (
          <article key={item.id} className="rounded-3xl bg-paper p-5 sm:p-6">
            <div className="text-xs text-text-muted">
              {new Date(item.created_at).toLocaleString('ru-RU', {
                timeZone: 'Asia/Tashkent',
                dateStyle: 'short',
                timeStyle: 'short',
              })}
              {item.audience === 'sellers' ? ' · только мастера' : ' · все'}
              {item.title_uz || item.body_uz ? '' : ' · без узбекского'}
              {item.tg_cursor !== null && ` · Telegram: дошло ${item.tg_sent}`}
            </div>
            <h2 className="mt-1.5 text-lg font-semibold text-text">{item.title}</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-text-muted [overflow-wrap:anywhere]">
              {item.body}
            </p>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
              {left > 0 && (
                <form action={sendNewsToTelegram}>
                  <input type="hidden" name="id" value={item.id} />
                  <SubmitButton
                    pendingLabel="Отправляем…"
                    className="rounded-xl bg-sand px-4 py-2.5 text-sm text-text hover:bg-accent hover:text-white"
                  >
                    {item.tg_cursor === null
                      ? 'Отправить в Telegram'
                      : `Отправить остальным: ${left}`}
                  </SubmitButton>
                </form>
              )}
              <DeleteNews id={item.id} />
            </div>
          </article>
        )
      })}
    </div>
  )
}
