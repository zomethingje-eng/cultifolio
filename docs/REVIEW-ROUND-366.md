# Round 366: a search that names a place, and one nothing matches

22 December 2026. Stage 6 of Design's hand-off of 22 December, without the town row (group C).

1. **"plants native to mexico" answered Neptunia gracilis:** the retry on a query's first two words read "plants native". A
   sentence that names a place is read by rule (`placeSentence`): "native to", "endemic to", "grows in" and their like with
   anything before them; "from", "in" and "of" only after words for plants, and only before a place spelt as the reference spells
   it ("bird of paradise" is a name). The search route answers no species for one. The rows are the country, then each of its
   regions with its count; both places where a country and a state share a name; the region that takes in a country Kew's regions
   do not draw. A genus or a family in the sentence comes first ("hoodia native to namibia"). "Trees" is said as not read.
2. **"The nearest name"** heads a genus found by the search's own rule (`nearestGenus`). Where nothing matches, the box and the
   results page say that nothing is close in spelling, and offer to add the name to the reader's plants or to browse by place.

Tests: r366a; r365b.
