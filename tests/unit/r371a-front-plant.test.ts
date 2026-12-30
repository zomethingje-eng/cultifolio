/**
 * r371a (round 371; the owner's choice of 22 December 2026): the front page opens with Welwitschia mirabilis every day.
 * 1. The page asks for it first, before the day's list, and a plant of the day stands in where its record cannot be read.
 * 2. The card is headed "Today's plant" only over a plant the date took. 3. /about/how says it is a choice, and what stands in.
 * 4. Its photograph is its page's lead, the chosen wild one (round 447: by the hand list, so the two pages cannot differ). 5. One date gives the day and the month; the season's words.
 * On 99bbafc1: all FAILED (no FRONT_PLANT; one heading; "chosen by rule").
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Dossier } from '$dossier/schema';
import { heroOf } from '$dossier/dedupe';
import { HAND } from '$lib/core/hand-list';
import { FRONT_PLANT, frontPicks, todayOf, todaysPlant } from '$lib/server/todays-plant';

const KEY = (JSON.parse(readFileSync('fixtures/dossiers/index.json', 'utf8')) as Array<{ key: string; slug: string }>).find((e) => e.slug === 'copiapoa-cinerea')!.key;
const rec = (slug: string) => ({ ...(JSON.parse(readFileSync(`fixtures/dossiers/s/v3/${KEY}.json`, 'utf8')) as Dossier), slug });

describe('r371a', () => {
  it('1: Welwitschia first, on any day; the day\'s where it cannot be read', async () => {
    expect(FRONT_PLANT).toBe('welwitschia-mirabilis');
    const picks = frontPicks([{ slug: 'copiapoa-cinerea' }]);
    for (const day of ['2026-12-23', '2027-06-01']) expect(await todaysPlant(picks, day, async (s) => rec(s))).toMatchObject({ slug: FRONT_PLANT, chosen: true });
    expect(await todaysPlant(picks, '2026-12-23', async (s) => { if (s === FRONT_PLANT) throw new Error('not read'); return rec(s); })).toMatchObject({ slug: 'copiapoa-cinerea', chosen: false });
  });
  it('2: the heading follows which it is', async () => {
    const { render } = await import('svelte/server');
    const Exhibit = (await import('$lib/ui/front/Exhibit.svelte')).default;
    const head = (slug: string) => render(Exhibit, { props: { today: todayOf(rec(slug), '2026-12-23')!, withClimate: 1 } }).body.replace(/<!--[\s\S]*?-->/g, '');
    expect(head(FRONT_PLANT)).toContain('From the reference<');
    expect(head(FRONT_PLANT)).not.toContain("Today's plant");
    expect(head('copiapoa-cinerea')).toContain("Today's plant<");
  });
  it('3: /about/how says so', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    for (const w of ['<i>Welwitschia mirabilis</i> every day', "by the owner's choice of 22 December 2026, not by a rule", 'taken in turn by the date', 'which iNaturalist does not mark cultivated', 'a plant of the day stands in']) expect(how).toContain(w);
  });
  it('4: its photograph is its page\'s lead: the chosen one while the page holds it, else the rule\'s', () => {
    const FRONT_PHOTO = HAND.photos.find((p) => p.do === 'lead' && p.page === FRONT_PLANT)!.id;
    expect(FRONT_PHOTO).toBe('145086665');
    const d = rec(FRONT_PLANT);
    const lead = todayOf(d, '2026-12-23')!.photo.src;
    const wild = { ...d.photos[0], src: 'inat', id: FRONT_PHOTO, captive: false, url: `https://inaturalist-open-data.s3.amazonaws.com/photos/${FRONT_PHOTO}/large.jpeg`, thumb: `https://inaturalist-open-data.s3.amazonaws.com/photos/${FRONT_PHOTO}/medium.jpeg` };
    const withIt = (p: object) => ({ ...d, photos: [...d.photos, { ...wild, ...p }] }) as Dossier;
    expect(todayOf(withIt({}), '2026-12-23')!.photo.src).toContain(`/${FRONT_PHOTO}/medium`);
    expect(heroOf(withIt({}).photos)!.id).toBe(FRONT_PHOTO); // its own page's
    expect(todayOf(d, '2026-12-23')!.photo.src).toBe(lead);
    expect(lead).not.toContain(FRONT_PHOTO);
  });
  it('5: the heading\'s day and the figure\'s month are one date\'s; the season says why none is named', async () => {
    const { render } = await import('svelte/server');
    const Exhibit = (await import('$lib/ui/front/Exhibit.svelte')).default;
    const text = (date: string, year?: string) => render(Exhibit, { props: { today: { ...todayOf(rec(FRONT_PLANT), date)!, turn: null, ...(year ? { year } : {}) }, withClimate: 1 } }).body.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' ');
    expect(text('2026-09-22')).toMatch(/22 September[\s\S]*a typical September day's high/);
    expect(text('2026-12-22')).toMatch(/22 December[\s\S]*a typical December day's high/);
    expect(text('2026-12-22', 'No rainy season read; the cooler months are June to November')).toMatch(/\d+ mm of rain in an average year, too little for the site to name a rainy season\. The cooler months are June to November\./); // round 433: said plainly, the rule in the rain's note
    expect(text('2026-12-22', 'No rainy season read, and an even temperature')).toContain('too little for the site to name a rainy season. The temperature is even.');
  });
});
