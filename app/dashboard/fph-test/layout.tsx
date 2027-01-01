import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { IS_HMRC_PRODUCTION } from '@/lib/hmrc-env';

// Gives this dashboard route its own <title> (WCAG 2.4.2 Page Titled); the
// root layout's template appends "| MTD Buddy".
export const metadata: Metadata = {
  title: 'Fraud prevention headers test',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  // For testing against HMRC's sandbox only.
  if (IS_HMRC_PRODUCTION) notFound();
  return children;
}
