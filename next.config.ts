import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';
import { MERGED_ARTICLES } from './lib/merged-articles';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  poweredByHeader: false,

  // Vercel exposes the commit a deployment was built from, but not when the
  // build ran — and "which commit" and "how stale" are different questions.
  // Stamped at build time so lib/deployment.ts can answer both. Public because
  // it is already public: it is the build date of code anyone can fetch.
  env: {
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString(),
  },

  async headers() {
    return [
      {
        // The embeddable widgets are the one part of this site that is meant to
        // be framed by other sites. The rule below leaves them out.
        source: '/embed/:path*',
        headers: [{ key: 'Content-Security-Policy', value: 'frame-ancestors *' }],
      },
      {
        // Nobody else may put the rest of the site in a frame (the sign-in and
        // filing pages above all), and files are only used as what they are.
        source: '/((?!embed/).*)',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },

  async redirects() {
    return [
      // Old staging host: always forwards to the new one (staging only).
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'staging.easytax.vip' }],
        destination: 'https://staging.mtdbuddy.com/:path*',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.mtdbuddy.com' }],
        destination: 'https://mtdbuddy.com/:path*',
        permanent: true,
      },
      // The old domain. Until mtdbuddy.com is live, www.easytax.vip keeps
      // going to easytax.vip. Set REDIRECT_OLD_DOMAIN=1 in Vercel (production)
      // once mtdbuddy.com serves the site: then every easytax.vip URL
      // permanently redirects (308, keeps the method) to the same path on
      // mtdbuddy.com.
      ...(process.env.REDIRECT_OLD_DOMAIN === '1'
        ? ['easytax.vip', 'www.easytax.vip'].map((value) => ({
            source: '/:path*',
            has: [{ type: 'host' as const, value }],
            destination: 'https://mtdbuddy.com/:path*',
            permanent: true,
          }))
        : [{
            source: '/:path*',
            has: [{ type: 'host' as const, value: 'www.easytax.vip' }],
            destination: 'https://easytax.vip/:path*',
            permanent: true,
          }]),
      // The old /onboarding mock asked for a Government Gateway ID and
      // password. MTD Buddy only connects to HMRC through HMRC's own sign-in
      // (OAuth), so the page is gone and the path goes to the dashboard.
      {
        source: '/onboarding',
        destination: '/dashboard',
        permanent: true,
      },
      ...Object.entries(MERGED_ARTICLES).map(([from, to]) => ({
        source: `/tax-tips/${from}`,
        destination: `/tax-tips/${to}`,
        permanent: true,
      })),
      {
        source: '/privacy-policy',
        destination: '/privacy',
        permanent: true,
      },
      {
        source: '/terms-conditions',
        destination: '/terms',
        permanent: true,
      },
      {
        source: '/dashboard/tax',
        destination: '/dashboard/individual',
        permanent: true,
      },
      {
        source: '/dashboard/tax/:path*',
        destination: '/dashboard/individual/:path*',
        permanent: true,
      },
      {
        source: '/dashboard/individual/reconcile',
        destination: '/dashboard/reconcile',
        permanent: true,
      },
      {
        source: '/dashboard/company/reconcile',
        destination: '/dashboard/reconcile',
        permanent: true,
      },
      {
        source: '/dashboard/individual/banking',
        destination: '/dashboard/banking',
        permanent: true,
      },
      {
        source: '/dashboard/company/banking',
        destination: '/dashboard/banking',
        permanent: true,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
