import Link from 'next/link'
import { FurniturePicture } from '@/components/furniture-picture'
import { getDictionary } from '@/lib/locale'

export const metadata = {
  title: 'О площадке',
  description:
    'Мебельщики Ташкента на одном сайте. Смотрите их работы и звоните сами. Мастеру — бесплатная страница и заявки в Telegram.',
}

export default async function AboutPage() {
  const dict = await getDictionary()
  const t = dict.about

  return (
    <>
      <section className="wall">
        <div className="mx-auto grid max-w-[1500px] grid-cols-1 gap-[3px] pb-[3px] lg:grid-cols-[7fr_6fr]">
          <div className="front px-4 pb-12 pt-10 sm:px-10 sm:pt-16 lg:pb-20">
            <h1 className="display max-w-xl text-4xl leading-[1.08] text-text sm:text-5xl">
              {t.title}
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-text-muted">{t.lead}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link href="/catalog" className="press rounded-xl bg-[#fcfbf8] px-7 py-4 font-semibold text-[#1b2f6c]">
                {t.findMaster}
              </Link>
              <Link href="/auth" className="font-semibold text-text underline underline-offset-4">
                {t.signIn}
              </Link>
            </div>
          </div>
          <div className="niche-room relative min-h-64">
            <span className="niche-view">
              <FurniturePicture slug="kitchens" priority className="h-full w-full object-cover" />
            </span>
          </div>
        </div>
      </section>

      {/* Как это работает: это и правда порядок действий, поэтому с номерами */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <h2 className="display text-3xl text-text">{t.howTitle}</h2>
        <ol className="mt-8 border-t border-line-dark">
          {t.steps.map((step, index) => (
            <li
              key={step.title}
              className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-b border-line-dark py-6 sm:grid-cols-[4rem_14rem_1fr] sm:items-baseline"
            >
              <span className="display text-3xl text-accent">{index + 1}</span>
              <h3 className="display text-xl text-text">{step.title}</h3>
              <p className="col-start-2 mt-2 max-w-xl leading-relaxed text-text-muted sm:col-start-3 sm:mt-0">
                {step.text}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Мастерам: снимок мастерской и короткий перечень условий */}
      <section className="oak-inside">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:py-20 lg:grid-cols-[5fr_7fr]">
          <div>
            <h2 className="display text-3xl leading-tight sm:text-4xl">{t.masterTitle}</h2>
            <p className="mt-4 text-lg leading-relaxed">{t.masterText}</p>
            <Link
              href="/auth"
              className="press mt-7 inline-block rounded-xl bg-oak-ink px-7 py-4 font-semibold text-white"
            >
              {t.becomeMaster}
            </Link>
          </div>
          <dl className="flat bg-paper px-5 text-base-text sm:px-8" data-theme="light">
            {t.why.map((item) => (
              <div key={item.title} className="border-b border-line py-5 last:border-0 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-6">
                <dt className="font-bold text-text">{item.title}</dt>
                <dd className="mt-1 leading-relaxed text-text-muted sm:mt-0">{item.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <h2 className="display max-w-2xl text-3xl leading-tight text-text">{t.moneyTitle}</h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-text-muted">{t.moneyText}</p>
      </section>
    </>
  )
}
