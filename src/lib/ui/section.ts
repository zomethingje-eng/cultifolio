/**
 * Which part of the site a page is in (round 198; the review hand-off's 72.22): Reference, My plants, Growers or About.
 * A page's kicker says it, never "Cultifolio" (`PageHead` reads it from the address unless a page names its own). Today,
 * Settings, Backup and Sync are the grower's own, so My plants, as Backup and Sync already said.
 */
export type Section = 'Reference' | 'My plants' | 'Growers' | 'About';

export function sectionOf(path: string): Section {
  if (/^\/(plants|places|propagation|labels|today|frost|settings|backup|sync)(\/|$)/.test(path)) return 'My plants';
  if (/^\/(growers|guides|desk)(\/|$)/.test(path)) return 'Growers';
  if (/^\/(about|changes|glossary|privacy)(\/|$)/.test(path)) return 'About';
  return 'Reference';
}
