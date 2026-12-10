// Auto-generated. Per-entity form-enhancements config for "Flaschen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["bezeichnung", {"row": ["brennerei", "whisky_typ"], "cols": "1fr 1fr"}, "fuellstand", {"row": ["alter_jahre", "jahrgang"], "cols": "1fr 1fr"}, {"row": ["alkoholgehalt", "flaschengroesse"], "cols": "1fr 1fr"}, {"row": ["fassart", "abfueller"], "cols": "1fr 1fr"}, {"row": ["kaufdatum", "kaufpreis"], "cols": "1fr 1fr"}, {"row": ["kaufort", "lagerort"], "cols": "1fr 1fr"}, "anzahl", "bemerkungen"],
  defaults: {
    'kaufdatum': { kind: 'today' },
    'anzahl': { kind: 'literal', value: 1 },
    'fuellstand': { kind: 'lookup', key: 'ungeoeffnet', label: 'Ungeöffnet' },
  },
  computed: {},
  numberFields: {
    'alkoholgehalt': { max: 100 },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
