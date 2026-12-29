// The database API returns at most 1,000 rows per request and says nothing when
// it stops there. Anything added up for HMRC must read every row, so ask page
// by page. `page` must sort by a unique column, or rows can repeat or go missing.
const PAGE = 1000;

type Result<T> = { data: T[] | null; error: { message: string } | null };

export async function allRows<T>(page: (from: number, to: number) => PromiseLike<Result<T>>): Promise<Result<T>> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) return { data: null, error };
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return { data: rows, error: null };
  }
}
