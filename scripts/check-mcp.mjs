// Exercise a running MCP server: node scripts/check-mcp.mjs [url]
// Speaks the 2025-era protocol by hand so it needs no client library.
const url = process.argv[2] ?? 'http://localhost:3000/mcp';
const HDR = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': '2025-06-18', 'User-Agent': 'mtdbuddy-check' };
let id = 0, failed = 0;
async function rpc(method, params) {
  const r = await fetch(url, { method: 'POST', headers: HDR, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) });
  const t = await r.text();
  const line = t.startsWith('{') ? t : t.split('\n').filter(l => l.startsWith('data:')).pop()?.slice(5);
  if (!line) throw new Error(`${method}: HTTP ${r.status} ${t.slice(0, 200)}`);
  return JSON.parse(line);
}
const call = async (name, args) => (await rpc('tools/call', { name, arguments: args }));
function ok(what, cond, got) { if (!cond) failed++; console.log(cond ? 'PASS' : 'FAIL', what, cond ? '' : JSON.stringify(got)); }

const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'check', version: '1' } });
ok('initialize', init.result?.serverInfo?.name === 'mtd-buddy', init);
const { result: { tools } } = await rpc('tools/list', {});
ok('5 tools, all read-only with a title', tools.length === 5 && tools.every(t => t.annotations.readOnlyHint === true && t.annotations.destructiveHint === false && t.annotations.openWorldHint === false && t.title), tools);

const data = async (n, a) => { const r = await call(n, a); return r.result?.structuredContent ?? r; };
let d = await data('check_mtd_start_date', { income_2025_26: 34000 });
ok('£34,000 in 2025-26 starts April 2027', d.start_date === '2027-04-06' && d.years_not_checked.join() === '2024-25', d);
d = await data('check_mtd_start_date', { income_2024_25: 50000, income_2025_26: 30000, income_2026_27: 20000 });
ok('exactly on every limit is not over', d.start_date === null, d);
d = await data('check_mtd_start_date', { income_2024_25: 50001 });
ok('£50,001 in 2024-25 starts April 2026', d.start_date === '2026-04-06' && !d.years_not_checked.length, d);
d = await data('get_mtd_deadlines', { tax_year: '2026-27' });
ok('2026-27 deadlines', d.quarterly_updates.map(q => q.deadline).join() === '2026-08-07,2026-11-07,2027-02-07,2027-05-07' && d.final_declaration_deadline === '2028-01-31', d);
ok('late payment is 3% + 3%', /3% of what you owed at day 15 plus 3%/.test(d.late_payment), d.late_payment);
d = await data('get_mtd_deadlines', { tax_year: '2027-28' });
ok('2027-28 is 4% + 4%, first year has no points', /4% of what you owed at day 15 plus 4%/.test(d.late_payment) && /6 April 2027, nothing/.test(d.late_quarterly_update), d);
// 1 May to 10 May = 10 daily penalties.
d = await data('calculate_self_assessment_penalties', { tax_year: '2025-26', filing_date: '2027-05-10', tax_due: 2000, payment_date: '2027-05-10' });
ok('10 May 2027: £100 + £100 + 5% = £300', d.late_filing_total === 200 && d.late_payment_total === 100 && d.total === 300, d);
d = await data('calculate_self_assessment_penalties', { tax_year: '2025-26', filing_date: '2027-01-31', tax_due: 2000 });
ok('on the day is on time', d.total === 0, d);
d = await data('calculate_payments_on_account', { tax_year: '2025-26', tax_bill: 4200 });
ok('£4,200 bill: £6,300 in January, £2,100 in July', d.total_due_in_january === 6300 && d.each_payment_on_account === 2100 && d.schedule.at(-1).due === '2027-07-31', d);
d = await data('calculate_payments_on_account', { tax_year: '2025-26', tax_bill: 999 });
ok('under £1,000: none', d.payments_on_account_needed === false, d);
d = await data('calculate_mileage_claim', { tax_year: '2026-27', vehicle: 'car_or_van', business_miles: 12000 });
ok('12,000 miles = £6,000', d.claim === 6000, d);
for (const [what, n, a] of [
  ['no income given', 'check_mtd_start_date', {}],
  ['negative miles', 'calculate_mileage_claim', { tax_year: '2026-27', vehicle: 'car_or_van', business_miles: -1 }],
  ['impossible date', 'calculate_self_assessment_penalties', { tax_year: '2025-26', filing_date: '2027-02-30', tax_due: 1 }],
  ['unknown tool', 'file_my_return', {}],
]) { const r = await call(n, a); ok(`refuses ${what}`, r.error || r.result?.isError, r); }
const big = await fetch(url, { method: 'POST', headers: HDR, body: 'x'.repeat(70000) });
ok('refuses a huge body', big.status === 413, big.status);
const pre = await fetch(url, { method: 'OPTIONS' });
ok('CORS preflight', pre.status === 204 && pre.headers.get('access-control-allow-origin') === '*', pre.status);
const page = await fetch(url, { headers: { Accept: 'text/html,*/*;q=0.8' }, redirect: 'manual' });
ok('a browser is sent to the setup page', page.status === 307 && page.headers.get('location')?.endsWith('/ai-assistants'), page.status);
const sse = await fetch(url, { headers: { Accept: 'text/event-stream' }, redirect: 'manual' });
ok('an assistant still gets 405 on GET', sse.status === 405, sse.status);
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
