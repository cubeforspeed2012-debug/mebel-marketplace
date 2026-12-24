/**
 * Объёмная мебель вместо рисованных значков.
 *
 * Картинки сделаны в 3D под цвета сайта, фон прозрачный, тень своя —
 * поэтому предмет одинаково стоит и на дубовой полке, и на белой карточке.
 * Лежат в public/furniture, обычным <img>: пережимать их на лету незачем.
 */
const PICTURES: Record<string, string> = {
  kitchens: 'kitchen',
  'bedroom-living': 'sofa',
  office: 'office',
  kids: 'kids',
}

export function FurniturePicture({
  slug,
  className,
  priority = false,
}: {
  slug: string
  className?: string
  /** Видна сразу при заходе — грузим без ожидания прокрутки */
  priority?: boolean
}) {
  // Новый раздел без своей картинки получает диван, а не пустое место
  const name = PICTURES[slug] ?? 'sofa'
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/furniture/${name}.webp`}
      alt=""
      width={640}
      height={480}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
    />
  )
}
