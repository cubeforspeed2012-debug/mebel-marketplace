import Link from 'next/link'
import { CabinetWall } from '@/components/cabinet-wall'
import { FurniturePicture } from '@/components/furniture-picture'
import { ProductCard } from '@/components/product-card'
import { FALLBACK_CATEGORIES } from '@/lib/constants'
import { getDictionary } from '@/lib/locale'
import { getFavoriteIds } from '@/lib/favorites'
import { createClient, currentUser } from '@/lib/supabase/server'
import type { Category, ProductCard as ProductCardType } from '@/lib/types'

export const revalidate = 300

async function getHomeData() {
  try {
    const supabase = await createClient()

    const [categoriesResult, productsResult] = await Promise.all([
      supabase
        .from('categories')
        .select('id, slug, name, name_uz, vertical, sort_order')
        .eq('vertical', 'furniture')
        .order('sort_order'),
      supabase
        .from('products')
        .select(
          `id, company_id, category_id, slug, title, description, type, price,
           price_from, currency, status, boosted_until, views_count, created_at,
           companies!inner (id, name, slug, district, has_phone, rating_avg, rating_count, work_type),
           product_images (id, product_id, url, sort_order),
           categories (id, name, slug), attributes`,
        )
        .eq('status', 'active')
        .order('boosted_until', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .limit(13),
    ])

    return {
      categories: (categoriesResult.data ?? []) as Category[],
      products: (productsResult.data ?? []) as unknown as ProductCardType[],
    }
  } catch {
    return { categories: [] as Category[], products: [] as ProductCardType[] }
  }
}

/** Вошёл человек или нет — от этого зависит, звать ли его регистрироваться. */
async function isSignedIn() {
  try {
    const user = await currentUser()
    return Boolean(user)
  } catch {
    return false
  }
}

export default async function HomePage() {
  const dict = await getDictionary()
  const signedIn = await isSignedIn()
  const { categories, products } = await getHomeData()
  const favorites = await getFavoriteIds()

  // Названия категорий в базе лежат на двух языках — берём по языку страницы
  const categoryLinks = categories.length
    ? categories.map((c) => ({
        slug: c.slug ?? String(c.id),
        name: (dict.code === 'uz' ? c.name_uz : c.name) ?? c.name,
      }))
    : FALLBACK_CATEGORIES.map((c) => ({
        slug: c.slug,
        name: (dict.categories as Record<string, string>)[c.slug] ?? c.name,
      }))

  return (
    <>
      <CabinetWall dict={dict} categories={categoryLinks} />

      {/* Мебель мастеров — главное, ради чего человек открыл площадку */}
      <section className="mx-auto max-w-6xl px-4 pb-14 pt-10">
        <div className="mb-5 flex items-end justify-between gap-3">
          <h2 className="display text-2xl text-text sm:text-3xl">{dict.home.freshTitle}</h2>
          <Link href="/catalog" className="text-sm font-semibold text-accent hover:underline">
            {dict.home.allCatalog}
          </Link>
        </div>

        {products.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                favorite={favorites.has(product.id)}
                large={index === 0}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-line bg-paper p-12 text-center">
            <FurniturePicture slug="bedroom-living" className="mx-auto h-auto w-full max-w-sm" />
            <p className="mt-5 text-text-muted">{dict.home.empty}</p>
            <Link
              href="/dashboard"
              className="press mt-5 inline-block rounded-xl bg-accent px-6 py-3 font-semibold text-white transition-colors hover:bg-accent-deep"
            >
              {dict.home.emptyAction}
            </Link>
          </div>
        )}
      </section>

      {/* Две стороны площадки. Вошедшему это не нужно — он уже внутри. */}
      {!signedIn && (
        <section className="wall">
          <div className="mx-auto grid max-w-[1500px] grid-cols-1 gap-[3px] py-[3px] lg:grid-cols-[8fr_5fr]">
            {/* Мастерам — открытая полка: здесь будет их работа */}
            <div className="oak-inside px-6 py-12 sm:px-12 sm:py-16">
              <h2 className="display max-w-xl text-3xl leading-[1.05] sm:text-5xl">
                {dict.banner.sellerTitle}
              </h2>
              <p className="mt-5 max-w-lg text-lg leading-relaxed">{dict.banner.sellerText}</p>
              <Link
                href="/auth"
                className="press mt-8 inline-block rounded-xl bg-oak-ink px-7 py-4 text-center font-semibold text-white"
              >
                {dict.banner.sellerAction}
              </Link>
              <p className="mt-3 text-sm">{dict.banner.sellerNote}</p>
            </div>

            <div className="front flex flex-col justify-center px-6 py-12 sm:px-10">
              <h2 className="display text-2xl leading-tight text-text">{dict.banner.buyerTitle}</h2>
              <p className="mt-4 leading-relaxed text-text-muted">{dict.home.buyText}</p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
                <Link
                  href="/auth?role=buyer"
                  className="press rounded-xl bg-[#fcfbf8] px-6 py-3.5 font-semibold text-[#1b2f6c]"
                >
                  {dict.home.buyAction}
                </Link>
                <Link href="/about" className="font-semibold text-text underline underline-offset-4">
                  {dict.about.howTitle}
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  )
}
