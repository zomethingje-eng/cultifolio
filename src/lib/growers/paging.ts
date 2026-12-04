/**
 * The growers' lists paged at 50 (round 191; the review hand-off's 65.19): every card on one page read one object per
 * species with a report, all at once. Pure.
 */
export const PAGE_SIZE = 50;

/** `?page=`: a whole number from 1; anything else is the first page. */
export function pageParam(v: string | null | undefined): number {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 100_000 ? n : 1;
}

/** The items of one page, the page itself (past the last, the last) and how many pages there are. */
export function pageOf<T>(items: readonly T[], page: number, size = PAGE_SIZE): { items: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(Math.max(1, page), pages);
  return { items: items.slice((p - 1) * size, p * size), page: p, pages };
}
