/**
 * Комната для каждого раздела вместо рисованных значков.
 *
 * Собрана в 3D из снимков настоящих материалов (Poly Haven, CC0): дуб,
 * кирпич, штукатурка, велюр. Это оформление, а не чья-то работа, поэтому
 * в карточках товаров её быть не должно.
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
  sizes = '(min-width: 1024px) 420px, 50vw',
}: {
  slug: string
  className?: string
  /** Видна сразу при заходе — грузим без ожидания прокрутки */
  priority?: boolean
  sizes?: string
}) {
  // Новый раздел без своей картинки получает диван, а не пустое место
  const name = PICTURES[slug] ?? 'sofa'
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/furniture/${name}.webp`}
      srcSet={`/furniture/${name}-s.webp 480w, /furniture/${name}.webp 918w`}
      sizes={sizes}
      alt=""
      width={918}
      height={612}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
    />
  )
}
