import type { NextConfig } from "next";

/*
 * Заголовки безопасности на каждую страницу.
 *
 * frame-ancestors — кто может открыть нас внутри своей страницы. Нужны только
 * мы сами и Telegram (там живёт мини-приложение). Без этого чужой сайт мог
 * спрятать наш кабинет под своей кнопкой и ловить нажатия мастера.
 */
const securityHeaders = [
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org; base-uri 'self'; object-src 'none'" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
  experimental: {
    // Фото уходят на сервер вместе с формой товара: по умолчанию сюда
    // пролезает только 1 МБ, а снимок с телефона весит больше.
    serverActions: { bodySizeLimit: '25mb' },
  },
};

export default nextConfig;
