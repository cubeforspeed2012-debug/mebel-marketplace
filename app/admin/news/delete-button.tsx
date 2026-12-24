'use client'

import { SubmitButton } from '@/components/submit-button'
import { deleteNews } from './actions'

export function DeleteNews({ id }: { id: number }) {
  return (
    <form
      action={deleteNews}
      onSubmit={(event) => {
        if (!window.confirm('Удалить новость? На сайте её больше не увидят. Из Telegram сообщение не исчезнет.')) {
          event.preventDefault()
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <SubmitButton
        pendingLabel="Удаляем…"
        className="rounded-xl bg-sand px-4 py-2.5 text-sm text-text-muted hover:bg-status-error hover:text-white"
      >
        Удалить
      </SubmitButton>
    </form>
  )
}
