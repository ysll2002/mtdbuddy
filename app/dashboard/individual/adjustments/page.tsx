import { redirect } from 'next/navigation';

// The yearly allowances, adjustments and other income are asked on the year-end
// page (step 3). Old links and bookmarks to this page go there.
export default async function AdjustmentsPage({ searchParams }: { searchParams: Promise<{ taxYear?: string }> }) {
  const { taxYear } = await searchParams;
  redirect(`/dashboard/individual/year-end${typeof taxYear === 'string' && /^\d{4}-\d{2}$/.test(taxYear) ? `?taxYear=${taxYear}` : ''}`);
}
