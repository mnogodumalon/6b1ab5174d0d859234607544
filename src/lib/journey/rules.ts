/**
 * Field rules — GENERATED from the app metadata. Do not edit.
 *
 * The mechanical truth about every field: what kind it is, whether the
 * platform's base view marks it required, which lookup keys exist, where an
 * applookup points, what the label is. `useStepForm` validates against these
 * rules and phrases its messages with the real labels; `toWirePayload` uses
 * them to shape the create payload; `SHAPES` tells a page which input FORM
 * fits the data (a date pair wants a calendar, not two fields) — it is a
 * signal, not a gate.
 */
import { appLabel, fieldLabel, lookupLabel } from '@/i18n';
import { formatDate, formatDateTime } from '@/lib/formatters';
import { policyLabel } from './policy';
import { LOOKUP_OPTIONS } from '@/types/app';

export type EntityKey = 'brennereien' | 'flaschen' | 'verkostungen';

/** The text fields of each entity — what a search may run over (generated;
 *  `never` for an entity without text of its own, e.g. a link table). */
export interface StringFields {
  "brennereien": "name" | "land" | "region" | "website" | "beschreibung";
  "flaschen": "bezeichnung" | "fassart" | "abfueller" | "kaufort" | "lagerort" | "bemerkungen";
  "verkostungen": "farbe" | "nase" | "gaumen" | "abgang" | "notizen";
}
export type StringFieldKey<E extends EntityKey> = E extends keyof StringFields ? StringFields[E] : never;

/** The applookup fields of each entity (generated). A pick stored through
 *  `form.set` on one of these must carry its display name — at compile time
 *  (`StepForm.set`), because the review would otherwise show the id. */
export interface RecordFields {
  "brennereien": never;
  "flaschen": "brennerei";
  "verkostungen": "flasche";
}
export type RecordFieldKey<E extends EntityKey> = E extends keyof RecordFields ? RecordFields[E] : never;

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'tel'
  | 'url'
  | 'number'
  | 'bool'
  | 'date'
  | 'datetime'
  | 'lookup'
  | 'multilookup'
  | 'record'
  | 'multirecord'
  | 'file'
  | 'geo';

export interface FieldRule {
  key: string;
  fulltype: string;
  kind: FieldKind;
  /** From the app's base view. A public page may override this per field. */
  required: boolean;
  /** Build-time label — `labelOf()` prefers the runtime i18n bundle. */
  label: string;
  /** Whether a journey may write it as a value. `file` is false: a file is UPLOADED
   *  (`form.file(key)` → FileField; the chosen file travels in the create as a data URL). */
  writable: boolean;
  maxLength?: number;
  /** lookup / multilookup: the ONLY valid write values. */
  options?: string[];
  /** record / multirecord: the target app (always) and its entity key (when inside this appgroup). */
  targetAppId?: string;
  targetEntity?: EntityKey;
  format?: 'currency';
  /** HTML autocomplete token derived from the field name (given-name, email, tel, …). */
  autoComplete?: string;
}

export interface EntityInfo {
  key: EntityKey;
  appId: string;
  label: string;
  /** PascalCase plural — `get<pascal>()` on the service. */
  pascal: string;
  /** The single-record suffix — `create<single>()` on the service. */
  single: string;
}

/** Input-form signals per entity: which data shape each field (pair) has.
 *  `range`  — two date fields that form a stay/period → AvailabilityRangePicker
 *  `choice` — a lookup with few options → ChoiceGroup pills instead of a select
 *  `record` — an applookup → EntitySelectStep with search, never a raw id field
 *  `stock`  — a quantity that has a stock/capacity counterpart → show it, warn on overshoot */
export type Shape =
  | { kind: 'range'; from: string; to: string }
  | { kind: 'choice'; field: string; count: number }
  | { kind: 'record'; field: string; targetEntity?: EntityKey }
  | { kind: 'stock'; field: string };

export const ENTITIES: Record<EntityKey, EntityInfo> = {
  "brennereien": {
    "key": "brennereien",
    "appId": "6b1ab5061b13bbe1485138a2",
    "label": "Brennereien",
    "pascal": "Brennereien",
    "single": "BrennereienEntry"
  },
  "flaschen": {
    "key": "flaschen",
    "appId": "6b1ab50ab3b6dac4b48db5d2",
    "label": "Flaschen",
    "pascal": "Flaschen",
    "single": "FlaschenEntry"
  },
  "verkostungen": {
    "key": "verkostungen",
    "appId": "6b1ab50b85175533627b2843",
    "label": "Verkostungen",
    "pascal": "Verkostungen",
    "single": "VerkostungenEntry"
  }
};

