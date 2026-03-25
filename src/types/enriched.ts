import type { Budget, Einkaeufe, Produkte, Verbrauch } from './app';

export type EnrichedProdukte = Produkte & {
  produkt_kategorieName: string;
};

export type EnrichedEinkaeufe = Einkaeufe & {
  einkauf_produktName: string;
};

export type EnrichedVerbrauch = Verbrauch & {
  verbrauch_produktName: string;
};

export type EnrichedBudget = Budget & {
  budget_kategorieName: string;
};
