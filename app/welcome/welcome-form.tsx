'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import { useDict } from '@/components/locale-provider'
import { completeProfile, type WelcomeState } from './actions'

const EMPTY: WelcomeState = {}

export function WelcomeForm({
  suggestedName,
  role: initialRole,
}: {
  suggestedName: string
  role: 'seller' | 'buyer'
}) {
  const dict = useDict()
  const [state, action, pending] = useActionState(completeProfile, EMPTY)
  const [role, setRole] = useState<'seller' | 'buyer'>(initialRole)

  return (
    <form
      action={action}
      className="rounded-3xl border border-line bg-paper p-7 shadow-[0_24px_60px_rgba(8,12,50,0.35)] sm:p-9"
    >
      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-text-muted">
          {dict.welcome.name}
        </span>
        <input
          name="full_name"
          defaultValue={suggestedName}
          required
          maxLength={60}
          autoFocus
          className="w-full rounded-2xl border border-line bg-cream px-5 py-3.5 text-text outline-none transition-shadow duration-200 focus:shadow-[0_0_0_2px_var(--accent)]"
        />
        <span className="mt-1.5 block text-xs text-text-muted">
          {dict.welcome.nameHint}
        </span>
      </label>

      <label className="mt-5 block">
        <span className="mb-2 block text-sm font-semibold text-text-muted">
          {dict.welcome.phone}
        </span>
        <input
          name="phone"
          type="tel"
          required
          inputMode="tel"
          className="w-full rounded-2xl border border-line bg-cream px-5 py-3.5 text-text outline-none transition-shadow duration-200 focus:shadow-[0_0_0_2px_var(--accent)]"
        />
        <span className="mt-1.5 block text-xs text-text-muted">
          {role === 'seller' ? dict.welcome.phoneHintSeller : dict.welcome.phoneHintBuyer}
        </span>
      </label>

      {/* Через Google не понять, мастер человек или покупатель — спрашиваем прямо */}
      <div className="mt-6">
        <span className="mb-2 block text-sm font-semibold text-text-muted">
          {dict.welcome.role}
        </span>
        <input type="hidden" name="role" value={role} />
        <div className="flex rounded-2xl bg-cream p-1.5">
          {(
            [
              ['buyer', dict.welcome.roleBuyer],
              ['seller', dict.welcome.roleSeller],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setRole(value)}
              className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-300 ${
                role === value
                  ? 'bg-accent text-white'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/*
        Согласие спрашиваем и здесь. Через Google аккаунт создаётся
        одним нажатием, формы регистрации человек не видит — и галочку
        поставить ему негде. Этот экран первый, где он вообще
        что-то заполняет, значит согласию место тут.
      */}
      <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-cream p-4">
        <input
          type="checkbox"
          name="terms"
          required
          className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]"
        />
        <span className="text-sm leading-relaxed text-text-muted">
          {dict.auth.terms}{' '}
          <Link
            href="/terms"
            target="_blank"
            className="font-semibold text-accent underline hover:text-accent-deep"
          >
            {dict.auth.termsLink}
          </Link>{' '}
          {dict.auth.termsAnd}{' '}
          <Link
            href="/privacy"
            target="_blank"
            className="font-semibold text-accent underline hover:text-accent-deep"
          >
            {dict.auth.privacyLink}
          </Link>
        </span>
      </label>

      {state.error && (
        <p className="mt-5 rounded-xl border border-[#b91c1c]/40 bg-[#b91c1c]/15 px-4 py-3 text-sm text-status-error">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="press mt-7 w-full rounded-2xl bg-accent py-4 text-sm font-semibold text-white transition-opacity duration-200 hover:bg-accent-deep disabled:opacity-60"
      >
        {pending ? dict.welcome.saving : dict.welcome.submit}
      </button>
    </form>
  )
}
