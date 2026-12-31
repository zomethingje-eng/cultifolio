# Round 458

**One thing, a guide.** The owner, 31 December 2026: a grower's report and a guide become one thing, a guide: one grower's experience of growing one species, signed and dated, with their tips. Built on round 456's code (02f96684), on Design's reply 41 and the reviewer's reply 153. A plant's own dated lines are its log.

**What changed.**
1. The section, the lists and the menu say "Growers' guides". "Report" keeps its word only for a report of a problem, of a post that breaks the terms, and of a crash. Past rounds' entries in Changes are left as written.
2. Addresses: /guides is the one list, the longer guides the editor adds with the ones growers post; /guides/<id> is one guide; /guides/write is the way in from memory. The three old addresses under /growers lead there for good (301), their query kept. A plant's and a batch's own form keep their private addresses.
3. The form, in one order: where it grows; how long it has stood there and how many plants; how they are now (alive, died, "I no longer have it"); the hemisphere; how it has gone; light, water and winter as one block; mix and pot (closed); what went wrong; tips; a photograph; more (closed); how many others of the genus are grown the same way.
4. From a plant with a log nothing goes in by itself. Each question the log can answer says what it holds, with "Use this". On a computer the grower's notes and the guide so far stand beside the form.
5. The card: the plant and where, how it has gone, then a row each for light, water, winter, mix and pot, feeding, flowering, what went wrong and tips. An empty row is left out, and what came of the log says so.
6. A plant that died: the heading says it first, a list says how many of its guides are of one, and the last box asks "What would you do differently?"
7. The genus: a number, shown on the genus's page as written about its own species, and on no other species' page. No figure counts it.
8. Dry months set in the app are said as planned: "Planned dry December to February; watered once in December."

**Four faults, found while reading the old form, mended.**
- A plant put in another setting by hand kept the first space's light, cold and dry months.
- "First flowered at" was counted from the day a plant was got, as if that were its sowing.
- A plant given away was posted as alive, or as lost. It is neither now, in the card and in every count.
- What stopped a Preview was said at the foot of the form, away from the box.
A plant with no photograph of its own can be given one from the device too, and the winter and the tips are read for an address or a number as every other box is.

**Kept as they were.** The names in the code, the addresses of the server's own answers and what is stored. A guide is format 6; formats 1 to 5 still read and draw.

**The old tests changed, and why.** For the word or the address alone: r139a, r140b, r141b, r143b, r161a, r162a, r163a, r191b, r193b, r198a, r206b, r271a, r273a, r273b, r318a, r318c, r331b, r358b, r365b, r379b, r396c, r422b, r424a, r424b, r436b, r442c, r84a's page. For the new order or because nothing goes in from the log unasked: r141a, r142b, r161b, r172a, r173a, r173b, r187a, r187b, r189a, r189b, r256b, r260b, r406a, r406b, r411a, r411b, r417a, r425a, r431a, r431b, r431c, r432a, r432c. Four say another thing on purpose:
- r406b 1 held the form to two screens with its rows closed; it asks more now and is held to three.
- r431c 3 let the years in one setting stand for a guide; a few words in any box are asked for now.
- r411b 3 held the sentence that asked for what the habitat would not suggest; the form no longer asks it.
- r260b read a picker of dry months; the winter is asked in words.

**Tests.** r458a, unit, nine: the first eight FAILED on 8e20cde1's code, run against it; the ninth reads a function it does not have. r458b, browser, eight: its head says what failed before.

Checked so far, 31 December 2026: each changed unit file run alone passes; the build passes with every page under its ceiling (made before the last wording changes). Not run yet, the PC being held for round 457: svelte-check, the whole unit suite on the final code, any browser test, the pictures, the empty form's measured height.

**Draft of the entry for Changes** (put in src/lib/changes/rounds.ts when the round boards):

```ts
  {
    n: 458,
    date: '2027-01-01',
    reader: 'Growers\' reports and guides are one thing now: a guide, one grower\'s experience of growing a plant, with their tips.',
    lines: [
      'A guide says how it has gone, its light, water and winter, what went wrong, and tips. Any one of these is enough to post.',
      'Written from a plant in your collection, nothing goes in from its log until you press "Use this".',
      'A guide to a plant that died says so in its heading, and says what its grower would do differently.',
      'All guides are at /guides. Links to the old addresses still work.'
    ],
    figures: 'No figure changed.'
  },
```
