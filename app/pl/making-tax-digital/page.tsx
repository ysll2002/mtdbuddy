import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import TrackedCta from '@/components/TrackedCta';
import { HMRC_LISTING_URL } from '@/lib/brand';
import { getMtdStatus } from '@/lib/mtd-status';
import { quartersForTaxYear } from '@/lib/mtd-dates';

// Polish-language guide (E-261226-04), the same idea as app/zh and app/es: its own
// address, always in Polish. The app itself is NOT in Polish, and the page says so. Facts are from GOV.UK; dates are computed.

export const revalidate = 3600;

const CANONICAL = 'https://mtdbuddy.com/pl/making-tax-digital';

export const metadata: Metadata = {
  title: { absolute: 'Making Tax Digital po polsku: poradnik | MTD Buddy' },
  description: 'Making Tax Digital (MTD) w Wielkiej Brytanii po polsku: kogo dotyczy, od kiedy, jakie są terminy i jak rozliczać się za darmo.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, locale: 'pl_PL', title: 'Making Tax Digital po polsku: poradnik dla samozatrudnionych', description: 'Kogo dotyczy, od kiedy, jakie są terminy i jak zacząć.' },
};

const plDate = (d: Date) => d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const h2 = { fontSize: '1.5rem', fontWeight: 700, color: '#1C1208' } as const;
const link = { color: '#A04E1C' } as const;

const starts = [
  ['Ponad £50,000 w roku 2024/25', '6 kwietnia 2026'],
  ['Ponad £30,000 w roku 2025/26', '6 kwietnia 2027'],
  ['Ponad £20,000 w roku 2026/27', '6 kwietnia 2028'],
];

