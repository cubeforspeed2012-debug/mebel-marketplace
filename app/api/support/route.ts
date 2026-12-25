import { createClient } from '@/lib/supabase/server'
import { isKey, toView } from '@/lib/support'

/**
 * Свежая переписка для открытого чата. Отдельный адрес, а не серверное
 * действие: действия идут по очереди, и проверка «нет ли ответа»
 * задерживала бы отправку сообщения.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { key?: unknown; seen?: unknown } | null
  const headers = { 'cache-control': 'private, no-store' }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('support_read', {
    p_key: isKey(body?.key) ? body.key : null,
    p_seen: body?.seen === true,
  })
  if (error) return Response.json({ view: null, error: true }, { headers })
  return Response.json({ view: toView(data) }, { headers })
}
