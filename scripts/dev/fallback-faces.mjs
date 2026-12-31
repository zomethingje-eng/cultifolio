// Prints the fallback @font-face block of src/lib/ui/theme.css, with each face's arithmetic, so the faces can be checked
// and drawn again: `node scripts/dev/fallback-faces.mjs` (`--css` prints the block alone). Nothing imports this.
//
// Each local face the font stacks fall back to is declared again, scaled so that its average letter is as wide as the web
// font's at the weight it stands in for, and with the web font's ascent and descent, so text set in it before the web fonts
// arrive wraps at the same words and its lines are the same height (round sixty-three; review of round sixty-two, 11).
//
//   size-adjust      = (web xWidthAvg / web unitsPerEm) / (local xWidthAvg / local unitsPerEm)
//   ascent-override  = (web ascent / web unitsPerEm) / size-adjust
//   descent-override = (web |descent| / web unitsPerEm) / size-adjust
//   line-gap-override = 0 (every web font here has a line gap of 0)
//
// xWidthAvg is capsize's weighted average advance (letter frequencies of English text, @capsizecss/unpack's `latin`
// weighting). The local faces' figures are @capsizecss/metrics 4.3.0's tables, read from the package in a scratch folder
// (not a dependency), except Liberation's and DejaVu's, read from the files on Linux.
//
// Round eighty-seven (the owner's type, 8 November): the web fonts are Source Sans 3, Source Serif 4 and Source Code Pro,
// the files in static/fonts/ (@fontsource-variable/source-sans-3 5.3.1, @fontsource-variable/source-serif-4 5.3.1, the
// optical-size italic, and @fontsource/source-code-pro 5.3.1 at 400), instanced at each weight with fontTools'
// varLib.instancer and weighted the same way; capsize's own figures agree where it has them (Source Sans 3 400: 418,
// italic 408, 600: 431). Source Serif 4 is set only in italic, for the scientific names, and only its italic is served,
// so the serif's faces are italic alone. Its width changes with its optical size, which the browser sets to the text's
// size in px (449 at 12, 426 at 18, 418 at 20, 400 at 44); the faces are scaled to its instance at 18, within 2.5% of
// it at every running-text size from 14 to 21 px, where a name in a sentence decides where the line wraps. A display
// name (the species page's 44 px heading) is one short line in either face. The monospace faces need no average: every
// advance in them is one width (Source Code Pro 600/1000, Consolas 1126/2048, Menlo and DejaVu Sans Mono 1233/2048,
// Liberation Mono 1229/2048).
//
// Weights: a family with a bold face has two faces, `100 500` and `600 900`; the bold face is scaled to the web font's
// 600, the weight of the site's buttons, section heads and wordmark. Segoe UI has a semibold, so its roman has three.
// A local bold face and not the regular one emboldened: Safari and Firefox widen synthetic bold glyphs (a pixel or so
// each), Chromium does not, so a bold the browser makes is a different width in each. The sans has its italic too (it is
// served, round eighty-seven), each with its own local italic: Segoe UI's italic is 2% narrower than its roman.
//
// Georgia's averages are measured, not capsize's (round eighty-seven, the owner's predeploy on Windows): with capsize's
// 931 and 1082, r63u U1 set the site's sentences in the Georgia faces at 102.7% and 103.1% of the web font's width at its
// 20 px, in Chromium and Firefox alike, where the Times New Roman faces measured 102.1%. That 2.1% is the optical size and
// not an error: the test sets 20 px, where the serif is narrower than at 18 (Liberation Serif, Times's metric twin,
// measures 100.2% at 18 px and 102.1% at 20 here). So Georgia's own error was the rest, 0.6% and 1.0%, and its averages
// are capsize's times that: 931 x 102.7/102.1 = 936.5, 1082 x 103.1/102.1 = 1092.6. Scaled by the whole of the 20 px
// figure, Georgia would have been exact at 20 px and 4% narrow at 15, the size of a name in a sentence.
//
// Five Linux faces are measured too (the first nightly on GitHub's Ubuntu runner, 4 December 2026; r63u U1 there, outside
// its 2.5%; the owner's PC has none of them): Liberation Sans 400 at 103.1% of Source Sans 3's width, Liberation Sans
// Bold Italic 96.5%, DejaVu Sans 400 97.0%, so their averages are the files' times that (913 x 1.0314 = 941.6, 983 x
// 0.9654 = 949, 1041 x 0.9686 = 1008.4); Liberation Serif Italic 102.7% and DejaVu Serif Bold Italic 103.5% at 20 px, of
// which 2.1% is the serif's optical size, as for Georgia: 836 x 102.7/102.1 = 840.9, 1168 x 103.46/102.1 = 1183.5.
//
// Round 267 (the gate on GitHub, 14 December 2026): every Linux face measured again on the runner, in each engine that
// sets it (r63u U1 writes its table there as a notice: Chromium, Firefox, WebKit's two), and each scaled by the mean of
// its engines, so that every engine is within 2.5% (the engines differ by up to 4.5% on one face; the faces of 4 December
// were fitted to one engine's figure and were 1 to 4% out in the others):
//   Liberation Sans 96.1/97.7/97.6% (mean 97.13%): 941.6 x 0.9713 = 914.6
//   Liberation Sans Bold 101.9/100.9% (mean 101.40%): 983 x 1.0140 = 996.8
//   Liberation Sans Italic 97.7/100.7% (mean 99.20%): 913 x 0.9920 = 905.7
//   Liberation Sans Bold Italic 103.6/104.2% (mean 103.90%): 949 x 1.0390 = 986
//   DejaVu Sans 102.3/103.8/103.7% (mean 103.27%): 1008.4 x 1.0327 = 1041.3
//   DejaVu Sans Bold 100.8/100.6% (mean 100.70%): 1176 x 1.0070 = 1184.2
//   DejaVu Sans Oblique 98.5/100.4% (mean 99.45%): 1041 x 0.9945 = 1035.3
//   DejaVu Sans Bold Oblique 102.5/100.2% (mean 101.35%): 1176 x 1.0135 = 1191.9
//   Liberation Serif Italic 102.7/101.6% (mean 102.15%): 840.9 x 1.0215 = 859 (836 since round 449: see below)
//   Liberation Serif Bold Italic 99.5/102.2% (mean 100.85%): 857 x 1.0085 = 864.3
//   DejaVu Serif Italic 97.9/102.4% (mean 100.15%): 1058 x 1.0015 = 1059.6
//   DejaVu Serif Bold Italic 96.7/101.0% (mean 98.85%): 1183.5 x 0.9885 = 1169.9
//
// Round 265 (r67h engines 4 on GitHub, 15 December 2026): the Liberation Sans faces measured again after round 267's fit,
// in all three engines (run 49443216991's notices), all within 0.3% of each other and all a little wide; a diagnostic
// (round-265-diag) found the front page at 390 px with its headline and first paragraph one line longer in the regular
// stand-in than in Source Sans 3, so the page moved 99 px as the web font came. Scaled again by the mean:
//   Liberation Sans 100.6/100.5/100.6% (mean 100.57%): 914.6 x 1.0057 = 919.8
//   Liberation Sans Bold 99.3/99.6% (mean 99.45%): 996.8 x 0.9945 = 991.3
//   Liberation Sans Italic 101.8/101.5% (mean 101.65%): 905.7 x 1.0165 = 920.6
//   Liberation Sans Bold Italic 100.0/100.4% (mean 100.20%): 986 x 1.0020 = 988

