/**
 * The Smithsonian's field photographs (round 453; the review of 31 December's step 4): photographs of living plants by
 * its botanists, which GBIF holds in the US National Herbarium's dataset beside the sheets. `gbif.media` asks for human
 * observations alone, since the same basis of record here covers drawings and micrographs too (round seventy-one), so
 * a page with no photograph never saw them.
 *
 * Taken only by what the record itself says:
 *   - the dataset is that one, and the image's own licence is CC0 (most of the dataset's say "Usage Conditions Apply");
 *   - its description begins "Photograph of" and a name, and that name is one of the page's own: Asplenium horridum's
 *     record holds a "Photograph of Asplenium caudatum", another plant to Kew, which is left out;
 *   - nothing in the description says a drawing, a sheet, a specimen or a slide;
 *   - it names who took it;
 *   - its title is not a digital camera's bare number ("PIC_RJS_DSCN1628"): all eight such, looked at on 31 December 2026,
 *     were a microscope's or a bench's (a leaf's surface, loose seeds) though described as photographs of the species;
 *   - the hand list does not leave it out: of the 107 looked at by eye, a sawn stem and two pictures of dried fruit.
 * Such a photograph carries `field`, so the read does not take the museum's address for a herbarium sheet's
 * (`isSpecimenMedia`). One the description calls cultivated is marked in cultivation, as iNaturalist's are.
 */
import type { JsonFetcher } from './fetch';
import type { Dossier, Photo } from './schema';
import type { GbifOccurrence, OccPage } from './sources/gbif';
import { GBIF, ON_BACKBONE, otherTaxonomyKey } from './sources/gbif';
import { isOwnName, ownNames, type OwnNames } from './own-names';
import { licenceTag } from '../core/licence';
import { gbifThumb } from './md5';
import { pageMap, pagesOf, type PageKeys } from './habitat-records';
import { handHidden } from '../core/hand-list';

export const FIELD_DATASET = '821cc27a-e3bb-4bc5-ac34-89ada245069d';
/** The keys one request names: GBIF takes `taxonKey` as often as it is given. */
export const FIELD_KEYS = 120;
/** What the page's record says of them. */
export const fieldWords = (n: number) => `${n} photograph${n === 1 ? '' : 's'} of the living plant by the Smithsonian's botanists, ${n === 1 ? '' : 'each '}marked CC0, from its dataset at GBIF`;

type FieldMedia = { type?: string; format?: string; identifier?: string; license?: string; creator?: string; description?: string; title?: string };
export type FieldRecord = Omit<GbifOccurrence, 'media'> & { speciesKey?: number; acceptedTaxonKey?: number; media?: FieldMedia[] };

const NAMED = /^Photograph of ([A-Z][a-z-]+ (?:× ?)?[a-z][a-z-]+)/;
const NOT_A_PLANT = /\b(?:illustration|drawing|engraving|painting|specimens?|herbarium|sheet|pressed|pollen|micrograph|slide|fossil)\b/i;
const IN_CULTIVATION = /\b(?:cultivated|greenhouse|glasshouse)\b/i;

/** The photographs of one record that may be shown on the page whose own names these are. */
export function fieldPhotosOf(r: FieldRecord, own: OwnNames): Photo[] {
  if (r.datasetKey !== FIELD_DATASET || r.basisOfRecord !== 'MACHINE_OBSERVATION') return [];
  const out: Photo[] = [];
  (r.media ?? []).forEach((m, i) => {
    const said = (m.description ?? '').trim(), name = NAMED.exec(said)?.[1];
    if (!m.identifier || (m.type && !/still/i.test(m.type)) || (m.format && !/jpe?g/i.test(m.format)) || /\.tiff?$|DSCN\d/i.test(m.title ?? '')) return;
    if (handHidden({ src: 'gbif', id: `${r.key}:${i}` })) return;
    if (licenceTag(m.license) !== 'cc0' || !m.creator?.trim() || !name || !isOwnName(own, name) || NOT_A_PLANT.test(said)) return;
    out.push({
      src: 'gbif', id: `${r.key}:${i}`, url: m.identifier, thumb: gbifThumb(r.key, m.identifier), licence: 'cc0',
      attribution: `${m.creator.trim()}, CC0, Smithsonian Institution via GBIF`, page: `https://www.gbif.org/occurrence/${r.key}`, field: true,
      ...(IN_CULTIVATION.test(said) ? { captive: true } : {})
    });
  });
  return out;
}

