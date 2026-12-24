import Link from 'next/link'
import { FurniturePicture } from '@/components/furniture-picture'

/**
 * Страница не нашлась. Раньше здесь показывался голый системный экран
 * с надписью на английском — человек думал, что сайт сломался.
 * Теперь это обычная страница сайта, с которой есть куда уйти.
 */
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <FurniturePicture slug="bedroom-living" className="mx-auto h-auto w-full max-w-sm" />

      <h1 className="display mt-8 text-2xl text-text">Такой страницы нет</h1>

      <p className="mt-3 leading-relaxed text-text-muted">
        Возможно, мастер снял объявление или в ссылке опечатка.
        Посмотрите каталог — там вся мебель, которая есть сейчас.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/catalog"
          className="press rounded-xl bg-accent px-7 py-3 font-semibold text-white transition-colors hover:bg-accent-deep"
        >
          В каталог
        </Link>
        <Link
          href="/"
          className="press rounded-xl border border-line px-7 py-3 font-semibold text-text transition-colors hover:border-accent"
        >
          На главную
        </Link>
      </div>
    </div>
  )
}