const WEB = {
  sans: { name: 'Source Sans 3', upm: 1000, ascent: 1024, descent: 400, xw: { 400: 418, 600: 431, 700: 443 }, xwi: { 400: 408, 600: 419 } },
  serif: { name: 'Source Serif 4', upm: 1000, ascent: 1036, descent: 335, xw: { 400: 480.6 }, xwi: { 400: 441 } },
  mono: { name: 'Source Code Pro', upm: 1000, ascent: 984, descent: 273, adv: 600 }
};

/** [family suffix, [[weight descriptor, style, web weight, locals, local xw, local upm]]] */
const SANS = [
  ['Segoe', [['100 500', 'normal', 400, ['Segoe UI', 'SegoeUI'], 908, 2048], ['600', 'normal', 600, ['Segoe UI Semibold', 'SegoeUI-Semibold'], 937, 2048], ['700 900', 'normal', 700, ['Segoe UI Bold', 'SegoeUI-Bold'], 973, 2048],
    ['100 500', 'italic', 400, ['Segoe UI Italic', 'SegoeUI-Italic'], 888, 2048], ['600 900', 'italic', 600, ['Segoe UI Semibold Italic', 'SegoeUI-SemiboldItalic'], 927, 2048]]],
  ['Roboto', [['100 500', 'normal', 400, ['Roboto Regular', 'Roboto-Regular', 'Roboto'], 911, 2048], ['600 900', 'normal', 600, ['Roboto Bold', 'Roboto-Bold'], 926, 2048],
    ['100 500', 'italic', 400, ['Roboto Italic', 'Roboto-Italic'], 886, 2048], ['600 900', 'italic', 600, ['Roboto Bold Italic', 'Roboto-BoldItalic'], 900, 2048]]],
  ['Helvetica Neue', [['100 500', 'normal', 400, ['Helvetica Neue', 'HelveticaNeue'], 450, 1000], ['600 900', 'normal', 600, ['Helvetica Neue Bold', 'HelveticaNeue-Bold'], 480, 1000],
    ['100 500', 'italic', 400, ['Helvetica Neue Italic', 'HelveticaNeue-Italic'], 448, 1000], ['600 900', 'italic', 600, ['Helvetica Neue Bold Italic', 'HelveticaNeue-BoldItalic'], 481, 1000]]],
  ['Arial', [['100 500', 'normal', 400, ['Arial', 'ArialMT'], 913, 2048], ['600 900', 'normal', 600, ['Arial Bold', 'Arial-BoldMT'], 983, 2048],
    ['100 500', 'italic', 400, ['Arial Italic', 'Arial-ItalicMT'], 913, 2048], ['600 900', 'italic', 600, ['Arial Bold Italic', 'Arial-BoldItalicMT'], 983, 2048]]],
  ['Liberation', [['100 500', 'normal', 400, ['Liberation Sans', 'LiberationSans'], 919.8, 2048], ['600 900', 'normal', 600, ['Liberation Sans Bold', 'LiberationSans-Bold'], 991.3, 2048],
    ['100 500', 'italic', 400, ['Liberation Sans Italic', 'LiberationSans-Italic'], 920.6, 2048], ['600 900', 'italic', 600, ['Liberation Sans Bold Italic', 'LiberationSans-BoldItalic'], 988, 2048]]],
  ['DejaVu', [['100 500', 'normal', 400, ['DejaVu Sans', 'DejaVuSans'], 1041.3, 2048], ['600 900', 'normal', 600, ['DejaVu Sans Bold', 'DejaVuSans-Bold'], 1184.2, 2048],
    ['100 500', 'italic', 400, ['DejaVu Sans Oblique', 'DejaVuSans-Oblique'], 1035.3, 2048], ['600 900', 'italic', 600, ['DejaVu Sans Bold Oblique', 'DejaVuSans-BoldOblique'], 1191.9, 2048]]]
];
// Round 268 (UX-5; the owner's ruling of 15 December 2026): the serif is two fixed files at 400, upright and italic,
// Adobe's static cut, which matches the variable font at optical size 14 (widths within 0.006%, measured in Chromium).
// Every weight is drawn from the 400 (the @font-face is declared 100 900), so each family falls back to its local regular
// and italic at every weight; the bold faces go. The web figures are measured against the old ones on r63u's sentences
// at 200 px (Chromium and Firefox agree to 0.02%): the italic at 14 is 103.52% of the variable italic at 18, so 426 x
// 1.0352 = 441; the upright is 108.98% of the italic, so 441 x 1.0898 = 480.6. The local italic figures are unchanged
// (the local fonts did not change). Georgia's and Times New Roman's upright are measured on the owner's PC the same way:
// Georgia 93.06% of the upright web serif (0.4806 x 0.9306 x 2048 = 916), Times New Roman 85.02% (836.8). The method
// agrees with the italics already here: it gives Times New Roman Italic 838.5 and Georgia Italic 939.2 against 836 and
// 936.5. Liberation Serif is Times New Roman's metric twin, so it starts at Times's 836.8; Noto Serif's and DejaVu
// Serif's upright start at their italic's figure; all three are on no machine here and are measured on GitHub's runner
// by r63u U1 and fitted again before the round is committed.
// Round 449 (r63u U1 on GitHub, 31 December 2026): Liberation Serif Italic's 859 was fitted at 20 px, where Chromium on
// Linux draws letters at whole pixels; at 200 px it set the sentences at 97.5% in round 448 and 97.1% with the front
// page's new first line. It is Times New Roman Italic's metric twin, so it takes Times's 836, as the upright takes 836.8.
const pair = (r, i, upm) => [['100 900', 'normal', 400, ...r, upm], ['100 900', 'italic', 400, ...i, upm]];
const SERIF = [
  ['Georgia', pair([['Georgia'], 916], [['Georgia Italic', 'Georgia-Italic'], 936.5], 2048)],
  ['Times', pair([['Times New Roman', 'TimesNewRomanPSMT'], 836.8], [['Times New Roman Italic', 'TimesNewRomanPS-ItalicMT'], 836], 2048)],
  ['Noto', pair([['Noto Serif', 'NotoSerif-Regular', 'NotoSerif'], 469], [['Noto Serif Italic', 'NotoSerif-Italic'], 469], 1000)],
  ['Liberation', pair([['Liberation Serif', 'LiberationSerif'], 836.8], [['Liberation Serif Italic', 'LiberationSerif-Italic'], 836], 2048)],
  ['DejaVu', pair([['DejaVu Serif', 'DejaVuSerif'], 1059.6], [['DejaVu Serif Italic', 'DejaVuSerif-Italic'], 1059.6], 2048)]
];
/** [suffix, locals, advance, upm] */
const MONO = [
  ['Consolas', ['Consolas'], 1126, 2048],
  ['Menlo', ['Menlo Regular', 'Menlo-Regular', 'Menlo'], 1233, 2048],
  ['Liberation', ['Liberation Mono', 'LiberationMono'], 1229, 2048],
  ['DejaVu', ['DejaVu Sans Mono', 'DejaVuSansMono'], 1233, 2048]
];

