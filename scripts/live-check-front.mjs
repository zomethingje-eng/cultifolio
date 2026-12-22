// Round 294 (17 December 2026): the two counts the live check reads on the front page, apart from the check itself so a
// test can hold them. Round 271 rewrote the front page, and the count is now said as "72,372 species, every figure with
// its source."; the live check still looked for round 263's sentence, found no count, and failed the deploy of 390b0262
// after the Worker was live (the page was right; the reading was not).

/** The species count the front page says, as its digits and commas ("72,372"), or null. The newest wording first; the
 *  older ones are read where an older page is still served (a held page, a deploy rolling out). */
export function frontCount(html) {
  // The card's alt in the head says the same words about its own, rounded count ("More than 69,000 species, every figure
  // with its source."), so round 271's wording is read in the body alone, and never after "More than".
  const at = html.search(/<body[\s>]/);
  const body = at < 0 ? html : html.slice(at);
  return (
    // Round 360: the proof numbers under the search, "54,677 habitat climates, of 73,372 species"
    /habitat climates, of (\d[\d,]*) species/.exec(body) ??
    // Round 271: the line under the headline, "72,372 species, every figure with its source."
    /(?<![\d,])(?<!More than )(\d[\d,]*) species, every figure with its source/.exec(body) ??
    // Round 263: "70,372 species, a habitat climate for 51,204 of them, and every figure names its source"
    /([\d,]+) species, a habitat climate for/.exec(html) ??
    // Round 194: "47,111 of 61,372 species, and every figure says where it came from": the reference's is the second
    /\bof ([\d,]+) species, and every figure/.exec(html) ??
    // Round 102: the H1, "48,375 species, and every figure…"
    /<h1[^>]*>([\d,]+) species, and every figure/.exec(html) ??
    // Before: the catalogue's facts line, "48,375 plant species"
    /([\d,]+) plant species/.exec(html)
  )?.[1] ?? null;
}

/** The count the link-preview card says, from its alt ("More than 69,000 species"), or null (round 110). */
export function cardCount(html) {
  return /<meta property="og:image:alt" content="[^"]*?More than ([\d,]+) species/.exec(html)?.[1] ?? null;
}
