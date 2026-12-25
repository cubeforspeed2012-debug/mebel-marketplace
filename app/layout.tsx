import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { Bitter, Golos_Text } from 'next/font/google'
import Link from 'next/link'
import { Suspense } from 'react'
import { HeaderNav } from '@/components/header-nav'
import { HideOnTg } from '@/components/hide-on-tg'
import { InstallApp } from '@/components/install-app'
import { LanguageSwitcher } from '@/components/language-switcher'
import { LocaleProvider } from '@/components/locale-provider'
import { RouteProgress } from '@/components/route-progress'
import { ThemeToggle } from '@/components/theme-toggle'
import { TabBar } from '@/components/tab-bar'
import { Intro } from '@/components/intro'
import { Logo } from '@/components/logo'
import { NewsBar } from '@/components/news-bar'
import { SupportBar } from '@/components/support-bar'
import type { Dict } from '@/lib/i18n'
import { getLocale } from '@/lib/locale'
import { clientDict, getDict } from '@/lib/i18n'
import { latestNews } from '@/lib/news'
import { SITE_URL } from '@/lib/constants'
import { createClient, currentUser } from '@/lib/supabase/server'
import './globals.css'

const golos = Golos_Text({
  variable: '--font-golos',
  subsets: ['latin', 'cyrillic'],
})

const bitter = Bitter({
  variable: '--font-bitter',
  subsets: ['latin', 'cyrillic'],
  weight: ['700', '800'],
})

// Тема светлая — иначе браузер с «тёмным режимом» перекрашивает сайт сам
export const viewport = {
  colorScheme: 'light' as const,
  themeColor: '#f8f7f3',
}

/** Экраны айфонов: ширина, высота, плотность */
const SPLASH = [
  [440, 956, 3], [420, 912, 3], [402, 874, 3], [430, 932, 3], [393, 852, 3], [428, 926, 3],
  [390, 844, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2], [375, 667, 2],
] as const

export const metadata: Metadata = {
  // Без этого ссылка, отправленная в Telegram, приходит без картинки:
  // относительные адреса мессенджеры не понимают.
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Mebel — мебель на заказ и готовая мебель в Ташкенте',
    template: '%s · Mebel',
  },
  description:
    'Каталог мебельных мастеров и фабрик Ташкента. Кухни, спальни, офисная и детская мебель — готовая и на заказ. Сравните работы и позвоните напрямую.',
  keywords: ['мебель Ташкент', 'мебель на заказ', 'кухни на заказ', 'mebel Toshkent'],
  applicationName: 'Mebel',
  appleWebApp: {
    capable: true,
    title: 'Mebel',
    statusBarStyle: 'black-translucent',
    // Айфон до загрузки показывает эту картинку, иначе — белый экран.
    // Нужна своя под каждый размер, вписывать он не умеет.
    startupImage: SPLASH.map(([w, h, r]) => ({
      url: `/splash/${w * r}x${h * r}.png`,
      media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
    })),
  },
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  // Как выглядит ссылка, когда мастер кидает её клиенту в Telegram
  openGraph: {
    type: 'website',
    siteName: 'Mebel',
    locale: 'ru_RU',
    url: SITE_URL,
    title: 'Mebel — мебель на заказ и готовая мебель в Ташкенте',
    description:
      'Каталог мебельных мастеров и фабрик Ташкента. Кухни, спальни, офисная и детская мебель — готовая и на заказ.',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'Mebel' }],
  },
  // «./» — адрес самой страницы. Стояло «/», и каждая работа и мастерская
  // говорила Google, что она копия главной: в поиск попадала одна главная.
  alternates: { canonical: './' },
}

function Header({
  dict,
  signedIn,
  theme,
}: {
  dict: Dict
  signedIn: boolean
  theme: 'dark' | 'light'
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4">
        <Link href="/" className="flex shrink-0 items-center">
          <Logo className="h-6" />
        </Link>

        <Suspense fallback={null}>
          <HeaderNav />
        </Suspense>

        <div className="ml-auto flex items-center gap-2">
          {/* Вошедшему звать регистрироваться незачем — ведём в его кабинет */}
          {signedIn ? (
            <Link
              href="/catalog"
              className="press rounded-xl bg-sand px-4 py-2 text-sm text-text transition-colors hover:bg-accent-soft md:hidden"
            >
              {dict.nav.catalog}
            </Link>
          ) : (
            <>
              <Link
                href="/auth"
                className="hidden rounded-xl px-4 py-2 text-sm text-text-muted transition-colors hover:text-text sm:block"
              >
                {dict.nav.signIn}
              </Link>
              <Link
                href="/dashboard"
                className="press hidden whitespace-nowrap rounded-[var(--radius)] bg-accent px-3 py-2 text-[0.8125rem] font-semibold text-white transition-colors duration-200 hover:bg-accent-deep sm:block sm:px-4 sm:text-sm"
              >
                {dict.nav.postFurniture}
              </Link>
            </>
          )}
          <LanguageSwitcher />
          <ThemeToggle initial={theme} />
        </div>
      </div>
    </header>
  )
}

