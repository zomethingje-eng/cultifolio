# Guides

A guide is a folder here, `guides/<name>/`, holding `guide.md` and its pictures (JPEG, PNG or WebP). The editor adds one
as a commit, through the usual gate. Guides growers post on the site stand in the same list at /guides, by an id (`r` and
twelve letters or digits), so no folder may have a name of that shape, nor `write`; `npx tsx scripts/check-guides.ts` reads every guide and says what it read.

`guide.md` opens with a head between two `---` lines: `title`, `grower` (optional), `by`, `written`, `updated`
(optional), `covers` ("species <name>", "genus <name>" or "family <name>", separated by ";"), `setting`, `hemisphere`,
`climate` (optional), `years`, `licence` (CC-BY-4.0) and `source` (optional: where a text republished here first
appeared, as "first published in <where>, <year>"; only with the rights holder's written leave, recorded in the commit).
The body is plain Markdown: headings, paragraphs, lists,
emphasis, links and pictures from its own folder. No HTML: a tag is shown as text.

Suggested headings, none required: What I grow, and where · Medium and pot · Water · Light and warmth · Rest · Raising
it · What goes wrong · Where I depart from the habitat, and why. The last is the point of a guide.
