import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Brennereien {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    name?: string;
    land?: string;
    region?: string;
    gruendungsjahr?: number;
    website?: string;
    beschreibung?: string;
  };
}

export interface Flaschen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    bezeichnung?: string;
    brennerei?: RecordUrl; // applookup -> URL zu 'Brennereien' Record
    whisky_typ?: LookupValue;
    alter_jahre?: number;
    jahrgang?: number;
    alkoholgehalt?: number;
    flaschengroesse?: number;
    fassart?: string;
    abfueller?: string;
    kaufdatum?: string; // Format: YYYY-MM-DD oder ISO String
    kaufpreis?: number;
    kaufort?: string;
    fuellstand?: LookupValue;
    lagerort?: string;
    anzahl?: number;
    bemerkungen?: string;
  };
}

export interface Verkostungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    flasche?: RecordUrl; // applookup -> URL zu 'Flaschen' Record
    verkostungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    farbe?: string;
    nase?: string;
    gaumen?: string;
    abgang?: string;
    bewertung?: number;
    notizen?: string;
  };
}

export const APP_IDS = {
  BRENNEREIEN: '6b1ab5061b13bbe1485138a2',
  FLASCHEN: '6b1ab50ab3b6dac4b48db5d2',
  VERKOSTUNGEN: '6b1ab50b85175533627b2843',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'flaschen': {
    whisky_typ: [{ key: "single_malt", get label() { return lookupLabel('flaschen', 'whisky_typ', "single_malt") ?? "Single Malt"; } }, { key: "blended_malt", get label() { return lookupLabel('flaschen', 'whisky_typ', "blended_malt") ?? "Blended Malt"; } }, { key: "blended_scotch", get label() { return lookupLabel('flaschen', 'whisky_typ', "blended_scotch") ?? "Blended Scotch"; } }, { key: "single_grain", get label() { return lookupLabel('flaschen', 'whisky_typ', "single_grain") ?? "Single Grain"; } }, { key: "bourbon", get label() { return lookupLabel('flaschen', 'whisky_typ', "bourbon") ?? "Bourbon"; } }, { key: "rye", get label() { return lookupLabel('flaschen', 'whisky_typ', "rye") ?? "Rye"; } }, { key: "irish_whiskey", get label() { return lookupLabel('flaschen', 'whisky_typ', "irish_whiskey") ?? "Irish Whiskey"; } }, { key: "japanischer_whisky", get label() { return lookupLabel('flaschen', 'whisky_typ', "japanischer_whisky") ?? "Japanischer Whisky"; } }, { key: "sonstiger", get label() { return lookupLabel('flaschen', 'whisky_typ', "sonstiger") ?? "Sonstiger"; } }],
    fuellstand: [{ key: "ungeoeffnet", get label() { return lookupLabel('flaschen', 'fuellstand', "ungeoeffnet") ?? "Ungeöffnet"; } }, { key: "angebrochen", get label() { return lookupLabel('flaschen', 'fuellstand', "angebrochen") ?? "Angebrochen"; } }, { key: "leer", get label() { return lookupLabel('flaschen', 'fuellstand', "leer") ?? "Leer"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'brennereien': {
    'name': 'string/text',
    'land': 'string/text',
    'region': 'string/text',
    'gruendungsjahr': 'number',
    'website': 'string/url',
    'beschreibung': 'string/textarea',
  },
  'flaschen': {
    'bezeichnung': 'string/text',
    'brennerei': 'applookup/select',
    'whisky_typ': 'lookup/select',
    'alter_jahre': 'number',
    'jahrgang': 'number',
    'alkoholgehalt': 'number',
    'flaschengroesse': 'number',
    'fassart': 'string/text',
    'abfueller': 'string/text',
    'kaufdatum': 'date/date',
    'kaufpreis': 'number',
    'kaufort': 'string/text',
    'fuellstand': 'lookup/radio',
    'lagerort': 'string/text',
    'anzahl': 'number',
    'bemerkungen': 'string/textarea',
  },
  'verkostungen': {
    'flasche': 'applookup/select',
    'verkostungsdatum': 'date/date',
    'farbe': 'string/text',
    'nase': 'string/textarea',
    'gaumen': 'string/textarea',
    'abgang': 'string/textarea',
    'bewertung': 'number',
    'notizen': 'string/textarea',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateBrennereien = StripLookup<Brennereien['fields']>;
export type CreateFlaschen = StripLookup<Flaschen['fields']>;
export type CreateVerkostungen = StripLookup<Verkostungen['fields']>;