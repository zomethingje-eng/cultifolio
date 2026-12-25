# Round 400: what round 399's own page refresh showed (25 December 2026)

Round 399 read 311 quotations and 2,317 genera again. Every changed page was compared with its backup and every new quotation read before the upload. Three things came of it.

- **A paragraph that lacks its full stop was run into the next.** The reader joins a line broken inside a sentence, and 45 of the 60 lines it joined were whole paragraphs whose article leaves the stop out ("... at elevations of 1100-2700 m Allium hymenorhizum has bulbs"). Those 45 pages were put back as they were before the upload, so none was shown. The reader now goes on only where the line has not reached its end: a line with no verb, one that ends on "and", "of" or a comma, or a next line that begins no sentence.
- **A note on another use of the name stood before the article.** Stewartia's opens "Stewartia as described by Philibert Commercon is a synonym of Dombeya", and seven more do the like (Aurinia, Decaisnea, Encyclia, Gonocarpus, Idesia, Koenigia). It is passed over for the paragraph after it, and those genera are asked once more.
- **Four genera of one species lost a sound quotation** to round 399's rule (Anemopsis, Cryptocarpus, Favratia, Sclerolepis). One of the genus's own species named in the first sentence is proof enough; further on it is none, for the soft drink's article names Cola acuminata.

Also: the IUCN Red List is on /about's list of sources and in the table on /about/how. It has been on the species pages since 14 December and in the footer's count of 31, and the two lists had left it out.

## Tests

`tests/unit/r399e-quote-about.test.ts`, with the three rules' cases added. Checked over all 6,058 genus quotations stored before and all 8,118 after: only the genera named here change their answer.
