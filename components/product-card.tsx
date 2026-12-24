'use client'

import Link from 'next/link'
import { FavoriteButton } from '@/components/favorite-button'
import { Stars } from '@/components/stars'
import { useDict } from '@/components/locale-provider'
import { label as attrLabel, sizeLine } from '@/lib/attributes'
import { districtIn, priceIn } from '@/lib/i18n'
import type { ProductCard as ProductCardType } from '@/lib/types'

/**
 * Карточка товара — как страница мебельного каталога:
 * фото, под ним подпись: сколько, что это, кто делает. Без рамок
 * вокруг: сетку держат сами снимки.
 */
export function ProductCard({
  product,
  favorite = false,
  large = false,
}: {
  product: ProductCardType
  favorite?: boolean
  /** Первая работа на главной крупнее остальных */
  large?: boolean
}) {
  const dict = useDict()
  const image = product.product_images?.[0]?.url
  const company = product.companies
  const isBoosted = product.boosted_until && new Date(product.boosted_until) > new Date()
  // Материал · стиль · размер — то, по чему сравнивают, не открывая карточку
  const lang = dict.code === 'uz' ? 'uz' : 'ru'
  const specs = [
    attrLabel('material', product.attributes?.material, lang),
    attrLabel('style', product.attributes?.style, lang),
    sizeLine(product.attributes),
  ].filter(Boolean)

  return (
    <Link
      href={`/product/${product.id}`}
      className={`group flex flex-col ${large ? 'col-span-2 lg:row-span-2' : ''}`}
    >
      <div className={`relative overflow-hidden rounded-[2px] bg-sand ${large ? 'aspect-4/3 lg:aspect-auto lg:min-h-96 lg:flex-1' : 'aspect-square sm:aspect-4/3'}`}>
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={product.title}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-text-muted">
            <span className="text-sm">{dict.common.noPhoto}</span>
          </div>
        )}

        {/* Сердечко поверх фото — как во всех каталогах */}
        <span className="absolute right-2.5 top-2.5 z-10">
          <FavoriteButton productId={product.id} active={favorite} />
        </span>

        {isBoosted && (
          <span className="absolute left-0 top-3 bg-oak px-2.5 py-1 text-xs font-bold text-oak-ink">
            TOP
          </span>
        )}
      </div>

      <div className={`flex flex-col pt-3 ${large ? '' : 'flex-1'}`}>
        {/* Цена первой: по ней сравнивают, пробегая каталог глазами */}
        <div className="display text-[1.0625rem] leading-tight text-text sm:text-xl">
          {priceIn(dict, product.price, product.price_from)}
        </div>

        <h3 className="mt-1.5 line-clamp-2 leading-snug text-text underline-offset-4 group-hover:underline">
          {product.title}
        </h3>

        {product.type && (
          <div className="mt-1 text-xs text-text-muted">{dict.productTypes[product.type]}</div>
        )}

        {specs.length > 0 && (
          <div className="mt-1.5 truncate text-xs text-text-muted">{specs.join(' · ')}</div>
        )}

        <div className="mt-auto pt-3 text-sm text-text-muted">
          <div className="truncate">
            {company?.name}
            {company?.district && <span> · {districtIn(dict, company.district)}</span>}
          </div>
          {/* Звёзды мастера — появляются, когда есть хоть один отзыв */}
          {company && (
            <Stars value={Number(company.rating_avg)} count={company.rating_count} emptyLabel={dict.reviews.none} className="mt-1" />
          )}
        </div>
      </div>
    </Link>
  )
}
