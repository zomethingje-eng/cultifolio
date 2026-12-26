/**
 * Round 418: the areas the works behind the e-Flora of South Africa cover, each with the words a row's head says. The
 * reader (scripts/lists/eflora.ts) files a text under one, and the card draws a row for each, so the two read this one table.
 */
export const EFLORA_AREAS = [
  { id: 'southern', grows: 'In southern Africa', flowers: 'Flowering time in southern Africa' },
  { id: 'south-africa', grows: 'In South Africa', flowers: 'Flowering time in South Africa' },
  { id: 'cape', grows: 'In the Greater Cape', flowers: 'Flowering time in the Greater Cape' },
  { id: 'eastern-cape', grows: 'In the Eastern Cape', flowers: 'Flowering time in the Eastern Cape' },
  { id: 'free-state', grows: 'In the Free State', flowers: 'Flowering time in the Free State' },
  { id: 'north', grows: 'In South Africa’s northern provinces', flowers: 'Flowering time in South Africa’s northern provinces' },
  { id: 'unsaid', grows: 'By the e-Flora of South Africa', flowers: 'Flowering time by the e-Flora of South Africa' }
] as const;
/** A habitat text over this many characters shows its first whole sentences up to it, and opens the rest. */
export const EFLORA_HABITAT_FOLD = 300;
