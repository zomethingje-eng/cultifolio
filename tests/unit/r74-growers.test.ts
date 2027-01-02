/**
 * Round seventy-four, the owner's late decision: the site is for every home grower, indoors, on a patio or in a
 * greenhouse, from succulents to leafy plants and orchids, not for cactus, succulent or bulb growers. No page, about
 * page, title, description, share text, link-preview image, manifest or README pitches it to one kind of grower.
 *
 * The guard reads every visible string in src (`helpers/visible-text.ts`: markup, attributes and string literals, never
 * comments or identifiers) and the files a reader meets outside the pages. A mention of cacti, succulents, bulbs or
 * caudices is allowed only where it is a fact, each named below: the care groups, the search's generic nouns, a caudex
 * measurement, the example collection's own greenhouse, and the account of how today's species list was derived. On
 * r74base it failed on the front page's title, og:title, description, introduction and welcome ("Grow cacti, succulents
 * or bulbs?"), the link preview's alt and image words, and the README.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { piecesOf } from './helpers/visible-text';
import { OG_ALT } from '$lib/ui/ref/head';

const KIND = /\b(cact(us|i|uses)|succulents?|bulbs?|caudex|caudices|caudiciforms?)\b/gi;

/** Each factual mention, by file and the words around it. Every entry must still be found (a stale one fails). */
const ALLOWED: Array<[string, RegExp]> = [
  ['src/lib/browse/place-sentence.ts', /^(?:succulents?|bulbs?)$/], // round 366: words a searcher types for plants, read by the rule; shown only as the searcher typed them, quoted
  // the care groups, a table of convention the species page and the about page name as such
  ['src/lib/core/arch.ts', /Cactus or succulent|cacti and succulents|Bulb, tuber or caudex|bulbs, tubers and caudiciforms/],
  // the groups' agreement with Kew's lifeform, and Kew's own words quoted (round eighty-one, the owner's decision on D2)
  // the search's generic nouns, listed
  ['src/lib/core/rounded-words.ts', /CITES lists the succulent species of/], // round 377: CITES's own listing, "Euphorbia spp. (succulent species only)"
  ['src/lib/core/search.ts', /^(bulb|cactus|succulent)$/],
  ['src/lib/browse/views.ts', /^(?:Cacti and succulents of |Cape bulbs and tubers of )/], // round 457: the ready-made views of a plant group, named by the group they filter to
  // Round eighty-four: /about/how rewritten as lists; the same facts, each pattern its own.
  ['src/routes/about/how/+page.svelte', /plant groups, such as "cactus or succulent"|The groups: cactus or succulent; bulb, tuber or caudex;/],
  ['src/routes/about/how/+page.svelte', /"Succulent" or "semisucculent" for a cactus or succulent\. A geophyte, bulb, corm, tuber or caudex for a bulb, tuber or caudex\.|Groundsel would be "a cactus or succulent" by its genus, Senecio, and bitter melon "a bulb, tuber or caudex"/],
  ['src/routes/about/how/+page.svelte', /The list: bulb, buttercup, cactus,|shrub, snowdrop, succulent, sumac|lily, daisy, palm, fern, cactus or orchid|"Pariette Cactus"/],
  ['src/routes/about/how/+page.svelte', /of 173 collector genera taken whole: the cacti, the mesembs, the stapeliads and caudiciforms, the winter-growing bulbs and their like/],
  // Round 416: the same groups by Kew's own words, and the round's line in Changes that names one
  ['src/routes/about/how/+page.svelte', /and not one Kew calls a bulb, tuber, corm, caudex or succulent\.|Cactus or succulent, where Kew says "succulent"\.|Bulb, tuber or caudex, where Kew says so of a plant/],
  ['src/lib/changes/rounds.ts', /which grows from a tuber, was called a tropical foliage plant\. It is now in "bulb, tuber or caudex"\./],
  // a caudex's diameter, a measurement a grower records
  ['src/lib/db/types.ts', /caudex|Caudex/],
  // round 187: the same measure, named in a grower's report as the tracker names it
  ['src/lib/growers/report.ts', /^caudex$/],
  ['src/routes/plants/[acc]/+page.svelte', /^caudex$/],
  ['src/routes/about/formats/+page.svelte', /spread, caudex and/],
  // the CITES Appendices' own words for a listing, quoted (round eighty-seven, stage 2: the sources agent's CITES rules)
  ['src/routes/about/how/+page.svelte', /the listing is of "succulent species only"/],
  // the owner's own line on /about, approved for the footer (round eighty-seven, plan D5): a fact about who made the site,
  // not a pitch to one kind of grower
  ['src/routes/about/+page.svelte', /Made by JF, who grows cacti, succulents and rare bulbs/], // round 196: by his initials
  // (the footer's first line, round 155's "An independent plant reference", was allowed here; since round 198 it is the
  // site's short form, $lib/ui/site-words, and needs no allowance)
  // an item of an accession is an offset, a division or a bulb split, the plan's own words for a kind of propagation (round
  // eighty-seven, t1; F1), and the BCSS Field Number Database is the British Cactus and Succulent Society's, by its name (F3)
  ['src/routes/plants/[acc]/+page.svelte', /^A bulb split$|^bulb split$/],
  ['src/routes/about/formats/+page.svelte', /an offset, division or bulb split of an accession/],
  ['src/routes/about/how/+page.svelte', /An offset, division or bulb split can be split off a plant/],
  ['src/routes/about/privacy/+page.svelte', /the British Cactus and Succulent Society's database only when you press/],
  ['src/routes/plants/[acc]/+page.svelte', /Opens the British Cactus and Succulent Society's database/],
  // the example collection's own greenhouse bench
  ['src/lib/ui/grow/demo-seed.ts', /The cacti, in full sun\./],
  // Round 273 (UX-5 5.3): Compare's first pair named for what both are, as the other two are (two pines, two calliandras):
  // Astrophytum asterias and Copiapoa cinerea are both of Cactaceae, a fact of the two pages
  ['src/lib/browse/compare-pairs.ts', /^Two cacti$/],
  // Round 194 (the review hand-off's 72, decision 5): the front page's doors, each a list of Kew's families named as growers
  // name them; /about/how names each door with the families it opens (a fact of the page, never a care group).
  ['src/routes/about/how/+page.svelte', /Cacti \(Cactaceae\), Mesembs \(Aizoaceae\), Orchids \(Orchidaceae\), Bulbs \(Amaryllidaceae, Iridaceae and Liliaceae\)/],
  // how today's species list was derived: a fact about the corpus, worded as how it was built
  // (and round seventy-nine's, docs/PENDING-ABOUT-HOW-R79.md, once scripts/about-how-r79.mjs writes it),
  // Round 201 (the review hand-off's 81): a society's own name, Kew's life-form words that pick its site, and the fact that
  // no site in the table covers cacti and succulents yet
  ['src/lib/ui/ref/growers-sites.ts', /Pacific Bulb Society|a bulb, corm, tuber or geophyte|not a succulent/],
  ['src/routes/about/how/+page.svelte', /Pacific Bulb Society's wiki|describes a bulb, corm, tuber or geophyte|cacti and other succulents for now/],
  // Round 202 (the review hand-off's 77.2): the care groups as a browse filter: the CSV's column names the groups as
  // arch.ts does, and the search reads each group's words for its page ("carnivorous" was the saguaro)
  ['src/lib/browse/csv.ts', /Cactus or succulent; Bulb, tuber or caudex;/],
  ['src/lib/browse/habitat-filters.ts', /^(cactus|cacti|succulents?|cactus or succulent|cacti and succulents|bulbs?|caudex|caudiciforms?|bulb, tuber or caudex|bulbs, tubers and caudiciforms)$/],
  // Round 464: a society's own name, as the source of published guides
  ['src/lib/changes/rounds.ts', /the Henry Shaw Cactus and Succulent Society/],
  ['src/lib/changes/rounds.ts', /the Pacific Bulb Society/],
  ['src/lib/published/guide.ts', /Pacific Bulb Society/],
  // Round 346: the storage organ list's row on /about/how names Howard et al.'s four classes (a fact of the source).
  ['src/routes/about/how/+page.svelte', /The storage organ of a monocot: bulb, corm, rhizome or tuber\./]
];

function files(dir: string): string[] {
  return (readdirSync(dir, { recursive: true }) as string[]).map((f) => join(dir, f).replaceAll('\\', '/')).filter((f) => /\.(svelte|ts)$/.test(f) && !f.endsWith('.d.ts')).sort();
}

describe('round seventy-four: the site speaks to every home grower, not to cactus, succulent or bulb growers', () => {
  it('no page or module mentions one kind of plant except where it is a fact, each named', () => {
    const found: string[] = [];
    const used = new Set<RegExp>();
    // the corpus build's own code is not served (src/lib/dossier); everything else in src is
    for (const f of files('src').filter((f) => !f.startsWith('src/lib/dossier/'))) {
      for (const p of piecesOf(f, readFileSync(f, 'utf8'))) {
        const t = p.text.replace(/\s+/g, ' ');
        const covered: Array<[number, number]> = [];
        for (const [file, re] of ALLOWED) if (file === f) for (const m of t.matchAll(new RegExp(re.source, re.flags + 'g'))) { covered.push([m.index!, m.index! + m[0].length]); used.add(re); }
        for (const m of t.matchAll(KIND)) if (!covered.some(([a, b]) => m.index! >= a && m.index! < b)) found.push(`${f}:${p.line}: …${t.slice(Math.max(0, m.index! - 60), m.index! + 60)}…`);
      }
    }
    expect(found).toEqual([]);
    expect(ALLOWED.filter(([, re]) => !used.has(re)).map(([f, re]) => `${f}: ${re.source}`)).toEqual([]);
  }, 60_000); // reads every file in src: about 5 s alone, past the default 20 s when the whole suite shares two cores
  it('the files a reader meets outside the pages say the same: the link preview, its image, the manifest, the app shell', () => {
    for (const [name, text] of [['OG_ALT', OG_ALT], ['scripts/dev/og.html', readFileSync('scripts/dev/og.html', 'utf8')], ['static/app/manifest.webmanifest', readFileSync('static/app/manifest.webmanifest', 'utf8')], ['src/app.html', readFileSync('src/app.html', 'utf8')]] as const) expect(text.match(KIND), name).toBeNull();
    // Round ninety-one: the card in the site's look, its words checked against /about (docs/REVIEW-ROUND-91.md).
    expect(OG_ALT).toContain('A reference to plants and their native habitats, to inform cultivation. More than 77,000 species, every figure with its source.');
  });
  it('the README is for anyone who grows plants at home; succulents are named only as one end of that range', () => {
    const readme = readFileSync('README.md', 'utf8');
    expect(readme).toContain('Cultifolio is for anyone who grows plants at home, indoors, on a patio or in a greenhouse, from succulents to leafy plants and orchids');
    expect(readme.replace('from succulents to leafy plants and orchids', '').match(KIND)).toBeNull();
  });
  it('the front page says what it is for every grower, with the live count, and the welcome says spaces', () => {
    const home = readFileSync('src/routes/+page.svelte', 'utf8');
    expect(home).toContain('<li>{SITE_REACH}, {fmtN(data.total)} species so far, each with its habitat climate where its records allow one.</li>');
    // Round eighty-two (the second review's 7): its first sentence says both halves, the record's list after it.
    expect(home).toContain("<span class=\"wlead\"><b>A reference to {fmtN(data.total)} species, every figure sourced, and a record of your own plants, kept on this device.</b></span>");
    expect(home).toContain("<b>Keep your plants' record on this device:</b> watering read against each species' habitat season, spaces, seed batches");
    expect(home).not.toMatch(/Grow cacti|cactus, succulent and bulb|plants most grown alongside them/i);
  });
});
