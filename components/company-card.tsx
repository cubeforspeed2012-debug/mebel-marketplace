'use client'

import Link from 'next/link'
import { useDict } from '@/components/locale-provider'
import { districtIn } from '@/lib/i18n'
import type { Company } from '@/lib/types'

/** Карточка мебельщика в списке мастеров. */
export function CompanyCard({ company }: { company: Company }) {
  const dict = useDict()

  return (
    <Link
      href={`/company/${company.slug ?? company.id}`}
      className="lift edged flex gap-4 overflow-hidden rounded-[var(--radius)] border border-line bg-paper p-5"
    >
      <div className="size-16 shrink-0 overflow-hidden rounded-[var(--radius)] bg-cream">
        {company.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={company.logo_url}
            alt={company.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="front display flex h-full items-center justify-center text-2xl text-white">
            {company.name.charAt(0)}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold text-text">{company.name}</h3>

        <div className="eyebrow mt-1">
          {company.work_type && dict.workTypes[company.work_type]}
          {company.district && <span> · {districtIn(dict, company.district)}</span>}
        </div>

        {company.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-text-muted">
            {company.description}
          </p>
        )}
      </div>
    </Link>
  )
}