export const FIELD_RULES: Record<EntityKey, Record<string, FieldRule>> = {
  "brennereien": {
    "name": {
      "key": "name",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Name der Brennerei",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "name"
    },
    "land": {
      "key": "land",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Land",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "country-name"
    },
    "region": {
      "key": "region",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Region",
      "writable": true,
      "maxLength": 4000
    },
    "gruendungsjahr": {
      "key": "gruendungsjahr",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Gründungsjahr",
      "writable": true
    },
    "website": {
      "key": "website",
      "fulltype": "string/url",
      "kind": "url",
      "required": false,
      "label": "Website",
      "writable": true,
      "autoComplete": "url"
    },
    "beschreibung": {
      "key": "beschreibung",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Beschreibung",
      "writable": true
    }
  },
  "flaschen": {
    "bezeichnung": {
      "key": "bezeichnung",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Bezeichnung",
      "writable": true,
      "maxLength": 4000
    },
    "brennerei": {
      "key": "brennerei",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": false,
      "label": "Brennerei",
      "writable": true,
      "targetAppId": "6b1ab5061b13bbe1485138a2",
      "targetEntity": "brennereien"
    },
    "whisky_typ": {
      "key": "whisky_typ",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Whisky-Typ",
      "writable": true,
      "options": [
        "single_malt",
        "blended_malt",
        "blended_scotch",
        "single_grain",
        "bourbon",
        "rye",
        "irish_whiskey",
        "japanischer_whisky",
        "sonstiger"
      ]
    },
    "alter_jahre": {
      "key": "alter_jahre",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Alter in Jahren",
      "writable": true
    },
    "jahrgang": {
      "key": "jahrgang",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Jahrgang",
      "writable": true
    },
    "alkoholgehalt": {
      "key": "alkoholgehalt",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Alkoholgehalt in % vol",
      "writable": true
    },
    "flaschengroesse": {
      "key": "flaschengroesse",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Flaschengröße in ml",
      "writable": true
    },
    "fassart": {
      "key": "fassart",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Fassart",
      "writable": true,
      "maxLength": 4000
    },
    "abfueller": {
      "key": "abfueller",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Abfüller",
      "writable": true,
      "maxLength": 4000
    },
    "kaufdatum": {
      "key": "kaufdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Kaufdatum",
      "writable": true
    },
    "kaufpreis": {
      "key": "kaufpreis",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Kaufpreis in Euro",
      "writable": true,
      "format": "currency"
    },
    "kaufort": {
      "key": "kaufort",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Kaufort",
      "writable": true,
      "maxLength": 4000
    },
    "fuellstand": {
      "key": "fuellstand",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Füllstand",
      "writable": true,
      "options": [
        "ungeoeffnet",
        "angebrochen",
        "leer"
      ]
    },
    "lagerort": {
      "key": "lagerort",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Lagerort",
      "writable": true,
      "maxLength": 4000
    },
    "anzahl": {
      "key": "anzahl",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Anzahl der Flaschen",
      "writable": true
    },
    "bemerkungen": {
      "key": "bemerkungen",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Bemerkungen",
      "writable": true
    }
  },
  "verkostungen": {
    "flasche": {
      "key": "flasche",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Flasche",
      "writable": true,
      "targetAppId": "6b1ab50ab3b6dac4b48db5d2",
      "targetEntity": "flaschen"
    },
    "verkostungsdatum": {
      "key": "verkostungsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Verkostungsdatum",
      "writable": true
    },
    "farbe": {
      "key": "farbe",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Farbe",
      "writable": true,
      "maxLength": 4000
    },
    "nase": {
      "key": "nase",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Nase",
      "writable": true
    },
    "gaumen": {
      "key": "gaumen",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Gaumen",
      "writable": true
    },
    "abgang": {
      "key": "abgang",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Abgang",
      "writable": true
    },
    "bewertung": {
      "key": "bewertung",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Gesamtbewertung in Punkten (0 bis 100)",
      "writable": true
    },
    "notizen": {
      "key": "notizen",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Notizen",
      "writable": true
    }
  }
};

