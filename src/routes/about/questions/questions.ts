/**
 * The Questions page's questions (round 196; the review hand-off's 72): each answer is two or three sentences said on the page it
 * links, word for word (rule 5), so the page says nothing the about pages do not. `at` names the file the sentences are
 * read from; tests/e2e/r196b-about.spec.ts reads each sentence in that page's text.
 */
export interface Question { id: string; q: string; a: string[]; href: string; more: string; at: string }

export const QUESTIONS: Question[] = [
  {
    id: 'private', q: 'Is my data private?',
    a: ['Your plants stay on your device unless you turn on sync, which encrypts them on the device with a key only you hold, or download a backup.', 'There is no account, no tracking, no analytics and no advertising.'],
    href: '/about/privacy', more: 'What the site knows about you', at: 'src/routes/about/+page.svelte'
  },
  {
    id: 'sources', q: 'Where do the figures come from?',
    a: ['Every figure comes from a named source, and the day it was read.', 'A figure that could not be worked out is said to be missing, never filled in.'],
    href: '/about/how#sources', more: 'What comes from where', at: 'src/routes/about/+page.svelte'
  },
  {
    id: 'zone', q: 'Can I trust the zone?',
    a: ['The zone is the habitat\'s, read from where the plant grows wild, not a tested hardiness of the plant.', 'At ten mountain stations from 2,500\u00a0m up, the cold floor worked out this way was 4.5\u00a0°C (8.1\u00a0°F) off on average, and the USDA zone 1.7 half zones.', 'At 18 coastal stations, a cell of 80% land missed the average coldest night by 1.8\u00a0°C (3.2\u00a0°F) at the median, and it usually read too warm, by 1.6\u00a0°C (2.9\u00a0°F) at the median.', 'A habitat read from fewer than 12 wild spots, or in a weather cell under 80% land, is given no zone and no RHS band.'],
    href: '/about/how#hardiness', more: 'How cold it gets', at: 'src/routes/about/how/+page.svelte'
  },
  {
    id: 'no-climate', q: 'Why has my plant no habitat climate?',
    a: ['Three land cells holding in-range records placed to within 10\u00a0km are the minimum; with fewer, the page says so and derives nothing, but where records placed to within 30\u00a0km serve instead, which the page says too.', 'A page with no GBIF key has its records not asked, and a page whose range Kew does not state as native cannot tell wild records from cultivated ones; each says so.'],
    href: '/about/how#coverage', more: 'Coverage by family', at: 'src/routes/about/how/+page.svelte'
  },
  {
    id: 'care', q: 'Is this care advice?',
    a: ['The habitat figures are not care advice.', 'They describe where a species is recorded growing wild, month by month; how a plant is kept at home is the grower\'s judgment, and each guide is one grower\'s experience.', 'Published guides are short facts from gardens, societies and growers, each named and linked.'],
    href: '/about#not', more: 'What this is not', at: 'src/routes/about/+page.svelte'
  },
  {
    id: 'floor', q: 'What is the cold floor?',
    a: ['The cold floor is the night only one in a hundred is colder than, at a typical spot in the range.', 'It is a fact about a place, not a tested limit for a plant in a pot.'],
    href: '/about/how#floor', more: 'The cold floor', at: 'src/routes/about/how/+page.svelte'
  },
  {
    id: 'written', q: 'Who writes the words on a species page?',
    a: ['No text about a species is generated.', 'Every sentence on a species page is a quotation, a figure with its source, or a template filled in by a fixed rule; the templates were written once, the same for every species.'],
    href: '/about/how#written', more: 'Who writes the words', at: 'src/routes/about/+page.svelte'
  },
  {
    id: 'list', q: 'Why is my species not here?',
    a: ['The list of species was derived by rule, not by hand.', 'A species not here says nothing about the plant, only the list.'],
    href: '/about/how#list', more: 'Which species are here', at: 'src/routes/about/how/+page.svelte'
  },
  {
    id: 'reports', q: 'Can I reuse a grower\'s guide?',
    a: ['What you post, your words and your photograph, is licensed CC BY 4.0: anyone may reuse it, crediting you as "© your name, CC BY 4.0".', 'Withdrawing takes it off this site; copies others made under the licence keep it.'],
    href: '/about/posting', more: 'Posting terms', at: 'src/routes/about/posting/+page.svelte'
  },
  {
    id: 'error', q: 'I found an error. Where do I say so?',
    a: ['To report an error, use "Report a problem with this page" on the species page, beside "Cite this page", or mail hello@cultifolio.com.', 'What was wrong, and whose error it was, is listed on Corrections.'],
    href: '/about/corrections', more: 'Corrections', at: 'src/routes/about/+page.svelte'
  }
];