const pct = (x) => `${(x * 100).toFixed(4).replace(/\.?0+$/, '')}%`;
const css = [];
const notes = [];
function face(family, weight, style, locals, web, webWidth, localWidth, why) {
  const s = webWidth / localWidth;
  const a = web.ascent / web.upm / s, d = web.descent / web.upm / s;
  notes.push(`${family} ${weight} ${style}: ${why}; size ${pct(s)}, ascent ${(web.ascent / web.upm).toFixed(4)} / ${s.toFixed(5)} = ${pct(a)}, descent ${(web.descent / web.upm).toFixed(4)} / ${s.toFixed(5)} = ${pct(d)}`);
  const w = weight === '400' ? '' : ` font-weight: ${weight};`;
  const st = style === 'normal' ? '' : ` font-style: ${style};`;
  css.push(`@font-face { font-family: '${family}';${st}${w} src: ${locals.map((l) => `local('${l}')`).join(', ')}; ascent-override: ${pct(a)}; descent-override: ${pct(d)}; line-gap-override: 0%; size-adjust: ${pct(s)}; }`);
}
for (const [suffix, faces] of SANS) for (const [w, st, ww, locals, xw, upm] of faces) {
  const web = WEB.sans; const wx = (st === 'italic' ? web.xwi : web.xw)[ww];
  face(`Source Sans 3 Fallback ${suffix}`, w, st, locals, web, wx / web.upm, xw / upm, `(${wx}/${web.upm}) / (${xw}/${upm}), ${web.name} ${st === 'italic' ? 'italic ' : ''}${ww} over ${locals[0]}`);
}
for (const [suffix, faces] of SERIF) for (const [w, st, ww, locals, xw, upm] of faces) {
  const web = WEB.serif; const wx = (st === 'italic' ? web.xwi : web.xw)[ww];
  face(`Source Serif 4 Fallback ${suffix}`, w, st, locals, web, wx / web.upm, xw / upm, `(${wx}/${web.upm}) / (${xw}/${upm}), ${web.name} ${st === 'italic' ? 'italic ' : ''}${ww} (optical size 14) over ${locals[0]}`);
}
for (const [suffix, locals, adv, upm] of MONO) {
  const web = WEB.mono;
  face(`Source Code Pro Fallback ${suffix}`, '400', 'normal', locals, web, web.adv / web.upm, adv / upm, `(${web.adv}/${web.upm}) / (${adv}/${upm}), one advance each`);
}
if (process.argv.includes('--css')) console.log(css.join('\n'));
else console.log(notes.join('\n') + '\n\n' + css.join('\n'));