export const SHAPES: Record<EntityKey, Shape[]> = {
  "brennereien": [],
  "flaschen": [
    {
      "kind": "choice",
      "field": "fuellstand",
      "count": 3
    },
    {
      "kind": "record",
      "field": "brennerei",
      "targetEntity": "brennereien"
    }
  ],
  "verkostungen": [
    {
      "kind": "record",
      "field": "flasche",
      "targetEntity": "flaschen"
    }
  ]
};

/** The fields a record of this entity is recognised by (a person: first and
 *  last name; else its title-like text field) — the same choice the dashboard's
 *  enrichment makes for `<key>Name`. `useRecordSearch` resolves an applookup to
 *  this name (`ctx.ref('gast')` in `toItem`). */
export const DISPLAY_FIELDS: Record<EntityKey, string[]> = {
  "brennereien": [
    "name"
  ],
  "flaschen": [
    "bezeichnung"
  ],
  "verkostungen": [
    "farbe"
  ]
};

/** The display name of a record: its display fields joined, else the first
 *  non-empty text value, else ''. */
/** A display-field value as text: strings as they are, a lookup `{ key, label }`
 *  (either door hydrates lookups to objects) by its label — an entity whose
 *  only title-like field is a lookup/select otherwise had no name at all. */
/** A date reads as a date (a target whose only readable fields are `beginn`/`ende` — Doodle KB 6),
 *  a number as a number; a record URL or a bare id is never a name (0.0.389). */
export function displayPart(v: unknown): string {
  if (typeof v === 'string') {
    const s = v.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return formatDate(s);
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return formatDateTime(s);
    if (/^https?:\/\//.test(s) || /^[0-9a-f]{24}$/i.test(s)) return '';
    return s;
  }
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  if (v && typeof v === 'object' && 'label' in v) {
    const l = (v as { label?: unknown }).label;
    return l === null || l === undefined ? '' : String(l).trim();
  }
  return '';
}

export function displayNameOf(entity: EntityKey, fields: Record<string, unknown>): string {
  const parts = (DISPLAY_FIELDS[entity] ?? [])
    .map(k => displayPart(fields[k]))
    .filter(v => v !== '');
  if (parts.length > 0) return parts.join(' ');
  for (const [k, rule] of Object.entries(FIELD_RULES[entity] ?? {})) {
    if (rule.kind !== 'text' && rule.kind !== 'email') continue;
    const v = fields[k];
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
  }
  return '';
}

export function ruleOf(entity: EntityKey, key: string): FieldRule | undefined {
  return FIELD_RULES[entity]?.[key];
}

/** The field label as the user sees it — the owner's policy label first (a
 *  public page's "Felder anpassen"), runtime bundle second, generated label last. */
export function labelOf(entity: EntityKey, key: string): string {
  const own = policyLabel(entity, key);
  if (own) return own;
  const fromBundle = fieldLabel(entity, key);
  if (fromBundle !== key) return fromBundle;
  return ruleOf(entity, key)?.label ?? key;
}

export function entityLabel(entity: EntityKey): string {
  const fromBundle = appLabel(entity);
  if (fromBundle !== entity) return fromBundle;
  return ENTITIES[entity]?.label ?? entity;
}

/** Lookup options with runtime labels — the only legitimate source of `{key,label}` pairs. */
export function optionsOf(entity: EntityKey, key: string): Array<{ key: string; label: string }> {
  const generated = (LOOKUP_OPTIONS as Record<string, Record<string, Array<{ key: string; label: string }>>>)[entity]?.[key];
  if (generated && generated.length) return generated.map(o => ({ key: o.key, label: o.label }));
  const keys = ruleOf(entity, key)?.options ?? [];
  return keys.map(k => ({ key: k, label: lookupLabel(entity, key, k) ?? k }));
}

/** „Nicht ausgefüllt“ for a required field, by its kind: a checkbox that is
 *  `false` is NOT filled — the person did not consent (live 03.11.2026: a
 *  consent page validated with the box unticked and the grant took it). Every
 *  other kind is isEmptyValue. */
export function isUnfilled(entity: EntityKey, key: string, v: unknown): boolean {
  if (ruleOf(entity, key)?.kind === 'bool') return v !== true;
  return isEmptyValue(v);
}

export function isEmptyValue(v: unknown): boolean {
  if (v === undefined || v === null) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object' && 'from' in (v as object) && 'to' in (v as object)) {
    const r = v as { from: unknown; to: unknown };
    return isEmptyValue(r.from) && isEmptyValue(r.to);
  }
  return false;
}
