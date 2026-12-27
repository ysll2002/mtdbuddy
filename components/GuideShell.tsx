import type { CSSProperties, ReactNode } from 'react';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';

// The frame for a plain guide page: header, one column of prose, footer.
export const guideH2: CSSProperties = { fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.25 };
export const guideText: CSSProperties = { color: '#4A4035', lineHeight: 1.7 };
export const guideLink: CSSProperties = { color: '#A04E1C', fontWeight: 600 };

export default function GuideShell({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <h1 style={{ ...guideH2, fontSize: 'clamp(1.75rem, 5vw, 2.6rem)', lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '1rem' }}>{title}</h1>
        <div className="text-base sm:text-lg" style={guideText}>{intro}</div>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

/** A small table that scrolls sideways on a phone instead of squashing. */
export function GuideTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm" style={{ borderCollapse: 'collapse', minWidth: '500px' }}>
        <thead>
          <tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}>
            {head.map(h => <th key={h} scope="col" className="text-left py-2.5 pr-4 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r[0]} style={{ borderBottom: '1px solid #E8E2DA', color: '#4A4035' }}>
              {r.map((c, i) => i === 0
                ? <th key={i} scope="row" className="text-left py-3 pr-4 font-medium" style={{ color: '#1C1208' }}>{c}</th>
                : <td key={i} className="py-3 pr-4">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
