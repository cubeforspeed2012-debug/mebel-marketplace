import Link from 'next/link'
import { IconArmchair, IconCrib, IconDesk, IconKitchen, IconSofa, IconWardrobe } from '@/components/furniture-icons'
import { Reveal } from '@/components/reveal'
import { getDictionary } from '@/lib/locale'

export const metadata = {
  title: 'О площадке',
  description:
    'Mebel — площадка мебельных мастеров Ташкента. Покупателю: живые работы и прямой телефон мастера. Мастеру: бесплатная страница, заявки в Telegram, честная статистика.',
}

/* Значки для сетки «почему мастера выбирают» — одной толщины, как весь набор */
const WHY_ICONS = [
  <path key="free" d="M12 3v18M7 7.5c0-1.7 2.2-3 5-3s5 1.3 5 3-2.2 3-5 3-5 1.3-5 3 2.2 3 5 3 5-1.3 5-3" />,
  <path key="tg" d="M21 4 3 11.2l6.2 2.3L11.5 20l3-4.2 4.6 3.4L21 4Z" />,
  <path key="chart" d="M4 19.5h16M7 16v-5M12 16V7M17 16v-3" />,
  <path key="page" d="M6 3.5h9l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1ZM15 3.5v4h4M8.5 12h7M8.5 16h5" />,
  <path key="star" d="M12 3.5 14.7 9l6 .8-4.4 4.2 1.1 6-5.4-2.9L6.6 20l1.1-6L3.3 9.8l6-.8L12 3.5Z" />,
  <path key="hand" d="M4 12.5 9.5 18 20 6.5" />,
]

const CATEGORY_ICONS = [IconKitchen, IconWardrobe, IconSofa, IconCrib, IconDesk, IconArmchair]

