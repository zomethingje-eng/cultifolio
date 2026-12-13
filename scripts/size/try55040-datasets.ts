/**
 * TRY request 55040's datasets of class A (SIZE-3, round 107; repo round 262): each dataset that states a maximum height,
 * classed from its `Reference` and its rows, 12 December 2026. Used: a dataset that describes species, a flora, a handbook
 * or a database compiled from them; a regional one is kept to species Kew gives as native to its region (Kew's level-3
 * areas or level-2 regions). Not used: a dataset of plants measured at its own sites (its maximum is of the plants it
 * met), a common-garden experiment, and one whose basis its reference does not say ("unpub."). A dataset not in this
 * table is not used, and the trial lists it (a-datasets.tsv).
 */
import type { DatasetClass } from './try55040-lib';

const set = (...x: string[]) => new Set(x);
const AFRICA = set('22', '23', '24', '25', '26', '27'); // tropical and southern Africa, the floras Kirkup et al. digitised
const field = (why = 'plants measured at its own sites: its maximum is of the plants it met, not a statement of the species'): DatasetClass => ({ kind: 'not used', of: '', why });
const unpub = (): DatasetClass => ({ kind: 'not used', of: '', why: 'its reference is "unpub.": where its maxima come from is not said' });

export const DATASET_CLASS: ReadonlyMap<string, DatasetClass> = new Map<string, DatasetClass>([
  // Floras and handbooks of a region.
  ['214', { kind: 'flora', of: 'China', regions: set('36'), why: 'Silva Sinica (Zheng 1983), the trees of China' }],
  ['500', { kind: 'flora', of: 'the Czech Republic (Kew\'s area: Czechia-Slovakia)', areas: set('CZE'), why: 'Pladias, the Key to the flora of the Czech Republic (Kaplan et al. 2019); aliens included, so kept to natives' }],
  ['178', { kind: 'flora', of: 'Britain and Ireland', areas: set('GRB', 'IRE'), why: 'PLANTATT, attributes of British and Irish plants (Hill et al. 2004)' }],
  ['25', { kind: 'compiled', of: 'north-west Europe', regions: set('10', '11'), why: 'the LEDA Traitbase of the north-west European flora (Kleyer et al. 2008)' }],
  ['71', { kind: 'compiled', of: 'Germany', areas: set('GER'), why: 'BIOPOP, traits of the German flora for nature conservation (Poschlod et al. 2003)' }],
  ['164', { kind: 'flora', of: 'Italy', areas: set('ITA'), why: 'Italian alpine flora, its heights from the flora (Bragazza 2009)' }],
  ['175', { kind: 'flora', of: 'Mediterranean France', areas: set('FRA'), why: 'BASECO, a floristic database of Mediterranean French flora (Gachet et al. 2005)' }],
  ['203', { kind: 'flora', of: 'Romania', areas: set('ROM'), why: 'The illustrated Flora of Romania (Ciocârlan 2009)' }],
  ['60', { kind: 'flora', of: 'Africa', regions: AFRICA, why: 'Kew\'s African plant traits, from the digital African flora (Kirkup et al. 2005)' }],
  ['881', { kind: 'compiled', of: 'the Canary Islands', areas: set('CNY'), why: 'the Canary Islands flora compiled (Barajas Barbosa et al. 2023)' }],
  ['319', { kind: 'compiled', of: 'the Cape', areas: set('CPP'), why: 'Cape flora traits compiled from its floras (Onstein et al. 2014)' }],
  // Compiled from floras and literature, worldwide.
  ['68', { kind: 'compiled', of: 'the world', why: 'the Functional Ecology of Trees database, compiled from the literature (Wirth and Lichstein 2009)' }],
  ['28', { kind: 'compiled', of: 'the world', why: 'the global seed mass and plant height database, compiled from floras (Moles et al. 2004)' }],
  ['909', { kind: 'compiled', of: 'the world', why: 'maximum plant height compiled at the global scale (Liu et al. 2019)' }],
  ['673', { kind: 'handbook', of: 'the world', why: 'Wagenführ\'s Holzatlas, a handbook of timbers (2007)' }],
  ['732', { kind: 'compiled', of: 'the world', why: 'Annonaceae traits compiled from monographs and floras (Onstein et al. 2019)' }],
  // Not used.
  ['64', field('a site-specific mean of the tallest plants (Wright et al. 2007)')],
  ['236', field('Chinese field sites (Prentice et al. 2011); where its maxima come from is not said')],
  ['221', field()], ['170', field()], ['544', field()], ['115', field('a thesis\'s site means (Hickler 1999)')], ['608', field()], ['123', field()],
  ['369', field('an upper percentile of plants measured (Forgiarini et al. 2015)')], ['587', field()], ['37', field()], ['641', field()], ['193', field()],
  ['910', field()], ['91', field()], ['777', field()], ['485', field()], ['668', field('urban trees (Núñez-Florez et al. 2019)')], ['299', field('riparian plots (Catford et al. 2014)')],
  ['320', field('a thesis of grassland sites (Takkis 2014); where its range comes from is not said')],
  ['273', field('climax forest plots (Koike 2001); where its maxima come from is not said')],
  ['241', field('a hydraulics database (Choat et al. 2012); where its heights come from is not said')],
  ['574', { kind: 'not used', of: '', why: 'a common-garden experiment (Brendel et al. 2021)' }],
  ['598', unpub()], ['735', unpub()], ['184', unpub()], ['655', unpub()], ['514', unpub()], ['631', unpub()], ['662', unpub()], ['191', unpub()]
]);
