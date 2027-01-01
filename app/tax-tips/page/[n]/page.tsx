import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ArticleIndex from '../../_components/ArticleIndex';
import { getArticlePage } from '../../_lib/articles';
import { pageTitle } from '@/lib/seo-meta';

// Pages 2..N of the Tax Tips archive.
//
// Page 1 lives at /tax-tips (not /tax-tips/page/1) so there is exactly one URL
// for the index and no duplicate-content split.

// Rendered on request like the rest of the site, which reads the language
// cookie. Left to Next to find out, a build that saw no articles (an empty or
// unreachable database) took the route for a static one, and every page of it
// then failed with a 500.
export const dynamic = 'force-dynamic';

function parsePage(n: string): number | null {
  if (!/^\d+$/.test(n)) return null;
  const page = Number(n);
  // Page 1 is /tax-tips; serving it here too would duplicate the index.
  return page >= 2 ? page : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ n: string }>;
}): Promise<Metadata> {
  const { n } = await params;
  const page = parsePage(n);
  if (!page) return {};

  return {
    title: pageTitle(`Tax Tips & Insights — page ${page}`),
    // Pages 1–5 all carried the identical description, which is the one
    // duplicate-description cluster the 2026-09-14 crawl found. Naming the
    // page is enough to make each distinct, and it is honest about what the
    // URL is: an archive slice, not another topic.
    description:
      `UK tax tips, HMRC updates and Self Assessment guidance for freelancers and self-employed professionals. Page ${page} of the archive.`,
    alternates: { canonical: `https://mtdbuddy.com/tax-tips/page/${page}` },
  };
}

export default async function TaxTipsPaginated({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const page = parsePage(n);
  if (!page) notFound();

  const { articles, total, totalPages } = await getArticlePage(page);
  if (page > totalPages) notFound();

  return <ArticleIndex articles={articles} page={page} totalPages={totalPages} total={total} />;
}
