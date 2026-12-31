/**
 * A guide (round 139; GROWERS round 33 b): a folder in the repo, `guides/<name>/`, holding `guide.md` and its pictures,
 * added by the editor as a commit through the usual gate. `guide.md` opens with a head between two `---` lines:
 *
 *   title:      the guide's title
 *   grower:     the author's grower id, where they have one, so the guide lists on their page (optional)
 *   by:         the name it is signed with
 *   written:    a day; updated: a day (optional)
 *   covers:     one or more of "species <name>", "genus <name>", "family <name>", separated by ";"
 *   setting:    as a posted guide's; hemisphere: north or south; climate: a Köppen class and a USDA zone (optional)
 *   years:      how long the author has grown what it covers
 *   licence:    CC-BY-4.0
 *   source:     where the text was first published, as "first published in <where>, <year>" says it (optional;
 *               round 191, the review hand-off's 65.27: a text republished with its rights holder's written yes)
 *
 * The body is plain Markdown: headings, paragraphs, lists, emphasis, links and pictures from its own folder. No HTML: any
 * tag is shown as text, never run (`renderBody` escapes everything first). Links are marked not to be followed by
 * crawlers. "Where I depart from the habitat, and why" is the point of a guide: the check warns when it is missing and
 * does not refuse. Which guide covers a species: the most exact, one naming the species, else its genus, else its family.
 * Pure.
 */
import { LICENCE, SETTINGS, type Setting } from './report';

export const DEPART = 'Where I depart from the habitat, and why';
export const SUGGESTED = ['What I grow, and where', 'Medium and pot', 'Water', 'Light and warmth', 'Rest', 'Raising it', 'What goes wrong', DEPART] as const;

export interface Covers { rank: 'species' | 'genus' | 'family'; name: string }
export interface GuideHead {
  title: string;
  grower?: string;
  by: string;
  written: string;
  updated?: string;
  covers: Covers[];
  setting: Setting;
  hemisphere: 'north' | 'south';
  climate?: { koppen?: string; usda?: string };
  years: number;
  licence: typeof LICENCE;
  /** Round 191: where the text was first published, 200 characters at most. */
  source?: string;
}
export interface Guide { name: string; head: GuideHead; body: string; warnings: string[] }

const HEAD_KEYS = ['title', 'grower', 'by', 'written', 'updated', 'covers', 'setting', 'hemisphere', 'climate', 'years', 'licence', 'source'] as const;
const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

/** Read a guide's file: its head checked field by field, refused naming the field; its body kept as written. */
export function readGuide(name: string, text: string): { ok: true; guide: Guide } | { ok: false; why: string } {
  // Round 458: posted guides stand at the same addresses, by their ids, and the form at /guides/write: neither is a file's name.
  if (/^r[a-z0-9]{12}$/.test(name) || name === 'write') return { ok: false, why: `${name}: a guide's folder may not have a posted guide's id for a name, nor "write"` };
  const t = text.replace(/\r\n?/g, '\n');
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(t);
  if (!m) return { ok: false, why: `${name}: no head between two --- lines` };
  const raw: Record<string, string> = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const i = line.indexOf(':');
    if (i < 0) return { ok: false, why: `${name}: "${line.trim()}" is not "field: value"` };
    const k = line.slice(0, i).trim(), v = line.slice(i + 1).trim();
    if (!(HEAD_KEYS as readonly string[]).includes(k)) return { ok: false, why: `${name}: ${k} is not a field a guide's head holds` };
    raw[k] = v;
  }
  for (const k of ['title', 'by', 'written', 'covers', 'setting', 'hemisphere', 'years', 'licence']) if (!raw[k]) return { ok: false, why: `${name}: ${k} is missing` };
  if (!isDay(raw.written)) return { ok: false, why: `${name}: written is not a day` };
  if (raw.updated && !isDay(raw.updated)) return { ok: false, why: `${name}: updated is not a day` };
  const covers: Covers[] = [];
  for (const c of raw.covers.split(';').map((s) => s.trim()).filter(Boolean)) {
    const cm = /^(species|genus|family)\s+(.+)$/.exec(c);
    if (!cm) return { ok: false, why: `${name}: covers "${c}" is not "species <name>", "genus <name>" or "family <name>"` };
    covers.push({ rank: cm[1] as Covers['rank'], name: cm[2].trim() });
  }
  if (!SETTINGS.some((s) => s.k === raw.setting)) return { ok: false, why: `${name}: setting is not one of the six` };
  if (raw.hemisphere !== 'north' && raw.hemisphere !== 'south') return { ok: false, why: `${name}: hemisphere is north or south` };
  const years = Number(raw.years);
  if (!Number.isInteger(years) || years < 0 || years > 100) return { ok: false, why: `${name}: years is a whole number` };
  if (raw.licence !== LICENCE) return { ok: false, why: `${name}: the licence is ${LICENCE}` };
  if (raw.source != null && (!raw.source.trim() || raw.source.length > 200)) return { ok: false, why: `${name}: source is where it was first published, 200 characters at most` };
  let climate: GuideHead['climate'];
  if (raw.climate) {
    const k = /\b([A-E][A-Za-z]{0,2})\b/.exec(raw.climate)?.[1], u = /\bzone\s*((?:[1-9]|1[0-3])[ab]?)\b/i.exec(raw.climate)?.[1];
    climate = { ...(k ? { koppen: k } : {}), ...(u ? { usda: u } : {}) };
  }
  const head: GuideHead = { title: raw.title, by: raw.by, written: raw.written, covers, setting: raw.setting as Setting, hemisphere: raw.hemisphere, years, licence: LICENCE, ...(raw.grower ? { grower: raw.grower } : {}), ...(raw.updated ? { updated: raw.updated } : {}), ...(climate ? { climate } : {}), ...(raw.source ? { source: raw.source.trim() } : {}) };
  const warnings = headings(m[2]).some((h) => h.toLowerCase() === DEPART.toLowerCase()) ? [] : [`${name}: no "${DEPART}" heading (the point of a guide; not refused)`];
  return { ok: true, guide: { name, head, body: m[2], warnings } };
}