export default async function AboutPage() {
  const dict = await getDictionary()
  const t = dict.about

  // Бегущая строка — категории по кругу. Список удвоен, чтобы шов не был виден.
  const ticker = [...Object.values(dict.categories), ...Object.values(dict.categories)]

  return (
    <div className="overflow-x-clip">
      {/* ------------------------------------------------------------------
          Первый экран: крупный заголовок с маркером, две двери и вход
          ------------------------------------------------------------------ */}
      <section className="front wall relative">

        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-12 sm:pt-20">
          <div className="flex items-center justify-between gap-3">
            <div className="eyebrow hidden sm:block">{t.eyebrow}</div>
            <div className="flex shrink-0 gap-2">
              <Link
                href="/auth"
                className="press rounded-xl border border-line px-4 py-2 text-sm font-semibold text-text transition-colors hover:border-white"
              >
                {t.signIn}
              </Link>
              <Link
                href="/auth?mode=signup"
                className="press rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#17289a] transition-opacity hover:opacity-85"
              >
                {t.register}
              </Link>
            </div>
          </div>

          <h1 className="display mt-8 max-w-4xl text-4xl leading-[1.05] text-text sm:text-6xl">
            {t.titleStart} <span className="marker">{t.titleMarker}</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-text-muted">{t.lead}</p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/catalog"
              className="press rounded-xl bg-white px-8 py-4 font-semibold text-[#17289a] transition-opacity hover:opacity-90"
            >
              {t.findMaster}
            </Link>
            <Link
              href="/auth"
              className="press rounded-xl bg-oak px-8 py-4 font-semibold text-oak-ink transition-colors hover:bg-oak-deep"
            >
              {t.becomeMaster}
            </Link>
          </div>
        </div>

        {/* Бегущая строка категорий — между первым экраном и остальным */}
        <div className="oak-inside overflow-hidden py-4">
          <div className="marquee gap-8">
            {ticker.map((name, index) => {
              const Icon = CATEGORY_ICONS[index % CATEGORY_ICONS.length]
              return (
                <span key={`${name}-${index}`} className="flex items-center gap-2 font-semibold">
                  <Icon className="size-5" />
                  {name}
                </span>
              )
            })}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          Кому это: две большие карточки — светлая и лаймовая
          ------------------------------------------------------------------ */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-4 lg:grid-cols-2">
          <Reveal>
            <div className="lift h-full rounded-3xl border border-line bg-paper p-7 sm:p-9">
              <div className="eyebrow text-accent">{t.forBuyer}</div>
              <h2 className="display mt-3 text-2xl leading-tight text-text sm:text-3xl">{t.buyerTitle}</h2>
              <ul className="mt-6 space-y-3">
                {t.buyerPoints.map((point) => (
                  <li key={point} className="flex gap-3 text-text-muted">
                    <Check className="mt-1 size-4 shrink-0 text-accent" />
                    {point}
                  </li>
                ))}
              </ul>
              <Link href="/catalog" className="arrow-out mt-8 inline-flex items-center gap-2 font-semibold text-accent">
                {t.findMaster} <Arrow />
              </Link>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <div className="lift h-full rounded-3xl bg-oak p-7 text-oak-ink sm:p-9">
              <div className="eyebrow text-oak-ink/70">{t.forMaster}</div>
              <h2 className="display mt-3 text-2xl leading-tight sm:text-3xl">{t.masterTitle}</h2>
              <ul className="mt-6 space-y-3">
                {t.masterPoints.map((point) => (
                  <li key={point} className="flex gap-3 text-oak-ink/85">
                    <Check className="mt-1 size-4 shrink-0" />
                    {point}
                  </li>
                ))}
              </ul>
              <Link
                href="/auth"
                className="press mt-8 inline-flex items-center gap-2 rounded-xl bg-oak-ink px-6 py-3 font-semibold text-oak transition-opacity hover:opacity-90"
              >
                {t.becomeMaster} <Arrow />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          Зачем это всё: главное обещание площадки обеим сторонам
          ------------------------------------------------------------------ */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-sand px-7 py-12 sm:px-12 sm:py-14">

            <div className="relative">
              <div className="eyebrow text-accent">{t.winEyebrow}</div>
              <h2 className="display mt-3 max-w-2xl text-3xl leading-tight text-text sm:text-4xl">
                {t.winTitle}
              </h2>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-text-muted">{t.winLead}</p>

              <div className="mt-10 grid gap-6 sm:grid-cols-3">
                {t.winPoints.map((point) => (
                  <div key={point.title} className="border-t-2 border-accent pt-4">
                    <h3 className="display text-lg text-text">{point.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-text-muted">{point.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ------------------------------------------------------------------
          Как это работает: три пронумерованных шага
          ------------------------------------------------------------------ */}
      <section className="border-y border-line bg-cream">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <Reveal>
            <h2 className="display text-3xl text-text">{t.howTitle}</h2>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {t.steps.map((step, index) => (
              <Reveal key={step.title} delay={index * 100}>
                <div className="lift h-full rounded-3xl border border-line bg-paper p-6">
                  <div className="display text-5xl text-accent">
                    {index + 1}
                  </div>
                  <h3 className="display mt-4 text-xl text-text">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-text-muted">{step.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          Почему мастера: сетка из шести причин со значками
          ------------------------------------------------------------------ */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Reveal>
          <h2 className="display text-3xl text-text">{t.whyTitle}</h2>
        </Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {t.why.map((item, index) => (
            <Reveal key={item.title} delay={(index % 3) * 90}>
              <div className="lift h-full rounded-3xl border border-line bg-paper p-6">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" strokeWidth={1.8}
                       stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    {WHY_ICONS[index]}
                  </svg>
                </div>
                <h3 className="display mt-4 text-lg text-text">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">{item.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------------
          Финальный призыв — тёмная плашка с лаймовой кнопкой
          ------------------------------------------------------------------ */}
      <section className="mx-auto max-w-6xl px-4 pb-20">
        <Reveal>
          <div className="relative overflow-hidden front wall rounded-3xl px-7 py-12 sm:px-12 sm:py-16">
            <div className="relative max-w-2xl">
              <h2 className="display text-3xl leading-tight sm:text-4xl">{t.ctaTitle}</h2>
              <p className="mt-4 text-lg leading-relaxed text-text-muted">{t.ctaText}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/auth"
                  className="press rounded-xl bg-oak px-8 py-4 font-semibold text-oak-ink transition-colors hover:bg-oak-deep"
                >
                  {t.ctaButton}
                </Link>
                <Link
                  href="/catalog"
                  className="press rounded-xl border border-line px-8 py-4 font-semibold text-text transition-colors hover:border-white"
                >
                  {t.ctaSecondary}
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  )
}

function Check({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" strokeWidth={2.4}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 12.5 9.5 18 20 6.5" />
    </svg>
  )
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" strokeWidth={2.2}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  )
}
