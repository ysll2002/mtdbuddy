import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import TrackedCta from '@/components/TrackedCta';
import { HMRC_LISTING_URL } from '@/lib/brand';
import { getMtdStatus } from '@/lib/mtd-status';
import { quartersForTaxYear } from '@/lib/mtd-dates';

// Spanish-language guide (E-261225-02), the same idea as app/zh/making-tax-digital:
// its own address, always in Spanish. Facts are from GOV.UK; dates are computed.

export const revalidate = 3600;

const CANONICAL = 'https://mtdbuddy.com/es/making-tax-digital';

export const metadata: Metadata = {
  title: { absolute: 'Making Tax Digital en español: guía | MTD Buddy' },
  description: 'Making Tax Digital (MTD) en el Reino Unido, explicado en español: quién debe usarlo, cuándo empieza, las fechas límite y cómo declarar gratis.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, locale: 'es_ES', title: 'Making Tax Digital en español: guía para autónomos', description: 'Quién debe usarlo, cuándo empieza, fechas límite y cómo declarar gratis.' },
};

const esDate = (d: Date) => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const h2 = { fontSize: '1.5rem', fontWeight: 700, color: '#1C1208' } as const;
const link = { color: '#A04E1C' } as const;

const starts = [
  ['Más de £50,000 en 2024/25', '6 de abril de 2026'],
  ['Más de £30,000 en 2025/26', '6 de abril de 2027'],
  ['Más de £20,000 en 2026/27', '6 de abril de 2028'],
];

export default function SpanishGuidePage() {
  const status = getMtdStatus();
  const quarters = quartersForTaxYear(status.taxYearStart);
  const cta = (placement: string) => (
    <TrackedCta href="/register?utm_source=es-guide&utm_medium=site&utm_campaign=exp-e-261225-02" placement={placement} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold" style={{ backgroundColor: '#A04E1C', color: '#FDFCF8', minHeight: '44px' }}>
      Crear cuenta gratis <ArrowRight size={16} aria-hidden />
    </TrackedCta>
  );

  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow" lang="es">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16" style={{ lineHeight: 1.8 }}>
          <h1 style={{ fontSize: 'clamp(1.75rem, 5vw, 2.5rem)', fontWeight: 700, lineHeight: 1.3, marginBottom: '1rem' }}>Making Tax Digital en español: guía para autónomos y arrendadores</h1>
          <p className="text-base sm:text-lg" style={{ color: '#4A4035' }}>
            Making Tax Digital (MTD) es la nueva forma de declarar impuestos a HMRC, la agencia tributaria británica. Los autónomos y arrendadores llevan sus cuentas en un programa, envían un resumen cada trimestre y presentan la declaración al terminar el año fiscal.
          </p>
          <div className="mt-6 p-5 rounded-2xl" style={{ backgroundColor: '#F0EBE1', border: '1px solid #DDD5C8' }}>
            <p className="mb-4" style={{ color: '#4A4035' }}>MTD Buddy está en español y es gratis si declaras tus propios impuestos. Aparece en la <a href={HMRC_LISTING_URL} target="_blank" rel="noopener noreferrer" style={link}>lista de programas para MTD de GOV.UK</a>.</p>
            {cta('es_guide_top')}
          </div>

          <h2 className="mt-12 mb-3" style={h2}>¿Tengo que usar MTD?</h2>
          <p style={{ color: '#4A4035' }}>Suma lo que facturas como autónomo y lo que cobras de alquileres, <strong>antes de restar gastos</strong>. No es tu beneficio. El sueldo de un empleo no cuenta.</p>
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
              <thead><tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}><th scope="col" className="text-left py-2.5 pr-4">Ingresos antes de gastos</th><th scope="col" className="text-left py-2.5">Empiezas el</th></tr></thead>
              <tbody>{starts.map(([a, b]) => <tr key={a} style={{ borderBottom: '1px solid #E8E2DA' }}><td className="py-3 pr-4">{a}</td><td className="py-3">{b}</td></tr>)}</tbody>
            </table>
          </div>

          <h2 className="mt-12 mb-3" style={h2}>¿Cuándo se envía cada trimestre?</h2>
          <p style={{ color: '#4A4035' }}>Cada envío incluye los ingresos y gastos desde el 6 de abril hasta el final del periodo. Puedes enviarlo cuando termina el periodo, o hasta 10 días antes si no esperas más ingresos ni gastos.</p>
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
              <thead><tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}><th scope="col" className="text-left py-2.5 pr-4">El periodo termina el</th><th scope="col" className="text-left py-2.5">Fecha límite</th></tr></thead>
              <tbody>{quarters.map(q => (
                <tr key={q.key} style={{ borderBottom: '1px solid #E8E2DA', backgroundColor: status.dueQuarter?.key === q.key ? '#F7F2E9' : undefined }}>
                  <td className="py-3 pr-4">{esDate(q.periodEnd)}</td><td className="py-3">{esDate(q.deadline)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>

          <h2 className="mt-12 mb-3" style={h2}>¿Hay multa si envío tarde?</h2>
          <p style={{ color: '#4A4035' }}>En el año fiscal 2026/27, HMRC no da puntos de penalización por enviar tarde un trimestre. Aun así tienes que enviarlo: sin todos los trimestres no puedes presentar la declaración anual. Sí hay penalizaciones por presentar tarde la declaración anual o pagar tarde.</p>

          <h2 className="mt-12 mb-3" style={h2}>La última declaración con el sistema anterior</h2>
          <p style={{ color: '#4A4035' }}>Para el año anterior a tu entrada en MTD sigues presentando el Self Assessment. Por ejemplo, el de 2025/26 se presenta y se paga como máximo el 31 de enero de 2027.</p>

          <h2 className="mt-12 mb-3" style={h2}>Cómo empezar</h2>
          <ol className="space-y-2" style={{ color: '#4A4035', listStyle: 'decimal', paddingLeft: '1.25rem' }}>
            <li>Date de alta en <a href="https://www.gov.uk/guidance/sign-up-for-making-tax-digital-for-income-tax" target="_blank" rel="noopener noreferrer" style={link}>MTD for Income Tax en GOV.UK</a>.</li>
            <li>Crea tu cuenta en MTD Buddy, añade tu National Insurance number y autoriza el acceso con tu usuario de Government Gateway.</li>
            <li>Escribe tus ingresos y gastos, o sube el extracto de tu banco en CSV.</li>
            <li>Revisa las cifras y envíalas a HMRC. No se envía nada sin que lo confirmes.</li>
          </ol>
          <div className="mt-8">{cta('es_guide_bottom')}</div>

          <p className="mt-10 text-sm" style={{ color: '#6B6256' }}>
            Fuentes: GOV.UK, <a href="https://www.gov.uk/guidance/find-out-if-and-when-you-need-to-use-making-tax-digital-for-income-tax" target="_blank" rel="noopener noreferrer" style={link}>quién debe usar MTD</a> y <a href="https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/send-quarterly-updates" target="_blank" rel="noopener noreferrer" style={link}>envíos trimestrales</a>. Información general, no es asesoramiento fiscal.
          </p>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
