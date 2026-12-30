/**
 * Round sixty-three, agent U (U1): the fallback faces, on whatever machine runs this. Every fallback face whose local font
 * this machine has is measured against the web font it stands in for, at the weight and style it stands in for, on the
 * site's own sentences: a line set in it must be within 2.5% of the web font's width, or text set in it before the web
 * fonts arrive wraps at other words when they come (the layout shift the review of round sixty-two, 11, measured on
 * Windows: 0.107 on the front page). On Linux this checks the Liberation and DejaVu faces, on the owner's Windows PC the
 * Segoe UI, Georgia, Times New Roman, Arial and Consolas ones, on a Mac Helvetica Neue, Georgia and Menlo; a face whose
 * local font is missing is listed and skipped, as the browser skips it.
 *
 * Before this round the monospace stack had no fallback face: Consolas set DM Mono's text 8.4% narrower (0.550 em a
 * letter against 0.600), and the bold and italic faces were the regular one emboldened or slanted by the browser
 * (Newsreader's italic is 6% narrower than its roman; Georgia's synthetic italic is not).
 */
import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { webFaces } from './helpers/faces';

const SENTENCES = [
  'A reference to plants and their native habitats, to inform cultivation, 8,945 species so far, each with its habitat climate where its records allow one.', // the front page's first line since round seventy-four
  'Every figure names its source. No sign-up. Your plants stay on your device, or sync encrypted if you choose.',
  'Copiapoa cinerea var. columna-alba, Lithops lesliei, Astrophytum asterias, Haworthia cooperi var. truncata'
];
const MONO = ['8,947 species · 6,312 with habitat climate', '2026-0001 2026-0002 ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

test.use({ serviceWorkers: 'block' });

test('r63u U1: every fallback face this machine has sets the site\'s sentences within 2.5% of the web font\'s width', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/about/how');
  await page.locator('html[data-ready]').waitFor({ state: 'attached', timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  await webFaces(page); // round 387: this page asks for no Source Code Pro in time, so it is measured in faces taken here
  const out = await page.evaluate(async ({ SENTENCES, MONO }) => {
    // The faces of round eighty-seven (DESIGN-87): Source Sans 3, Source Serif 4 (upright and italic, round 268) and Source Code Pro.
    const webOf = (fam: string) => (fam.startsWith('Source Sans 3') ? 'Source Sans 3' : fam.startsWith('Source Serif 4') ? 'Source Serif 4' : 'Source Code Pro');
    const span = document.createElement('span');
    // Round 267: measured at 200 px, the serif's optical size held at its 20 px instance. Chromium on Linux draws hinted
    // text at whole pixel sizes, so at 20 px a face's width moved in steps of about 5% (GitHub's runner: Liberation Sans
    // 96.1% at one size-adjust and 103.1% at one 3% smaller); a pixel at 200 px is 0.5%. The width ratio is the same.
    span.style.cssText = 'position:absolute;left:-99999px;top:0;white-space:nowrap;font-size:200px;letter-spacing:0;font-synthesis:none';
    document.body.appendChild(span);
    const width = (family: string, weight: string, style: string, text: string) => {
      span.style.fontFamily = `'${family}'`; span.style.fontWeight = weight; span.style.fontStyle = style; span.textContent = text;
      // Round 268: the serif is two fixed files (optical size 14), so no optical size is set.
      return span.getBoundingClientRect().width;
    };
    const rows: Array<{ face: string; ratio: number }> = [];
    const missing: string[] = [];
    for (const f of [...document.fonts]) {
      const fam = f.family.replace(/^"|"$/g, '');
      if (!fam.includes(' Fallback ')) continue;
      const weight = f.weight.split(' ')[0] === '100' ? '400' : f.weight.split(' ')[0] === 'normal' ? '400' : f.weight.split(' ')[0];
      const name = `${fam} ${f.weight} ${f.style}`;
      try { await f.load(); } catch { missing.push(name); continue; }
      if (f.status !== 'loaded') { missing.push(name); continue; }
      const web = webOf(fam);
      await document.fonts.load(`${f.style === 'italic' ? 'italic ' : ''}${weight} 20px "${web}"`).catch(() => null); // Firefox rejects for a face that came late; webFaces has taken it
      const texts = fam.startsWith('Source Code Pro') ? MONO : SENTENCES;
      // The variable faces are declared at 200 to 900; Source Code Pro at 400 alone (its other weights are drawn from it).
      const w = web === 'Source Code Pro' ? '400' : weight;
      let a = 0, b = 0;
      for (const t of texts) { a += width(fam, weight, f.style, t); b += width(web, w, f.style, t); }
      rows.push({ face: name, ratio: a / b });
    }
    span.remove();
    return { rows, missing };
  }, { SENTENCES, MONO });
  console.log(`fallback faces against the web fonts:\n  ${out.rows.map((r) => `${r.face}: ${(r.ratio * 100).toFixed(1)}%`).join('\n  ')}\n  not on this machine: ${out.missing.length}`);
  // Round 267: the table kept as a file, which the gate on GitHub writes out as a notice anyone can read (the faces of
  // Linux are measured there, and nowhere on the owner's PC).
  if (process.env.GITHUB_ACTIONS) { mkdirSync('test-results', { recursive: true }); writeFileSync(`test-results/notice-r63u-${test.info().project.name}.txt`, out.rows.map((r) => `${r.face}: ${(r.ratio * 100).toFixed(1)}%`).join('\n') + '\n'); }
  test.skip(out.rows.length === 0, 'none of the fallback faces\' local fonts is on this machine, so nothing here can be measured');
  for (const r of out.rows) expect.soft(Math.abs(r.ratio - 1), `${r.face} sets the sentences at ${(r.ratio * 100).toFixed(1)}% of the web font's width`).toBeLessThan(0.025);
});
