import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import TrackedCta from '@/components/TrackedCta';
import { HMRC_LISTING_URL } from '@/lib/brand';
import { getMtdStatus } from '@/lib/mtd-status';
import { quartersForTaxYear } from '@/lib/mtd-dates';

// Chinese-language guide (E-261224-02). The rest of the site switches language
// by cookie on one URL, which search engines cannot see; this page has its own
// address and is always in Chinese. Facts are from GOV.UK; dates are computed.

export const revalidate = 3600;

const CANONICAL = 'https://mtdbuddy.com/zh/making-tax-digital';

export const metadata: Metadata = {
  title: { absolute: '英国 MTD 报税指南：自雇和房东怎么报 | MTD Buddy' },
  description: '英国 Making Tax Digital（MTD）中文说明：谁要用、什么时候开始、每年四次季度更新的截止日、晚交会不会罚款，以及怎么用中文界面免费申报。',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, locale: 'zh_CN', title: '英国 MTD 报税指南：自雇和房东怎么报', description: '谁要用、什么时候开始、季度更新截止日、怎么免费申报。' },
};

const zhDate = (d: Date) => `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`;
const h2 = { fontSize: '1.5rem', fontWeight: 700, color: '#1C1208' } as const;
const link = { color: '#A04E1C' } as const;

const starts = [
  ['2024/25 税年超过 £50,000', '2026 年 4 月 6 日'],
  ['2025/26 税年超过 £30,000', '2027 年 4 月 6 日'],
  ['2026/27 税年超过 £20,000', '2028 年 4 月 6 日'],
];

export default function ChineseGuidePage() {
  const status = getMtdStatus();
  const quarters = quartersForTaxYear(status.taxYearStart);
  const cta = (placement: string) => (
    <TrackedCta href="/register?utm_source=zh-guide&utm_medium=site&utm_campaign=exp-e-261224-02" placement={placement} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold" style={{ backgroundColor: '#A04E1C', color: '#FDFCF8', minHeight: '44px' }}>
      免费注册 <ArrowRight size={16} aria-hidden />
    </TrackedCta>
  );

  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow" lang="zh-Hans">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16" style={{ lineHeight: 1.8 }}>
          <h1 style={{ fontSize: 'clamp(1.75rem, 5vw, 2.5rem)', fontWeight: 700, lineHeight: 1.3, marginBottom: '1rem' }}>英国 MTD 报税指南：自雇和房东怎么报</h1>
          <p className="text-base sm:text-lg" style={{ color: '#4A4035' }}>
            Making Tax Digital（MTD）是 HMRC 的新报税方式：自雇人士和房东要用软件记账，每个税年发 4 次季度更新，年底再做一次最终申报。它取代的是每年一次的 Self Assessment 税表。
          </p>
          <div className="mt-6 p-5 rounded-2xl" style={{ backgroundColor: '#F0EBE1', border: '1px solid #DDD5C8' }}>
            <p className="mb-4" style={{ color: '#4A4035' }}>MTD Buddy 有中文界面，个人报税免费，已列入 <a href={HMRC_LISTING_URL} target="_blank" rel="noopener noreferrer" style={link}>GOV.UK 的 MTD 软件名单</a>。</p>
            {cta('zh_guide_top')}
          </div>

          <h2 className="mt-12 mb-3" style={h2}>我要用 MTD 吗？</h2>
          <p style={{ color: '#4A4035' }}>看「合格收入」：自雇营业额加上房租总收入，<strong>扣除费用之前</strong>的数字，不是利润。工资不算在内。</p>
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
              <thead><tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}><th scope="col" className="text-left py-2.5 pr-4">合格收入</th><th scope="col" className="text-left py-2.5">开始日期</th></tr></thead>
              <tbody>{starts.map(([a, b]) => <tr key={a} style={{ borderBottom: '1px solid #E8E2DA' }}><td className="py-3 pr-4">{a}</td><td className="py-3">{b}</td></tr>)}</tbody>
            </table>
          </div>

          <h2 className="mt-12 mb-3" style={h2}>季度更新什么时候交？</h2>
          <p style={{ color: '#4A4035' }}>每次报的都是从 4 月 6 日累计到这一期期末的收入和支出。期末之后就能交；如果确定这一期不会再有收支，最多可以提前 10 天交。</p>
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
              <thead><tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}><th scope="col" className="text-left py-2.5 pr-4">这一期截至</th><th scope="col" className="text-left py-2.5">最晚提交</th></tr></thead>
              <tbody>{quarters.map(q => (
                <tr key={q.key} style={{ borderBottom: '1px solid #E8E2DA', backgroundColor: status.dueQuarter?.key === q.key ? '#F7F2E9' : undefined }}>
                  <td className="py-3 pr-4">{zhDate(q.periodEnd)}</td><td className="py-3">{zhDate(q.deadline)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>

          <h2 className="mt-12 mb-3" style={h2}>晚交会罚款吗？</h2>
          <p style={{ color: '#4A4035' }}>2026/27 税年，HMRC 不会对晚交的季度更新记罚分。但更新还是要补交，补完才能做年终申报。税表晚交、税款晚缴仍然会罚。</p>

          <h2 className="mt-12 mb-3" style={h2}>开始前还要交一次旧税表</h2>
          <p style={{ color: '#4A4035' }}>开始用 MTD 之前那个税年，仍然要交 Self Assessment 税表。例如 2025/26 税年的税表和税款，截止日是 2027 年 1 月 31 日。</p>

          <h2 className="mt-12 mb-3" style={h2}>怎么开始</h2>
          <ol className="space-y-2" style={{ color: '#4A4035', listStyle: 'decimal', paddingLeft: '1.25rem' }}>
            <li>在 GOV.UK <a href="https://www.gov.uk/guidance/sign-up-for-making-tax-digital-for-income-tax" target="_blank" rel="noopener noreferrer" style={link}>报名 MTD for Income Tax</a>。</li>
            <li>注册 MTD Buddy，填 National Insurance 号，用 Government Gateway 登录 HMRC 授权。</li>
            <li>手动填收入和支出，或者上传银行 CSV 账单。</li>
            <li>核对数字，提交给 HMRC。没有你的确认，软件不会自动提交。</li>
          </ol>
          <div className="mt-8">{cta('zh_guide_bottom')}</div>

          <p className="mt-10 text-sm" style={{ color: '#6B6256' }}>
            依据：GOV.UK <a href="https://www.gov.uk/guidance/find-out-if-and-when-you-need-to-use-making-tax-digital-for-income-tax" target="_blank" rel="noopener noreferrer" style={link}>谁需要用 MTD</a>、<a href="https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/send-quarterly-updates" target="_blank" rel="noopener noreferrer" style={link}>发送季度更新</a>。一般信息，不是税务建议。
          </p>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