function Footer({ dict }: { dict: Dict }) {
  return (
    <footer data-theme="dark" className="cap bg-ink-deep text-text-muted">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-10 sm:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Logo className="mb-4 h-7" />
            <p className="max-w-xs text-sm leading-relaxed">
              {dict.footer.about}
            </p>
          </div>

          <div>
            <div className="eyebrow mb-3 text-text">{dict.footer.buyers}</div>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/catalog" className="transition-colors hover:text-text">
                  {dict.footer.catalog}
                </Link>
              </li>
              <li>
                <Link href="/companies" className="transition-colors hover:text-text">
                  {dict.footer.allMasters}
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition-colors hover:text-text">
                  {dict.nav.about}
                </Link>
              </li>
              <li>
                <Link href="/auth?role=buyer" className="transition-colors hover:text-text">
                  {dict.footer.account}
                </Link>
              </li>
              <li>
                <Link href="/news" className="transition-colors hover:text-text">
                  {dict.news.title}
                </Link>
              </li>
              <li>
                <Link href="/support" className="transition-colors hover:text-text">
                  {dict.code === 'uz' ? 'Yordam' : 'Поддержка'}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-text">
                  {dict.footer.terms}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="transition-colors hover:text-text">
                  {dict.footer.privacy}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <div className="eyebrow mb-3 text-text">{dict.footer.masters}</div>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/dashboard" className="transition-colors hover:text-text">
                  {dict.footer.postFurniture}
                </Link>
              </li>
              <li>
                <Link href="/auth" className="transition-colors hover:text-text">
                  {dict.footer.sellerSignIn}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-line pt-6 text-sm">
          © {new Date().getFullYear()} Mebel · {dict.footer.city}
        </div>
      </div>
    </footer>
  )
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  const dict = getDict(locale)
  // Спрашиваем заранее, ответ понадобится в конце: так запрос идёт вместе с остальными
  const newsRequest = latestNews(locale)

  // Тема из куки — страница сразу приходит в нужном цвете, без мигания
  let theme: 'dark' | 'light' = 'light'
  try {
    const store = await cookies()
    if (store.get('theme')?.value === 'dark') theme = 'dark'
  } catch {
    theme = 'light'
  }

  // Администратору в нижнем меню нужна кнопка панели управления,
  // а вошедшему человеку не нужны призывы зарегистрироваться
  let isAdmin = false
  let isSeller = false
  let signedIn = false
  let role: 'guest' | 'buyer' | 'seller' | 'admin' = 'guest'
  let newOrders = 0
  let pending = 0
  let openTickets = 0
  try {
    const supabase = await createClient()
    const user = await currentUser()

    signedIn = Boolean(user)

    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle()
      isAdmin = profile?.role === 'admin'
      role = profile?.role === 'admin' ? 'admin' : profile?.role === 'seller' ? 'seller' : 'buyer'

      // Кнопка «Мои работы» появляется, когда мастерская уже заведена:
      // раньше вести туда некуда — сначала профиль мастерской
      if (profile?.role === 'seller') {
        const { data: own } = await supabase
          .from('companies')
          .select('id')
          .eq('owner_user_id', user.id)
          .limit(1)
        const companyId = own?.[0]?.id
        isSeller = Boolean(companyId)

        // Цифра новых заказов — прямо на значке в нижнем меню
        if (companyId) {
          const { count } = await supabase
            .from('orders')
            .select('id', { count: 'exact', head: true })
            .eq('company_id', companyId)
            .eq('status', 'new')
          newOrders = count ?? 0
        }
      }

      // Сколько всего ждёт решения — видно с любой страницы.
      // Работы считаем вместе с мастерскими: их добавляют постоянно,
      // и очередь из непроверенных работ важнее разобрать вовремя.
      if (isAdmin) {
        const [companiesPending, productsPending, ticketsOpen] = await Promise.all([
          supabase
            .from('companies')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'pending'),
          supabase
            .from('products')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'pending'),
          supabase
            .from('support_tickets')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'open'),
        ])
        pending = (companiesPending.count ?? 0) + (productsPending.count ?? 0)
        openTickets = ticketsOpen.count ?? 0
      }
    }
  } catch {
    isAdmin = false
    isSeller = false
    signedIn = false
    role = 'guest'
    newOrders = 0
    pending = 0
    openTickets = 0
  }

  const news = await newsRequest

  return (
    <html
      lang={locale}
      data-theme={theme}
      // Заставка до загрузки React ставит на html свою метку — это не ошибка
      suppressHydrationWarning
      className={`${golos.variable} ${bitter.variable} h-full antialiased`}
    >
      {/* Отступ снизу — под нижнее меню: оно висит поверх и иначе закрыло бы подвал */}
      <body className="flex min-h-full flex-col font-sans pb-[calc(4rem+env(safe-area-inset-bottom))]">
        <Intro />
        <LocaleProvider dict={clientDict(dict)}>
          <Suspense fallback={null}>
            <RouteProgress />
          </Suspense>
          <HideOnTg>
            <Header dict={dict} signedIn={signedIn} theme={theme} />
            <SupportBar />
            {news && <NewsBar id={news.id} title={news.title} />}
            {/* Предложение поставить на домашний экран — там, где его видно сразу */}
            <InstallApp />
          </HideOnTg>

          <main className="animate-page flex-1">{children}</main>

          <HideOnTg>
            <Footer dict={dict} />
          </HideOnTg>

          {/* Нижнее меню — на каждой странице, и на телефоне, и на компьютере */}
          <Suspense fallback={null}>
            {/* Мастер без мастерской видит меню покупателя: его разделов ещё нет */}
            <TabBar
              role={role === 'seller' && !isSeller ? 'buyer' : role}
              newOrders={newOrders}
              pending={pending}
              openTickets={openTickets}
            />
          </Suspense>
        </LocaleProvider>
      </body>
    </html>
  )
}
