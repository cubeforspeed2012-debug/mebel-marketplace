/** Проверка фотографий перед загрузкой в хранилище. Одна на все формы. */

const EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'avif', 'gif']
const MAX_BYTES = 5 * 1024 * 1024

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  heic: 'image/heic', heif: 'image/heif', avif: 'image/avif', gif: 'image/gif',
}

export type CheckedPhoto = { ext: string; contentType: string } | { error: string }

/**
 * Фотография это или нет. Смотрим на тип и на расширение: айфон иногда
 * присылает снимок без типа. SVG и HTML не берём — это не фото, а документы,
 * внутри которых может лежать чужой скрипт.
 */
export function checkPhoto(file: File): CheckedPhoto {
  if (file.size > MAX_BYTES) {
    return { error: `Фото «${file.name}» больше 5 МБ — уменьшите и попробуйте снова` }
  }

  const byName = /\.([a-z0-9]{2,5})$/i.exec(file.name)?.[1]?.toLowerCase() ?? ''
  const byType = /^image\/([a-z0-9]+)$/i.exec(file.type)?.[1]?.toLowerCase() ?? ''
  const typeKnown = EXTENSIONS.includes(byType)

  if (file.type && file.type !== 'application/octet-stream' && !typeKnown) {
    return { error: `«${file.name}» — не фотография. Подойдут JPG, PNG, WEBP или снимок с телефона` }
  }

  const ext = typeKnown ? (byType === 'jpeg' ? 'jpg' : byType) : EXTENSIONS.includes(byName) ? byName : ''
  if (!ext) {
    return { error: `«${file.name}» — не фотография. Подойдут JPG, PNG, WEBP или снимок с телефона` }
  }

  return { ext, contentType: TYPES[ext] }
}

/** Ссылка ведёт в наше хранилище, а не на чужой сайт. */
export function isOwnMedia(url: string): boolean {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  return Boolean(base) && url.startsWith(`${base}/storage/v1/object/public/company-media/`)
}