export default function PolishGuidePage() {
  const status = getMtdStatus();
  const quarters = quartersForTaxYear(status.taxYearStart);
  const cta = (placement: string) => (
    <TrackedCta href="/register?utm_source=pl-guide&utm_medium=site&utm_campaign=exp-e-261226-04" placement={placement} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold" style={{ backgroundColor: '#A04E1C', color: '#FDFCF8', minHeight: '44px' }}>
      Załóż darmowe konto <ArrowRight size={16} aria-hidden />
    </TrackedCta>
  );

  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow" lang="pl">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16" style={{ lineHeight: 1.8 }}>
          <h1 style={{ fontSize: 'clamp(1.75rem, 5vw, 2.5rem)', fontWeight: 700, lineHeight: 1.3, marginBottom: '1rem' }}>Making Tax Digital po polsku: poradnik dla samozatrudnionych i wynajmujących</h1>
          <p className="text-base sm:text-lg" style={{ color: '#4A4035' }}>
            Making Tax Digital (MTD) to nowy sposób rozliczania podatku dochodowego z HMRC, brytyjskim urzędem skarbowym. Osoby samozatrudnione i wynajmujące nieruchomości prowadzą ewidencję w programie, co kwartał wysyłają podsumowanie, a po zakończeniu roku podatkowego składają zeznanie.
          </p>
          <div className="mt-6 p-5 rounded-2xl" style={{ backgroundColor: '#F0EBE1', border: '1px solid #DDD5C8' }}>
            <p className="mb-4" style={{ color: '#4A4035' }}>MTD Buddy jest darmowy, jeśli rozliczasz własne podatki. Sam program jest po angielsku, po polsku jest tylko ten poradnik. Znajdziesz nas na <a href={HMRC_LISTING_URL} target="_blank" rel="noopener noreferrer" style={link}>liście programów do MTD na GOV.UK</a>.</p>
            {cta('pl_guide_top')}
          </div>

          <h2 className="mt-12 mb-3" style={h2}>Czy muszę korzystać z MTD?</h2>
          <p style={{ color: '#4A4035' }}>Dodaj przychód z samozatrudnienia i z wynajmu, <strong>przed odjęciem kosztów</strong>. To nie jest zysk. Pensja z etatu się nie liczy. Jeśli pracujesz w budownictwie w systemie CIS, licz kwotę przed potrąceniem CIS.</p>
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
              <thead><tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}><th scope="col" className="text-left py-2.5 pr-4">Przychód przed kosztami</th><th scope="col" className="text-left py-2.5">Zaczynasz</th></tr></thead>
              <tbody>{starts.map(([a, b]) => <tr key={a} style={{ borderBottom: '1px solid #E8E2DA' }}><td className="py-3 pr-4">{a}</td><td className="py-3">{b}</td></tr>)}</tbody>
            </table>
          </div>

          <h2 className="mt-12 mb-3" style={h2}>Kiedy wysyła się raporty kwartalne?</h2>
          <p style={{ color: '#4A4035' }}>Każdy raport obejmuje przychody i koszty od 6 kwietnia do końca danego okresu. Możesz go wysłać po zakończeniu okresu albo do 10 dni wcześniej, jeśli nie spodziewasz się już żadnych przychodów ani kosztów.</p>
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
              <thead><tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}><th scope="col" className="text-left py-2.5 pr-4">Koniec okresu</th><th scope="col" className="text-left py-2.5">Termin wysłania</th></tr></thead>
              <tbody>{quarters.map(q => (
                <tr key={q.key} style={{ borderBottom: '1px solid #E8E2DA', backgroundColor: status.dueQuarter?.key === q.key ? '#F7F2E9' : undefined }}>
                  <td className="py-3 pr-4">{plDate(q.periodEnd)}</td><td className="py-3">{plDate(q.deadline)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>

          <h2 className="mt-12 mb-3" style={h2}>Czy za spóźnienie grozi kara?</h2>
          <p style={{ color: '#4A4035' }}>W roku podatkowym 2026/27 HMRC nie nalicza punktów karnych za spóźniony raport kwartalny. Raport i tak trzeba wysłać, bo bez wszystkich raportów nie złożysz zeznania rocznego. Kary za spóźnione zeznanie roczne i spóźnioną płatność nadal obowiązują.</p>

          <h2 className="mt-12 mb-3" style={h2}>Ostatnie zeznanie na starych zasadach</h2>
          <p style={{ color: '#4A4035' }}>Za rok poprzedzający wejście do MTD nadal składasz zwykłe Self Assessment. Na przykład zeznanie za 2025/26 trzeba złożyć i opłacić najpóźniej 31 stycznia 2027.</p>

          <h2 className="mt-12 mb-3" style={h2}>Jak zacząć</h2>
          <ol className="space-y-2" style={{ color: '#4A4035', listStyle: 'decimal', paddingLeft: '1.25rem' }}>
            <li>Zarejestruj się do <a href="https://www.gov.uk/guidance/sign-up-for-making-tax-digital-for-income-tax" target="_blank" rel="noopener noreferrer" style={link}>MTD for Income Tax na GOV.UK</a>.</li>
            <li>Załóż konto w MTD Buddy, podaj swój National Insurance number i zatwierdź dostęp, logując się przez Government Gateway.</li>
            <li>Wpisz przychody i koszty albo wgraj wyciąg bankowy w pliku CSV.</li>
            <li>Sprawdź kwoty i wyślij je do HMRC. Nic nie zostanie wysłane bez Twojego potwierdzenia.</li>
          </ol>
          <div className="mt-8">{cta('pl_guide_bottom')}</div>

          <p className="mt-10 text-sm" style={{ color: '#6B6256' }}>
            Źródła: GOV.UK, <a href="https://www.gov.uk/guidance/find-out-if-and-when-you-need-to-use-making-tax-digital-for-income-tax" target="_blank" rel="noopener noreferrer" style={link}>kto musi korzystać z MTD</a> i <a href="https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/send-quarterly-updates" target="_blank" rel="noopener noreferrer" style={link}>raporty kwartalne</a>. To informacje ogólne, a nie porada podatkowa.
          </p>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
