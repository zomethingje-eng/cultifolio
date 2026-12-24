import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildBundle, type Corpus } from '../../scripts/export-corpus-lib';
import { Dossier as DossierShape } from '$dossier/schema';

function fixtures(): Corpus {
  const index = JSON.parse(readFileSync('fixtures/dossiers/index.json', 'utf8'));
  const dossiers = new Map<string, Record<string, unknown>>();
  for (const r of index) dossiers.set(r.key, JSON.parse(readFileSync(`fixtures/dossiers/s/v3/${r.key}.json`, 'utf8')));
  return { index, dossiers, report: 'fixture report' };
}

describe('dataset bundle', () => {
  const b = buildBundle(fixtures(), { version: '2026.09', homepage: 'https://example.test', repo: 'https://example.test/repo', today: '2026-09-17' });

  it('carries every species as built, plus the flat files and the terms', () => {
    expect(b.species).toBe(5); // five since round seventy-nine's page without a GBIF key, Hesperocyparis lusitanica
    expect(b.withClimate).toBe(2);
    expect(Object.keys(b.files).sort()).toEqual(['CITATION.cff', 'LICENSE.md', 'README.md', 'build-report.txt', 'climate.csv', 'index.json', 'species.csv', 'species/copiapoa-cinerea.json', 'species/copiapoa-humilis.json', 'species/hesperocyparis-lusitanica.json', 'species/refusia-testii.json', 'species/welwitschia-mirabilis.json']);
    expect(JSON.parse(b.files['species/copiapoa-cinerea.json']).name.scientific).toBe('Copiapoa cinerea');
  });

  it('species.csv has one row per species with derived columns filled only where derivable', () => {
    const lines = b.files['species.csv'].replace(/^﻿/, '').trim().split('\n');
    expect(lines).toHaveLength(6);
    const head = lines[0].split(',');
    const cop = Object.fromEntries(lines.find((l) => l.includes('Copiapoa cinerea'))!.split(',').map((v, i) => [head[i], v]));
    expect(cop.marker_lat).toBe('-28.5'); // a grid point: the fixture's densest cluster holds no openly licensed record
    expect(cop.growing_season).toBe('cool'); // under 120 mm: the temperature rule's cooler half, not a rain season
    expect(cop.climate_status).toBe('ok');
    const ref = Object.fromEntries(lines.find((l) => l.includes('Refusia testii'))!.split(',').map((v, i) => [head[i], v]));
    expect(ref.climate_status).toBe('refused');
    expect(ref.growing_season).toBe('');
    expect(ref.annual_precip_mm).toBe('');
    // A page without a GBIF key (round seventy-nine): no GBIF id, its climate pending for the reason its record gives.
    const hes = Object.fromEntries(lines.find((l) => l.includes('Hesperocyparis lusitanica'))!.split(',').map((v, i) => [head[i], v]));
    expect(hes.key).toBe('k457911');
    expect(hes.gbif_id).toBe('');
    expect(hes.climate_status).toBe('pending');
  });

  it('climate.csv has twelve rows per species with climate', () => {
    const lines = b.files['climate.csv'].replace(/^﻿/, '').trim().split('\n');
    expect(lines).toHaveLength(1 + 12 * 2);
    expect(lines[1].split(',').slice(0, 3)).toEqual(['k2735933', 'Copiapoa cinerea', '1']);
  });

  it('README states the counts and the terms name every source', () => {
    expect(b.files['README.md']).toContain('5 species, 2 with a habitat climate');
    expect(b.files['README.md']).toContain('2026.09');
    // Round 383: it said the files were "exactly as the build wrote it" while a listed plant's positions are rounded (375, 377).
    expect(b.files['README.md']).not.toContain('exactly as the build wrote it');
    expect(b.files['README.md']).toContain('is rounded to a tenth of a degree, here and in the CSV files');
    // 7 December 2026, before the first deposit: the README said nothing in it "was written by a person" while each species
    // file carries its Wikipedia summary, which people wrote (on a7b0df7 this check FAILED).
    expect(b.files['README.md']).not.toContain('Nothing in it was written by a person');
    expect(b.files['README.md']).toContain("its one piece of prose is each species' Wikipedia summary");
    for (const s of ['GBIF', 'World Checklist', 'CHELSA', 'NASA POWER', 'Wikipedia', 'iNaturalist', 'OpenAlex', 'CC BY-SA']) expect(b.files['LICENSE.md']).toContain(s);
    // Round 385: every part of a species file is named with its source and terms. On db80d8ea thirteen were not, eight of them other people's data
    // (Kew's risk predictions, ChromoDB, WFO, CITES, RESOLVE, ETOPO, the type specimens, the flowering counts): this check FAILED.
    for (const k of Object.keys(DossierShape.entries)) expect(b.files['LICENSE.md'], k).toMatch(new RegExp('`' + k + '[.`]'));
    for (const s of ['elevationRange', 'ecoregions', 'snowDays', 'freezeThaw', 'place', 'extremes']) expect(b.files['LICENSE.md'], s).toContain('`climate.' + s + '`');
    expect(b.files['LICENSE.md']).toContain('IUCN Red List categories that https://example.test shows are not in this bundle');
  });
});
