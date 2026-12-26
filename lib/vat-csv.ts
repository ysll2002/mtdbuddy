import { parseAmount, parseCsv } from '@/lib/csv-statement';

// VAT return figures from a CSV file (stg-038).
//
// HMRC's VAT Notice 700/22 (section 3.2.1) requires a digital link between the
// records and the return: typing or copy-pasting figures from other software
// does not count, importing a file does. The file has one row per box: the box
// number (or "Box 1") in one column and the amount in a later one.
//
// Boxes 3 and 5 are always calculated here. If the file has them they must
// agree, because a difference means the wrong file or a wrong formula.

export type VatFigures = {
  vatDueSales: number;
  vatDueAcquisitions: number;
  vatReclaimedCurrPeriod: number;
  totalValueSalesExVAT: number;
  totalValuePurchasesExVAT: number;
  totalValueGoodsSuppliedExVAT: number;
  totalAcquisitionsExVAT: number;
};

export type VatCsvError =
  | { code: 'missing'; box: number }
  | { code: 'repeated'; box: number }
  | { code: 'notANumber'; box: number }
  | { code: 'wholePounds'; box: number }
  | { code: 'mismatch'; box: number }
  | { code: 'noBoxes' };

export const VAT_CSV_TEMPLATE = [
  'Box,Description,Amount',
  '1,VAT due on sales and other outputs,0.00',
  '2,VAT due on acquisitions from EU member states,0.00',
  '3,Total VAT due (box 1 plus box 2),0.00',
  '4,VAT reclaimed on purchases and other inputs,0.00',
  '5,Net VAT (difference between box 3 and box 4),0.00',
  '6,Total value of sales excluding VAT,0',
  '7,Total value of purchases excluding VAT,0',
  '8,Total value of supplies to EU member states excluding VAT,0',
  '9,Total value of acquisitions from EU member states excluding VAT,0',
].join('\r\n');

const round = (n: number) => Math.round(n * 100) / 100;

function boxNumber(cell: string): number | null {
  const m = cell.match(/^(?:vat\s*)?(?:box\s*)?([1-9])[.:)]?$/i) ?? cell.match(/^box\s*([1-9])\b/i);
  return m ? Number(m[1]) : null;
}

export function parseVatCsv(text: string): { figures: VatFigures } | { error: VatCsvError } {
  const boxes = new Map<number, number>();
  for (const row of parseCsv(text)) {
    const at = row.findIndex(c => c !== '');
    const box = at < 0 ? null : boxNumber(row[at]);
    if (box === null) continue;
    if (boxes.has(box)) return { error: { code: 'repeated', box } };
    // The amount is the last filled cell after the box number.
    const amount = parseAmount(row.slice(at + 1).filter(c => c !== '').pop() ?? '');
    if (amount === null) return { error: { code: 'notANumber', box } };
    boxes.set(box, amount);
  }
  if (boxes.size === 0) return { error: { code: 'noBoxes' } };
  for (const box of [1, 2, 4, 6, 7, 8, 9]) if (!boxes.has(box)) return { error: { code: 'missing', box } };
  // HMRC takes boxes 6 to 9 in whole pounds. Rounding is allowed, but the
  // person should see the figure they send in their own file.
  for (const box of [6, 7, 8, 9]) if (!Number.isInteger(boxes.get(box)!)) return { error: { code: 'wholePounds', box } };

  const get = (b: number) => boxes.get(b)!;
  const total = round(get(1) + get(2));
  if (boxes.has(3) && get(3) !== total) return { error: { code: 'mismatch', box: 3 } };
  // Some software shows a repayment as a negative box 5; HMRC wants the size.
  if (boxes.has(5) && Math.abs(get(5)) !== round(Math.abs(total - get(4)))) return { error: { code: 'mismatch', box: 5 } };

  return {
    figures: {
      vatDueSales: get(1), vatDueAcquisitions: get(2), vatReclaimedCurrPeriod: get(4),
      totalValueSalesExVAT: get(6), totalValuePurchasesExVAT: get(7),
      totalValueGoodsSuppliedExVAT: get(8), totalAcquisitionsExVAT: get(9),
    },
  };
}
