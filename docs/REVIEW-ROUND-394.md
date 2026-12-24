# Round 394: the growers' own pages

From the three outside reviews of 24 December 2026. Built on af98cffc (round 392), beside rounds 393, 395 and 396.

## What changed and why

**Nothing a grower wrote is lost without a word.**

- **Set… (My plants, Select several).** An empty box and Set wrote nothing into the source of every ticked plant. Set now writes nothing without a value and says what to do. Clear… is its own button, counts the plants that hold something, asks, and has its Undo. The same holds for the provenance, which opened on "not stated" and set that, and for the grower's own fields, which Set… did not offer.
- **A Repotted or a Died line removed.** The line went alone: the new mix and pot stayed, and a plant recorded dead by mistake stayed dead. The line now keeps the plant's earlier values (below), and they go back in the same commit, only while the plant still holds what the line set. A later repot made from the removed one's medium is handed the one before it. Undo puts the line and what it set back together. A line written before this round has nothing to put back, and the toast says that the mix stays, or that the plant is still marked dead.
- **The pot.** "Medium and pot" read the plant's own Pot alone, so a repot at a new size left the old one there. It shows the newest of what the Repotted lines and the plant's own Pot say, with its day, and the one before beside it. Neither is written over. A repot's own pot box opens empty; left so, the plant's words are kept.
- **The coldest it gets, on a plant just added.** 5 °C typed for a heated greenhouse was filed as an unheated one's coldest night. The box asks "Heated to this" or "Falls to this" and stores what the space's own form stores. Spaces already set are not touched.

**Said plainer.**

- **Whose months.** A plant's page says "December for you · June at the habitat" where the year is moved, the species page's own words. The small chart beside a space was drawn in the habitat's months under "January to December"; it is drawn in the reader's and says so. A label marks moved months "(your months)".
- **No plants match.** It says where it looked, what matches elsewhere (other spaces, archived, no longer held), each one press away, and offers a search of the reference for the same words.
- **The labels' line** is "Habitat line", off until ticked; a choice kept on the device stands. The record low is gone from it, and with it the notice about labels printing no night, and NASA POWER from its source line. The page says the code opens the record on a device that holds the collection. The first label is drawn once more, enlarged, above the sheets.
- **70% of the year's rain** was the rule's threshold printed on every plant. The months' real share is given.
- **The cold-night bar** shown only because plants have no space says so. For one plant it leads to that plant with its Move box open. Today lists the plants to place. The watch leads with a night still to come; a night just past leads only when no cold night is ahead.
- **No longer held…** opens on "Choose…", not on Died, and Record has a line that leads there.
- **Botanical names first**, a switch in Settings, off. The everyday name leads as before.

**Small ones.** Select several stands beside the filters as well as at the foot, a mark on a phone and in words on a wide screen. The rows are put in order once more when the everyday names arrive, not at the first press. The Add form says what erases a browser's plants, with Backup beside it, and holds the grower's own fields. "Add space" is brought clear of the pinned Add bar. "Delete: added by mistake" is "Remove", the word everywhere else. The step "Placed" reads "Give it a space" until it is done.

## What is stored

One new field on a log line, `was`: an object, the plant's values before the line of exactly the fields the line's own write set on the plant, null where one was unset. On a repot that set the medium: `medStep`, `medPct`, `medParts`, `medOther`, `medWhy`, and `medPot` only where the line gave a pot. On a death: `status`, `deacc`, `deaccOn`, and `deaccNote` where the form wrote one. It is a field of the change log like any other: it syncs, is in a backup and folds last writer wins. An earlier build keeps it without reading it. `/about/formats` describes it.

`src/lib/core/log.ts` gained the field's type, so the fold rules' hash moves (57aa195396054c8dedb8f95de77d1f40). Nothing folds differently: the type is checked on entry and no fold rule reads the field. FOLD_RULES stays 8; the hash is left for the coordinator to record.

`putWith` can bring a removed log line back in the same commit as the plant's fields.

## Left, and why

- Restore's and the backup's own items are round 393's; the menu's download words were not this round's.
- "70% of the rain takes N months", where no short season is read, is the rule itself and stays.
- The plants sheet and a grower's report still read the plant's own Pot, not the newest size.
- A pot put back by a removed line is dated the day it was put back, since a field's day is its last change. A repot by size alone between the two is then read as the older statement.
- The species page's windowsill box (GrowingPanels) has the same single "coldest" question and is not this round's.

## Checked

svelte-check: no errors. The new unit tests pass (r394a 7, r394b 5, r394c 6). The browser specs that open these pages ran once in Chromium at both sizes: 545 passed and 8 failed, five tests. Three were the phone's one row of controls, which "Select several" had wrapped; it stands in the search row now. Two were faults of this round: the focus did not reach the "No longer held" box from Record, nor the Move box from the cold-night bar. After the mend those five passed with the specs beside them. The new specs passed in Chromium, WebKit and Firefox. `fold-rules` fails on its recorded hash, as said above.

## For /changes

- Removing a Repotted or a Died line puts the plant back as it was before the line. Lines written before today have nothing to put back, and the page says what stays.
- "Medium and pot" shows the newest pot recorded, with its day, whether from a repot or the plant's own page.
- Set… on several plants writes nothing while its box is empty. Clear is its own button, asks first, and can be undone.
- "No longer held…" asks why before it records anything, and Record has a line that leads to it.
- A list with no match says where it looked and what is elsewhere, and offers a search of the reference.
- Labels: the habitat line is off until you tick it, no longer prints a record low, and one label is shown enlarged.
- A plant's page says whose months it gives, and the months' real share of the year's rain.
- The cold-night bar says when a plant with no space is why it shows. Settings has a switch for botanical names first.