export type FieldCounts = { pages: number; requests: number; records: number; filled: number; photos: number; failed: number; lines: string[] };
type Page = Pick<Dossier, 'key' | 'ids' | 'photos' | 'upstream' | 'occurrences'> & { name: { scientific: string; synonyms?: string[] } };

/**
 * The field photographs of the pages that show none, asked of GBIF a hundred and twenty keys at a time (about 110
 * requests for 14,000 pages). A page is written only where it gains one. `read` and `write` are the store's.
 */
export async function fillField(files: ReadonlyArray<{ file: string; d: Page }>, f: JsonFetcher, write: (file: string, d: Page) => void, o: { givenOf?: (gbifKey: number) => { keys: ReadonlySet<number> } | undefined; heldElsewhere?: (name: string, page: string) => boolean; now?: () => string; dry?: boolean } = {}): Promise<FieldCounts> {
  const c: FieldCounts = { pages: files.length, requests: 0, records: 0, filled: 0, photos: 0, failed: 0, lines: [] };
  const byPage = new Map(files.map((x) => [String(x.d.key), x]));
  const map = pageMap(files.map(({ d }): PageKeys => ({ page: String(d.key), gbif: d.ids?.gbif, keys: d.occurrences?.keys })));
  const keys = [...map.keys()], got = new Map<string, Photo[]>();
  for (let i = 0; i < keys.length; i += FIELD_KEYS) {
    const group = keys.slice(i, i + FIELD_KEYS);
    for (let offset = 0; ; offset += 300) {
      c.requests++;
      const r = await f<OccPage>(`${GBIF}/occurrence/search?datasetKey=${FIELD_DATASET}&basisOfRecord=MACHINE_OBSERVATION&mediaType=StillImage&license=CC0_1_0${group.map((k) => `&taxonKey=${k}`).join('')}&limit=300&offset=${offset}${ON_BACKBONE}`);
      if (r.status === 'none') break;
      if (r.status !== 'ok' || otherTaxonomyKey(r.data.results)) { c.failed++; break; }
      for (const rec of r.data.results as unknown as FieldRecord[]) {
        c.records++;
        const at = (x?: number) => (x ? String(x) : '');
        for (const page of pagesOf({ speciesKey: at(rec.speciesKey), taxonKey: at(rec.taxonKey), acceptedTaxonKey: at(rec.acceptedTaxonKey) }, map)) {
          const { d } = byPage.get(page)!;
          if (d.ids?.gbif != null && rec.taxonKey != null && o.givenOf?.(d.ids.gbif)?.keys.has(rec.taxonKey)) continue;
          const own = ownNames({ scientific: d.name.scientific, synonyms: d.name.synonyms ?? [], heldElsewhere: (n) => !!o.heldElsewhere?.(n, page) });
          const ph = fieldPhotosOf(rec, own);
          if (ph.length) got.set(page, [...(got.get(page) ?? []), ...ph]);
        }
      }
      if (r.data.endOfRecords) break;
    }
  }
  for (const [page, all] of got) {
    const { file, d } = byPage.get(page)!;
    const have = new Set((d.photos ?? []).map((p) => p.url));
    const fresh = all.filter((p, i) => !have.has(p.url) && all.findIndex((q) => q.url === p.url) === i).slice(0, 24);
    if (!fresh.length) continue;
    c.filled++; c.photos += fresh.length; c.lines.push(`${d.name.scientific}: ${fresh.length}`);
    if (o.dry) continue;
    d.photos = [...(d.photos ?? []), ...fresh];
    const was = d.upstream['gbif.media'];
    d.upstream['gbif.media'] = { status: 'ok', at: (o.now ?? (() => new Date().toISOString()))(), detail: [was?.status === 'none' ? was.detail : undefined, fieldWords(fresh.length)].filter(Boolean).join('; ') };
    write(file, d);
  }
  return c;
}
