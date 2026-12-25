'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { replySupport } from '@/app/admin/actions'

/** Поле ответа. Пока разговор открыт на экране, новые сообщения подтягиваются сами. */
export function AdminReply({ id, count }: { id: number; count: number }) {
  const router = useRouter()
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const bottom = useRef<HTMLFormElement>(null)

  useEffect(() => {
    const check = () => {
      if (!document.hidden) router.refresh()
    }
    const timer = setInterval(check, 10_000)
    return () => clearInterval(timer)
  }, [router])

  // Открыли разговор или пришло новое — показываем конец переписки
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [count])

  return (
    <form
      ref={bottom}
      onSubmit={(event) => {
        event.preventDefault()
        if (!text.trim() || pending) return
        setError(null)
        start(async () => {
          try {
            const result = await replySupport(id, text)
            if (result.error) setError(result.error)
            else setText('')
          } catch {
            setError('Нет связи. Ответ не отправился, попробуйте ещё раз.')
          }
        })
      }}
      className="scroll-mb-24 border-t border-line p-4 sm:p-5"
    >
      {error && <p role="alert" className="mb-3 text-sm text-status-error">{error}</p>}
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={3}
        maxLength={4000}
        aria-label="Ваш ответ"
        placeholder="Ваш ответ…"
        className="w-full rounded-xl bg-sand px-4 py-3 text-text outline-none placeholder:text-text-muted focus:ring-2 focus:ring-accent"
      />
      <button
        type="submit"
        disabled={pending || !text.trim()}
        className="press mt-2 w-full rounded-xl bg-accent px-6 py-3 font-semibold text-white hover:bg-accent-deep disabled:opacity-60 sm:w-auto"
      >
        {pending ? 'Отправляем…' : 'Ответить'}
      </button>
    </form>
  )
}
