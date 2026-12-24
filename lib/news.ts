import { createClient } from '@/lib/supabase/server'
import type { Locale } from '@/lib/i18n'

export type News = {
  id: number
  title: string
  body: string
  title_uz: string | null
  body_uz: string | null
  audience: 'all' | 'sellers'
  tg_cursor: number | null
  tg_sent: number
  created_at: string
}

/** Новость старше двух недель полосой наверху уже не показываем */
const FRESH_DAYS = 14

/** Новость на языке страницы. Узбекского нет — показываем русский. */
export function newsIn(locale: Locale, item: Pick<News, 'title' | 'body' | 'title_uz' | 'body_uz'>) {
  const uz = locale === 'uz'
  return {
    title: (uz && item.title_uz) || item.title,
    body: (uz && item.body_uz) || item.body,
  }
}

/** Последняя новость для полосы наверху. База молчит — полосы просто нет. */
export async function latestNews(locale: Locale): Promise<{ id: number; title: string } | null> {
  try {
    const supabase = await createClient()
    const since = new Date(Date.now() - FRESH_DAYS * 24 * 60 * 60 * 1000).toISOString()
    const { data } = await supabase
      .from('news')
      .select('id, title, title_uz')
      .gte('created_at', since)
      .order('id', { ascending: false })
      .limit(1)
    const item = data?.[0]
    if (!item) return null
    return { id: item.id, title: (locale === 'uz' && item.title_uz) || item.title }
  } catch {
    return null
  }
}
