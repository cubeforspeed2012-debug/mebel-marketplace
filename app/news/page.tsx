import { getDictionary } from '@/lib/locale'
import { newsIn, type News } from '@/lib/news'
import { createClient } from '@/lib/supabase/server'

export async function generateMetadata() {
  const dict = await getDictionary()
  return { title: dict.news.title, description: dict.news.lead }
}

/** Новости площадки. Открыты всем; что предназначено мастерам, гостю не отдаст база. */
export default async function NewsPage() {
  const dict = await getDictionary()
  const supabase = await createClient()
  const { data } = await supabase
    .from('news')
    .select('id, title, body, title_uz, body_uz, audience, created_at')
    .order('id', { ascending: false })
    .limit(50)
  const items = (data ?? []) as News[]

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 pb-12">
      <h1 className="display text-3xl text-text">{dict.news.title}</h1>
      <p className="mt-2 text-text-muted">{dict.news.lead}</p>

      {items.length === 0 ? (
        <p className="mt-8 border-t border-line pt-8 text-text-muted">{dict.news.empty}</p>
      ) : (
        <div className="mt-8">
          {items.map((item) => {
            const { title, body } = newsIn(dict.code === 'uz' ? 'uz' : 'ru', item)
            return (
              <article key={item.id} id={`n${item.id}`} className="border-t border-line py-7">
                <div className="flex flex-wrap items-center gap-x-3 text-sm text-text-muted">
                  <time dateTime={item.created_at}>
                    {new Date(item.created_at).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' })}
                  </time>
                  {item.audience === 'sellers' && <span>{dict.news.forMasters}</span>}
                </div>
                <h2 className="display mt-1.5 text-xl text-text">{title}</h2>
                {/* Текст как набрал администратор: абзацы сохраняем, разметку не исполняем */}
                <p className="mt-3 whitespace-pre-line leading-relaxed text-text [overflow-wrap:anywhere]">{body}</p>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
