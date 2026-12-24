'use client'

import Link from 'next/link'
import { FavoriteButton } from '@/components/favorite-button'
import { IconArmchair } from '@/components/furniture-icons'
import { Stars } from '@/components/stars'
import { useDict } from '@/components/locale-provider'
import { label as attrLabel, sizeLine } from '@/lib/attributes'
import { districtIn, priceIn } from '@/lib/i18n'
import type { ProductCard as ProductCardType } from '@/lib/types'

/**
 * Карточка товара — как страница мебельного каталога:
 * фото на белом, под ним спецификация: что это, сколько, кто делает.
 */
export function ProductCard({
  product,
  favorite = false,
}: {
  product: ProductCardType
  favorite?: boolean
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
      className="lift edged group flex flex-col overflow-hidden rounded-[var(--radius)] border border-line bg-paper"
    >
      <div className="relative aspect-square overflow-hidden bg-sand sm:aspect-4/3">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-text-muted">
            <IconArmchair className="size-10 opacity-60" strokeWidth={1.3} />
            <span className="text-xs">{dict.common.noPhoto}</span>
          </div>
        )}

        {/* Сердечко поверх фото — как во всех каталогах */}
        <span className="absolute right-2.5 top-2.5 z-10">
          <FavoriteButton productId={product.id} active={favorite} />
        </span>

        {isBoosted && (
          <span className="absolute left-0 top-3 rounded-r-[4px] bg-oak px-2.5 py-1 text-xs font-bold text-oak-ink">
            TOP
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        {/* Цена первой: по ней сравнивают, пробегая каталог глазами */}
        <div className="display text-[1.0625rem] leading-tight text-text sm:text-xl">
          {priceIn(dict, product.price, product.price_from)}
        </div>

        <h3 className="mt-1.5 line-clamp-2 font-medium leading-snug text-text">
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
