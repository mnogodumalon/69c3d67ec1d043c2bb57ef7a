// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Kategorien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kategorie_beschreibung?: string;
    kategorie_name?: string;
  };
}

export interface Produkte {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    produkt_kategorie?: string; // applookup -> URL zu 'Kategorien' Record
    produkt_einheit?: LookupValue;
    produkt_mindestbestand?: number;
    produkt_notizen?: string;
    produkt_name?: string;
  };
}

export interface Einkaeufe {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    einkauf_geschaeft?: string;
    einkauf_produkt?: string; // applookup -> URL zu 'Produkte' Record
    einkauf_menge?: number;
    einkauf_preis_einheit?: number;
    einkauf_gesamtpreis?: number;
    einkauf_bezahlmethode?: LookupValue;
    einkauf_kassenbon?: string;
    einkauf_notizen?: string;
    einkauf_datum?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface Verbrauch {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    verbrauch_datum?: string; // Format: YYYY-MM-DD oder ISO String
    verbrauch_produkt?: string; // applookup -> URL zu 'Produkte' Record
    verbrauch_menge?: number;
    verbrauch_zweck?: LookupValue;
    verbrauch_notizen?: string;
  };
}

export interface Budget {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    budget_monat?: string; // Format: YYYY-MM-DD oder ISO String
    budget_kategorie?: string; // applookup -> URL zu 'Kategorien' Record
    budget_betrag?: number;
    budget_notizen?: string;
  };
}

export const APP_IDS = {
  KATEGORIEN: '69c3d6495af248c6c4629883',
  PRODUKTE: '69c3d650d3a8040a8604e89c',
  EINKAEUFE: '69c3d65103ab48bb4a2c9758',
  VERBRAUCH: '69c3d651fe3dc034ee0aeccc',
  BUDGET: '69c3d6524926e89ce6aec8ef',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  produkte: {
    produkt_einheit: [{ key: "stueck", label: "Stück" }, { key: "liter", label: "Liter" }, { key: "kilogramm", label: "Kilogramm" }, { key: "gramm", label: "Gramm" }, { key: "packung", label: "Packung" }, { key: "flasche", label: "Flasche" }, { key: "dose", label: "Dose" }, { key: "beutel", label: "Beutel" }, { key: "milliliter", label: "Milliliter" }],
  },
  einkaeufe: {
    einkauf_bezahlmethode: [{ key: "ec_karte", label: "EC-Karte" }, { key: "kreditkarte", label: "Kreditkarte" }, { key: "rechnung", label: "Rechnung" }, { key: "sonstige", label: "Sonstige" }, { key: "bar", label: "Bar" }],
  },
  verbrauch: {
    verbrauch_zweck: [{ key: "taeglicher_betrieb", label: "Täglicher Betrieb" }, { key: "meeting", label: "Meeting / Besprechung" }, { key: "veranstaltung", label: "Veranstaltung" }, { key: "reinigung", label: "Reinigung" }, { key: "sonstiges", label: "Sonstiges" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kategorien': {
    'kategorie_beschreibung': 'string/textarea',
    'kategorie_name': 'string/text',
  },
  'produkte': {
    'produkt_kategorie': 'applookup/select',
    'produkt_einheit': 'lookup/select',
    'produkt_mindestbestand': 'number',
    'produkt_notizen': 'string/textarea',
    'produkt_name': 'string/text',
  },
  'einkaeufe': {
    'einkauf_geschaeft': 'string/text',
    'einkauf_produkt': 'applookup/select',
    'einkauf_menge': 'number',
    'einkauf_preis_einheit': 'number',
    'einkauf_gesamtpreis': 'number',
    'einkauf_bezahlmethode': 'lookup/radio',
    'einkauf_kassenbon': 'file',
    'einkauf_notizen': 'string/textarea',
    'einkauf_datum': 'date/date',
  },
  'verbrauch': {
    'verbrauch_datum': 'date/date',
    'verbrauch_produkt': 'applookup/select',
    'verbrauch_menge': 'number',
    'verbrauch_zweck': 'lookup/select',
    'verbrauch_notizen': 'string/textarea',
  },
  'budget': {
    'budget_monat': 'date/date',
    'budget_kategorie': 'applookup/select',
    'budget_betrag': 'number',
    'budget_notizen': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKategorien = StripLookup<Kategorien['fields']>;
export type CreateProdukte = StripLookup<Produkte['fields']>;
export type CreateEinkaeufe = StripLookup<Einkaeufe['fields']>;
export type CreateVerbrauch = StripLookup<Verbrauch['fields']>;
export type CreateBudget = StripLookup<Budget['fields']>;