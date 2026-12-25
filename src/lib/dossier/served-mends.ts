/**
 * What a stored page holds as its source gave it and a reader should not be shown as it stands (round 399, the review of
 * 25 December 2026). Read where a page is served and published; the stored dossier is not changed, and each case is small:
 *
 *   - a quotation that is not about the plant, or says nothing (`quote-about.ts`): left out, and the record says why;
 *   - Kew's placeholder for a publication not known ("Unknown", "(XXXX)"): no place is said, for none is given;
 *   - a name WFO holds in two rows, one a synonym of the other: "a synonym of itself" says nothing; the accepted row is said;
 *   - a photographer's credit with HTML's codes in it ("L&amp;amp;L"), or Commons' link still wrapped round the name;
 *   - a paper's title with a typesetter's codes in it; a letter the source lost is marked "[?]", never guessed;
 *   - a count of papers below the number listed: at least those are held.
 *
 * Pure, and the same object back where nothing applies.
 */
import { quoteFault } from './quote-about';

const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", '#039': "'" };
/** HTML's codes read as the marks they stand for, twice where a source wrote them twice. */
export const plainMarks = (s: string): string => { let t = s; for (let i = 0; i < 2 && /&(?:amp|lt|gt|quot|apos|#0?39);/.test(t); i++) t = t.replace(/&(amp|lt|gt|quot|apos|#0?39);/g, (_, e: string) => ENTITY[e]); return t; };
/** A credit as it names the photographer: Commons' "[ https://… Name]" is the name. */
export const plainCredit = (s: string): string => plainMarks(s).replace(/\[\s*https?:\/\/\S+\s+([^\]]+)\]/g, '$1');
/** A paper's title without a typesetter's codes: LaTeX's marks round a word go, its formulas go, and a lost letter is marked. */
export const plainTitle = (s: string): string =>
  plainMarks(s)
    .replace(/\$\$.*?\$\$/g, ' ')
    .replace(/\\\(|\\\)/g, '')
    .replace(/\\text(?:it|bf|rm)?\{\s*([^{}]*?)\s*\}/g, '$1')
    .replace(/<\/?(?:[a-z]{1,4})?\/?>/g, '')
    .replace(/<([A-Z]?[a-z]+(?: [a-z]+)?)>/g, '$1')
    .replace(/\uFFFD/g, '[?]')
    .replace(/\s{2,}/g, ' ')
    .trim();

type Stored = {
  name: { scientific: string; authorship?: string; synonyms?: readonly string[] | null; kew?: { synonyms?: readonly string[] } | null };
  summary?: { title: string; text: string } | null;
  upstream?: Record<string, { status: string; at: string; detail?: string } | undefined>;
  elsewhere?: { published?: { place: string; volPage?: string; year?: string } } | null;
  nameAgreement?: { kind?: string; of?: string; ofId?: string; detail?: string } | null;
  photos?: ReadonlyArray<{ attribution: string }>;
  literature?: ReadonlyArray<{ title: string }>;
  literatureCounts?: { total: number } | null;
};

export function mended<D>(d: D): D {
  const x = d as unknown as Stored, out: Record<string, unknown> = {};
  const s = x.summary;
  if (s?.text) {
    const fault = quoteFault(s.text, [x.name.scientific, ...(x.name.synonyms ?? []), ...(x.name.kew?.synonyms ?? []), s.title]);
    if (fault) {
      out.summary = undefined;
      const row = x.upstream?.wikipedia;
      if (row) out.upstream = { ...x.upstream, wikipedia: { ...row, status: 'none', detail: `Wikipedia's article ${s.title} ${fault === 'nothing' ? 'opens with words that say nothing of the plant' : `opens with another species, ${fault.another}`}: not quoted` } };
    }
  }
  const p = x.elsewhere?.published;
  if (p && (/^unknown$/i.test(p.place.trim()) || /\?\s*$/.test(p.volPage ?? '') || /X{4}/.test(p.year ?? ''))) {
    const { published: _p, ...rest } = x.elsewhere!, { volPage, year, ...cite } = p;
    out.elsewhere = /^unknown$/i.test(p.place.trim()) ? rest : { ...rest, published: { ...cite, ...(volPage && !/\?\s*$/.test(volPage) ? { volPage } : {}), ...(year && !/X{4}/.test(year) ? { year } : {}) } };
  }
  const w = x.nameAgreement;
  if (w?.kind === 'synonym' && w.of && w.of === [x.name.scientific, x.name.authorship].filter(Boolean).join(' ')) {
    const { of: _of, ofId, ...rest } = w;
    out.nameAgreement = { ...rest, kind: 'accepted', ...(ofId ? { wfo: ofId } : {}), detail: [w.detail, 'WFO holds the name in two rows, the other a synonym of this one'].filter(Boolean).join('; ') };
  }
  if (x.photos?.some((q) => plainCredit(q.attribution) !== q.attribution)) out.photos = x.photos.map((q) => ({ ...q, attribution: plainCredit(q.attribution) }));
  if (x.literature?.some((q) => plainTitle(q.title) !== q.title)) out.literature = x.literature.map((q) => ({ ...q, title: plainTitle(q.title) }));
  if (x.literatureCounts && x.literature && x.literatureCounts.total < x.literature.length) out.literatureCounts = { ...x.literatureCounts, total: x.literature.length };
  return Object.keys(out).length ? ({ ...(d as object), ...out } as D) : d;
}
