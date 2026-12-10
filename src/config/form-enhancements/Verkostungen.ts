// Auto-generated. Per-entity form-enhancements config for "Verkostungen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["flasche", "verkostungsdatum"], "cols": "2fr 1fr"}, {"row": ["farbe", "bewertung"], "cols": "2fr 1fr"}, "nase", "gaumen", "abgang", "notizen"],
  defaults: {
    'verkostungsdatum': { kind: 'today' },
  },
  computed: {},
  numberFields: {
    'bewertung': { max: 100 },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