export const headings = (body: string): string[] => body.split('\n').map((l) => /^#{1,3}\s+(.+?)\s*#*$/.exec(l)?.[1] ?? '').filter(Boolean);

/** The most exact guide for a species: one naming it, else its genus, else its family. Newest written first on a tie. */
export function guideFor(guides: readonly Guide[], species: { name: string; family?: string | null }): Guide | null {
  const genus = species.name.split(' ')[0];
  const by = (rank: Covers['rank'], name: string | null | undefined) => (name ? guides.filter((g) => g.head.covers.some((c) => c.rank === rank && c.name.toLowerCase() === name.toLowerCase())).sort((a, b) => (a.head.written < b.head.written ? 1 : -1))[0] : undefined);
  return by('species', species.name) ?? by('genus', genus) ?? by('family', species.family) ?? null;
}

/** Round 265 (UX-3's round 109, item 6): what of the page a guide covers, the most exact first, as `guideFor` chose it. */
export function coverOf(guide: Guide, species: { name: string; family?: string | null }): Covers | null {
  const genus = species.name.split(' ')[0];
  const has = (rank: Covers['rank'], name: string | null | undefined) => (name ? guide.head.covers.find((c) => c.rank === rank && c.name.toLowerCase() === name.toLowerCase()) ?? null : null);
  return has('species', species.name) ?? has('genus', genus) ?? has('family', species.family) ?? null;
}

/** Round 265 (item 6): a guide's opening paragraph as the grower wrote it, its Markdown marks taken out (a link keeps its
 * words, a picture is left out), nothing else changed. The first paragraph of prose: headings, lists and pictures are skipped. */
export function openingOf(body: string): string | null {
  const para: string[] = [];
  for (const line of body.replace(/\r\n?/g, '\n').split('\n')) {
    const t = line.trim();
    if (!t) { if (para.length) break; continue; }
    if (/^#{1,3}\s/.test(t) || /^[-*]\s|^\d+[.)]\s/.test(t) || /^!\[[^\]]*\]\([^)]*\)$/.test(t)) { if (para.length) break; continue; }
    para.push(t);
  }
  if (!para.length) return null;
  return para
    .join(' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1$2')
    .replace(/(^|\W)_([^_\s][^_]*)_(?=\W|$)/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim() || null;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Emphasis, links and pictures inside an already escaped line. A link is http(s) only; a picture is a file of the guide's own folder. */
function inline(s: string, folder: string): string {
  // Links and pictures first, held aside, so emphasis never reads an underscore or a star inside an address.
  const held: string[] = [];
  const hold = (html: string) => `\u0000${held.push(html) - 1}\u0000`;
  const t = s
    .replace(/!\[([^\]]*)\]\(([A-Za-z0-9._-]+\.(?:jpe?g|png|webp))\)/g, (_, alt, file) => hold(`<img src="${folder}/${file}" alt="${alt}" loading="lazy" decoding="async" />`))
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, text, href) => hold(`<a href="${href}" rel="nofollow ugc noopener noreferrer" target="_blank">${text}</a>`))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/(^|\W)_([^_\s][^_]*)_(?=\W|$)/g, '$1<em>$2</em>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, n) => held[Number(n)]);
}

/**
 * The body as HTML, from plain Markdown only. Everything is escaped before any of it is read, so a tag written in a guide
 * is shown as the characters typed. The "depart" section is set apart (`depart`), with a link to the species page.
 */
export function renderBody(body: string, folder: string, departLink?: string): string {
  const out: string[] = [];
  const lines = body.replace(/\r\n?/g, '\n').split('\n');
  let para: string[] = [];
  let list: { tag: 'ul' | 'ol'; items: string[] } | null = null;
  let inDepart = false;
  const flush = () => {
    if (para.length) { out.push(`<p>${inline(esc(para.join(' ')), folder)}</p>`); para = []; }
    if (list) { out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(esc(i), folder)}</li>`).join('')}</${list.tag}>`); list = null; }
  };
  for (const line of lines) {
    const h = /^(#{1,3})\s+(.+?)\s*#*$/.exec(line);
    const ul = /^\s*[-*]\s+(.+)$/.exec(line), ol = /^\s*\d+[.)]\s+(.+)$/.exec(line);
    if (h) {
      flush();
      if (inDepart) { out.push('</section>'); inDepart = false; }
      const level = Math.min(4, h[1].length + 1);
      if (h[2].toLowerCase() === DEPART.toLowerCase()) { out.push(`<section class="depart">`); inDepart = true; }
      out.push(`<h${level}>${inline(esc(h[2]), folder)}</h${level}>`);
      if (inDepart && departLink) out.push(`<p class="departlink"><a href="${esc(departLink)}">The habitat's figures, on the species page</a></p>`);
    } else if (ul || ol) {
      if (para.length) { out.push(`<p>${inline(esc(para.join(' ')), folder)}</p>`); para = []; }
      const tag = ul ? 'ul' : 'ol';
      if (list && list.tag !== tag) flush();
      list ??= { tag, items: [] };
      list.items.push((ul ?? ol)![1]);
    } else if (!line.trim()) flush();
    else { if (list) flush(); para.push(line.trim()); }
  }
  flush();
  if (inDepart) out.push('</section>');
  return out.join('\n');
}
