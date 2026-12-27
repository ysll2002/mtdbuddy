import TrackedCta from './TrackedCta';

/** On the Self Assessment calculators: people in MTD have a second job in
 *  January and February (E-261227-10). */
export default function JanuaryMtdLink({ placement }: { placement: string }) {
  return (
    <div className="mt-10 p-5 rounded-2xl" style={{ backgroundColor: '#F7F2E9', color: '#4A4035', lineHeight: 1.6 }}>
      <p className="font-semibold" style={{ color: '#1C1208' }}>Self-employed or a landlord?</p>
      <p className="text-sm mt-1">
        Making Tax Digital may add a quarterly update, due by 7 February 2027.{' '}
        <TrackedCta href="/tax-return-january-2027-and-mtd" placement={`january_tools_${placement}`} style={{ color: '#A04E1C', fontWeight: 600 }}>See what you need to send, and when</TrackedCta>.
      </p>
    </div>
  );
}
