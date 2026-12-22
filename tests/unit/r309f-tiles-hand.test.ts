/**
 * r309f, round 309's mend of 18 December 2026 (rule 3: a photograph's subject is matched by rule or left out). Round 309
 * had each tile of "A few to start with" show its page's wild photograph by the front page's rule (`frontPickOf`), which
 * reads a photograph's size, shape and place in its observation and nothing of what it shows: on the real corpus,
 * Kroenleinia grusonii's one wild photograph (iNaturalist 451271761) showed dry grass, and Sarracenia leucophylla's and
 * Agapanthus praecox's showed their ground more than the plant. Taken out until a hand list read by a person is made.
 *
 * 1. The tile rule is gone (`frontTileOf`): the front page's load gives the day's starters as the index made them
 *    (`startersOn`), each tile its species page's lead. Held here by the export's absence, not by reading the load's source
 *    (r85q: source-text tests of code only fall in number). No spec can tell the two apart on the fixture: its pages hold
 *    no photograph marked cultivated, so the index's photograph is the wild rule's own pick (r309c 5 holds the served tiles
 *    to the index's, and passed on round 320's tree as on this one).
 * 2. The pair's two photographs are pinned by hand, by the ids the wild rule gave them and the reviewer's screenshots of
 *    18 December showed to be the plant, beside Welwitschia mirabilis's; a pin the record holds is the one shown.
 *
 * On round 320's tree without this change (51b57166): 1 and 2 FAILED (`frontTileOf` exported; no `FRONT_PIN` exported).
 */
import { describe, it, expect } from 'vitest';
import * as lead from '$lib/ui/ref/lead-figure';
import * as pair from '$lib/ui/front-pair';

describe('r309f: the tiles are the index\'s; the front page\'s photographs are pinned by hand', () => {
  it('1. no tile rule', () => {
    expect('frontTileOf' in lead).toBe(false);
  });
  it('2. no photograph is chosen by a rule that cannot read what it shows, and none is pinned (round 360)', () => {
    // Round 360: the pair's photographs and the hero's are drawn no more, so the wild rule and the hand pins went with them;
    // today's plant shows its species page's lead (r271a 4).
    expect(['frontPhotoOf', 'frontPickOf'].filter((x) => x in lead)).toEqual([]);
    expect('FRONT_PIN' in pair).toBe(false);
    expect(pair.FRONT_PAIR).toEqual(['astrophytum-asterias', 'copiapoa-cinerea']);
  });
});
