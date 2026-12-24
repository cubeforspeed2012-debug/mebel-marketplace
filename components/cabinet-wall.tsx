import Link from 'next/link'
import { FurniturePicture } from '@/components/furniture-picture'
import type { Dict } from '@/lib/i18n'

/**
 * Первый экран — шкаф, который делают наши мастера.
 *
 * Это меню: дверцы при заходе распахиваются и остаются открытыми, внутри
 * видна комната раздела. Два ящика внизу — готовая мебель и мебель на заказ,
 * открытая полка — поиск. Скрипта нет, четыре картинки весят меньше
 * одного фото с телефона.
 */
export function CabinetWall({
  dict,
  categories,
}: {
  dict: Dict
  categories: { slug: string; name: string }[]
}) {
  return (
    <section className="wall">
      <div className="mx-auto grid max-w-[1500px] grid-cols-1 gap-[3px] py-[3px] lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
        {/* Большой глухой фасад: что это за место и поиск */}
        <div className="front flex flex-col justify-between px-4 pb-4 pt-7 sm:px-8 sm:pt-10 lg:justify-center lg:py-8">
          <div>
            <h1 className="display text-[2.125rem] leading-[1.06] text-text sm:text-5xl lg:text-[2.125rem] xl:text-[3rem]">
              {dict.home.titleTop} <span className="block">{dict.home.titleAccent}</span>
            </h1>
            <p className="mt-4 hidden max-w-md leading-relaxed text-text-muted sm:block">
              {dict.home.lead}
            </p>
          </div>

          <form action="/catalog" className="oak-inside mt-6 flex gap-1.5 p-2.5 sm:gap-2 sm:p-3.5 lg:mt-10">
            <input
              type="search"
              name="q"
              placeholder={dict.home.searchPlaceholder}
              aria-label={dict.home.searchLabel}
              data-theme="light"
              className="min-w-0 flex-1 rounded-xl bg-paper px-3 py-3 text-text sm:px-4 outline-none placeholder:text-text-muted focus:shadow-[0_0_0_3px_var(--accent)]"
            />
            <button
              type="submit"
              className="press shrink-0 rounded-xl bg-oak-ink px-4 py-3 sm:px-5 font-semibold text-white"
            >
              {dict.common.search}
            </button>
          </form>
        </div>

        <div className="grid grid-cols-2 gap-[3px]">
          {categories.map((category, index) => {
            // Дверцы идут парами, ручками друг к другу, как в настоящем шкафу
            const right = index % 2 === 1
            const delay = `${0.25 + index * 0.14}s`
            return (
              <Link
                key={category.slug}
                href={`/catalog?category=${category.slug}`}
                className="niche flex flex-col"
              >
                <span className="niche-room relative block h-36 sm:h-60" aria-hidden>
                  <span className="niche-view">
                    <FurniturePicture
                      slug={category.slug}
                      priority
                      className={`niche-item h-full w-full object-cover ${right ? 'object-[35%_45%]' : 'object-[45%_42%]'}`}
                    />
                  </span>
                  <span
                    className={`front door ${right ? 'door-right' : ''}`}
                    style={{ animationDelay: delay }}
                  />
                </span>
                <span className="front relative flex min-h-[3.25rem] flex-1 items-center px-4 py-2">
                  <span className="display text-[1.0625rem] leading-tight text-white [overflow-wrap:normal] lg:text-xl">
                    {category.name}
                  </span>
                </span>
              </Link>
            )
          })}

          {(
            [
              ['ready_made', dict.home.readyTitle],
              ['custom_order', dict.home.customTitle],
            ] as const
          ).map(([type, title]) => (
            <Link
              key={type}
              href={`/catalog?type=${type}`}
              className="front drawer flex min-h-20 items-end justify-center px-3 pb-4 pt-7 text-center lg:min-h-24 lg:pb-6"
            >
              <span className="display text-[1.0625rem] leading-tight text-white lg:text-xl">{title}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
