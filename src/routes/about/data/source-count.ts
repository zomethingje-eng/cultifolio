/**
 * Round 333: how many sources /about/data's table of licences names, as the footer says it ("Sources: n"): its rows, one
 * for each source (licences.ts), less a row marked unused (a source no served page shows), and a row for each list card the site shows and draws by (shown, with no fault), whose
 * row is drawn from the card's own file whether or not its read is served yet (`listTableCards`, the rule /about/data's
 * table lists by), less a card whose source is a written row's own (`cards` on that row: round 346, GRIN's uses beside its
 * names, one source drawn in two rows). The footer reads the number from
 * src/lib/ui/source-count.json, written by `npx tsx scripts/source-count.ts`, so no page's code carries these rows;
 * r333a holds the file equal to this count.
 */
import { LICENCE_ROWS } from './licences';
import { LIST_CARDS } from '$dossier/list-cards';
import { listTableCards } from '$dossier/lists';

export const sourceCount = (): number => {
  const rows = LICENCE_ROWS.filter((r) => !r.unused);
  const counted = new Set(rows.flatMap((r) => r.cards ?? []));
  // Round 418: two cards of one source (the e-Flora's habitat texts and its flowering times) are one source, by the credit.
  return rows.length + new Set(listTableCards(LIST_CARDS).filter((c) => !counted.has(c.id)).map((c) => c.credit)).size;
};
