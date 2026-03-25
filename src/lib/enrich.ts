import type { EnrichedBudget, EnrichedEinkaeufe, EnrichedProdukte, EnrichedVerbrauch } from '@/types/enriched';
import type { Budget, Einkaeufe, Kategorien, Produkte, Verbrauch } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface ProdukteMaps {
  kategorienMap: Map<string, Kategorien>;
}

export function enrichProdukte(
  produkte: Produkte[],
  maps: ProdukteMaps
): EnrichedProdukte[] {
  return produkte.map(r => ({
    ...r,
    produkt_kategorieName: resolveDisplay(r.fields.produkt_kategorie, maps.kategorienMap, 'kategorie_name'),
  }));
}

interface EinkaeufeMaps {
  produkteMap: Map<string, Produkte>;
}

export function enrichEinkaeufe(
  einkaeufe: Einkaeufe[],
  maps: EinkaeufeMaps
): EnrichedEinkaeufe[] {
  return einkaeufe.map(r => ({
    ...r,
    einkauf_produktName: resolveDisplay(r.fields.einkauf_produkt, maps.produkteMap, 'produkt_name'),
  }));
}

interface VerbrauchMaps {
  produkteMap: Map<string, Produkte>;
}

export function enrichVerbrauch(
  verbrauch: Verbrauch[],
  maps: VerbrauchMaps
): EnrichedVerbrauch[] {
  return verbrauch.map(r => ({
    ...r,
    verbrauch_produktName: resolveDisplay(r.fields.verbrauch_produkt, maps.produkteMap, 'produkt_name'),
  }));
}

interface BudgetMaps {
  kategorienMap: Map<string, Kategorien>;
}

export function enrichBudget(
  budget: Budget[],
  maps: BudgetMaps
): EnrichedBudget[] {
  return budget.map(r => ({
    ...r,
    budget_kategorieName: resolveDisplay(r.fields.budget_kategorie, maps.kategorienMap, 'kategorie_name'),
  }));
}
