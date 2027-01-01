// Copies the parts of the website's translations (../messages/<lang>.json)
// that the app shows into src/i18n/web/<lang>.json, so the task list, the
// quarterly update and the UK property update read exactly as they do on
// mtdbuddy.com, in all 7 languages. Run after changing ../messages:
//   npm run sync-messages        (npm run check-messages fails if out of date)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const LOCALES = ['en', 'zh', 'ar', 'es', 'fr', 'ja', 'ko'];
// Namespace paths the app uses.
const PICK = [
  'dashboard.tasks', 'quarter', 'propertyQuarter', 'recordLabels', 'history', 'nino', 'shareFiling', 'connectHmrc',
  'auth.code', 'auth.register.emailExists', 'auth.register.invalidEmail',
];
const check = process.argv.includes('--check');

const get = (o, path) => path.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
function set(o, path, v) {
  const keys = path.split('.');
  let x = o;
  for (const k of keys.slice(0, -1)) x = x[k] ??= {};
  x[keys.at(-1)] = v;
}

let stale = 0;
for (const lang of LOCALES) {
  const src = JSON.parse(readFileSync(join(here, '../../messages', `${lang}.json`), 'utf8'));
  const out = {};
  for (const p of PICK) {
    const v = get(src, p);
    if (v === undefined) throw new Error(`${lang}: missing ${p}`);
    set(out, p, v);
  }
  const file = join(here, '../src/i18n/web', `${lang}.json`);
  const text = JSON.stringify(out, null, 1) + '\n';
  if (check) {
    let cur = '';
    try { cur = readFileSync(file, 'utf8'); } catch { /* missing */ }
    if (cur !== text) { console.error(`out of date: ${file}`); stale++; }
  } else {
    writeFileSync(file, text);
  }
}
if (stale) { console.error('Run: npm run sync-messages'); process.exit(1); }
