/**
 * useFlascheAufnehmenFlow — the plumbing of the flow « Flasche aufnehmen », generated from the plan.
 *
 * Writes `flaschen`: asks `anzahl`, `fassart`, `kaufort`, `jahrgang`, `lagerort`, `abfueller`, `brennerei`, `kaufdatum`, `kaufpreis`, `whisky_typ`, `alter_jahre`, `bemerkungen`, `bezeichnung`, `alkoholgehalt`, `flaschengroesse`; sets `fuellstand` itself.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 3)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   const flow = useFlascheAufnehmenFlow({
 *     steps: { brennerei: 1, anzahl: 2, fassart: 2, kaufort: 2, jahrgang: 2, lagerort: 2, abfueller: 2, kaufdatum: 2, kaufpreis: 2, whisky_typ: 2, alter_jahre: 2, bemerkungen: 2, bezeichnung: 2, alkoholgehalt: 2, flaschengroesse: 2 },
 *     items: { brennerei: r => ({ id: r.id, title: fieldText(r, 'name') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     <EntitySelectStep {...flow.picks.brennerei.select} {...flow.pick('brennerei')} />
 *     <Bound form={flow.forms.flaschen} name="anzahl" />
 *     <Bound form={flow.forms.flaschen} name="fassart" />
 *     <Bound form={flow.forms.flaschen} name="kaufort" />
 *     <Bound form={flow.forms.flaschen} name="jahrgang" />
 *     <Bound form={flow.forms.flaschen} name="lagerort" />
 *     <Bound form={flow.forms.flaschen} name="abfueller" />
 *     <Bound form={flow.forms.flaschen} name="kaufdatum" />
 *     <Bound form={flow.forms.flaschen} name="kaufpreis" />
 *     <Bound form={flow.forms.flaschen} name="whisky_typ" />
 *     <Bound form={flow.forms.flaschen} name="alter_jahre" />
 *     <Bound form={flow.forms.flaschen} name="bemerkungen" />
 *     <Bound form={flow.forms.flaschen} name="bezeichnung" />
 *     <Bound form={flow.forms.flaschen} name="alkoholgehalt" />
 *     <Bound form={flow.forms.flaschen} name="flaschengroesse" />
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep, type PlanContext, type SummaryItem,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { pickHint, whereSentence, type PickWhere } from '@/lib/journey/policy';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';

export type FlascheAufnehmenFieldKey = 'abfueller' | 'alkoholgehalt' | 'alter_jahre' | 'anzahl' | 'bemerkungen' | 'bezeichnung' | 'brennerei' | 'fassart' | 'flaschengroesse' | 'jahrgang' | 'kaufdatum' | 'kaufort' | 'kaufpreis' | 'lagerort' | 'whisky_typ';

export interface FlascheAufnehmenForms {
  flaschen: StepForm<'flaschen'>;
}

// Alias so the option generics stay readable.
type Key = FlascheAufnehmenFieldKey;

export interface FlascheAufnehmenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    brennerei?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
  /** A page-side narrowing per pick, on top of the plan's filter (J-3): the
   *  questions of the picked event, the open ones — `r => fieldRef(r, 'veranstaltung') === eventId`. */
  where?: {
    brennerei?: (record: JourneyRecord) => boolean;
  };
  /** The plan's checks BEFORE the write (custom-block spec, step 2: they had no way into the send — the page may
   *  not call useJourneySubmit next to its hook): fresh reads, the sentence that refuses, or null. */
  check?: (ctx: PlanContext) => Promise<string | null | undefined> | string | null | undefined;
}

const DEFAULT_STEPS: Record<string, number> = {"abfueller": 2, "alkoholgehalt": 2, "alter_jahre": 2, "anzahl": 2, "bemerkungen": 2, "bezeichnung": 2, "brennerei": 1, "fassart": 2, "flaschengroesse": 2, "jahrgang": 2, "kaufdatum": 2, "kaufort": 2, "kaufpreis": 2, "lagerort": 2, "whisky_typ": 2};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const FLASCHEAUFNEHMEN_REVIEW_STEP = 3;

function fromPick<T>(pick: { recordOf(id: string): JourneyRecord | undefined }, form: StepForm, field: string, read: (r: JourneyRecord) => T): T | undefined {
  const id = form.get(field);
  const rec = typeof id === 'string' && id ? pick.recordOf(id) : undefined;
  return rec ? read(rec) : undefined;
}
// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}

export function useFlascheAufnehmenFlow(options: FlascheAufnehmenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const flaschen = useStepForm('flaschen', {
    fields: ["anzahl", "fassart", "kaufort", "jahrgang", "lagerort", "abfueller", "brennerei", "kaufdatum", "kaufpreis", "whisky_typ", "alter_jahre", "bemerkungen", "bezeichnung", "alkoholgehalt", "flaschengroesse"],
    steps: only(steps, ["anzahl", "fassart", "kaufort", "jahrgang", "lagerort", "abfueller", "brennerei", "kaufdatum", "kaufpreis", "whisky_typ", "alter_jahre", "bemerkungen", "bezeichnung", "alkoholgehalt", "flaschengroesse"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["anzahl", "fassart", "kaufort", "jahrgang", "lagerort", "abfueller", "brennerei", "kaufdatum", "kaufpreis", "whisky_typ", "alter_jahre", "bemerkungen", "bezeichnung", "alkoholgehalt", "flaschengroesse"]),
    messages: only(options.messages as Record<string, string> | undefined, ["anzahl", "fassart", "kaufort", "jahrgang", "lagerort", "abfueller", "brennerei", "kaufdatum", "kaufpreis", "whisky_typ", "alter_jahre", "bemerkungen", "bezeichnung", "alkoholgehalt", "flaschengroesse"]),
  });
  const forms: FlascheAufnehmenForms = { flaschen };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [flaschen];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
    brennerei: useRecordSearch(servicePort, 'brennereien', withPickPolicy('brennerei', {
      searchFields: ["name", "land", "region"] as never,
      where: options.where?.brennerei,
      toItem: options.items?.brennerei as never,
      claim: 'flaschen.brennerei',
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:flasche-aufnehmen:read:${entity}`);
  // a fixed value the flow sets itself, as a review row with the link that changes it
  const setting = (entity: EntityKey, field: string, value: unknown): SummaryItem => ({
    key: `setting:${entity}.${field}`, label: labelOf(entity, field),
    value: optionsOf(entity, field).find(o => o.key === String(value))?.label ?? String(value ?? ''),
    href: `#/verwaltung/anwendung?line=intent:flasche-aufnehmen:write:${entity}.${field}`,
  });
  const picks = {
    brennerei: { ...searches.brennerei, select: { ...searches.brennerei.select, create: false as boolean, hint: hintFor('brennerei', 'brennereien', null as PickWhere | null) } },
  };

  const plan: PlanStep[] = [
    {
      key: 'flaschen', entity: 'flaschen', form: flaschen, label: nounOne('flaschen', entityLabel('flaschen')), primary: true,
      values: (): FormValues => ({
        fuellstand: policyFixedValue('flaschen', 'fuellstand') ?? "ungeoeffnet",
      }),

      // the review shows what this step sets itself — changeable on „Deine Anwendung“, not here
      settings: () => [setting('flaschen', 'fuellstand', policyFixedValue('flaschen', 'fuellstand') ?? "ungeoeffnet")],

      // the planner's assumptions that first act here — shown once with „Passt“ / „ändern“
      notices: () => [{"assumed": "ein Eintrag mit Anzahl", "id": "anzahl-mehrere-flaschen", "question": "Wie werden mehrere gleiche Flaschen erfasst?"}],
    },
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'flasche-aufnehmen', ...(options.check ? { check: options.check } : {}), onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    { const v = linkedParams.get('anzahl'); if (v !== null && isEmptyValue(flaschen.get('anzahl'))) (flaschen.set as (k: string, v: unknown) => void)('anzahl', coerce(flaschen, 'anzahl', v)); }
    { const v = linkedParams.get('fassart'); if (v !== null && isEmptyValue(flaschen.get('fassart'))) (flaschen.set as (k: string, v: unknown) => void)('fassart', coerce(flaschen, 'fassart', v)); }
    { const v = linkedParams.get('kaufort'); if (v !== null && isEmptyValue(flaschen.get('kaufort'))) (flaschen.set as (k: string, v: unknown) => void)('kaufort', coerce(flaschen, 'kaufort', v)); }
    { const v = linkedParams.get('jahrgang'); if (v !== null && isEmptyValue(flaschen.get('jahrgang'))) (flaschen.set as (k: string, v: unknown) => void)('jahrgang', coerce(flaschen, 'jahrgang', v)); }
    { const v = linkedParams.get('lagerort'); if (v !== null && isEmptyValue(flaschen.get('lagerort'))) (flaschen.set as (k: string, v: unknown) => void)('lagerort', coerce(flaschen, 'lagerort', v)); }
    { const v = linkedParams.get('abfueller'); if (v !== null && isEmptyValue(flaschen.get('abfueller'))) (flaschen.set as (k: string, v: unknown) => void)('abfueller', coerce(flaschen, 'abfueller', v)); }
    { const v = linkedParams.get('kaufdatum'); if (v !== null && isEmptyValue(flaschen.get('kaufdatum'))) (flaschen.set as (k: string, v: unknown) => void)('kaufdatum', coerce(flaschen, 'kaufdatum', v)); }
    { const v = linkedParams.get('kaufpreis'); if (v !== null && isEmptyValue(flaschen.get('kaufpreis'))) (flaschen.set as (k: string, v: unknown) => void)('kaufpreis', coerce(flaschen, 'kaufpreis', v)); }
    { const v = linkedParams.get('whisky_typ'); if (v !== null && isEmptyValue(flaschen.get('whisky_typ'))) (flaschen.set as (k: string, v: unknown) => void)('whisky_typ', coerce(flaschen, 'whisky_typ', v)); }
    { const v = linkedParams.get('alter_jahre'); if (v !== null && isEmptyValue(flaschen.get('alter_jahre'))) (flaschen.set as (k: string, v: unknown) => void)('alter_jahre', coerce(flaschen, 'alter_jahre', v)); }
    { const v = linkedParams.get('bemerkungen'); if (v !== null && isEmptyValue(flaschen.get('bemerkungen'))) (flaschen.set as (k: string, v: unknown) => void)('bemerkungen', coerce(flaschen, 'bemerkungen', v)); }
    { const v = linkedParams.get('bezeichnung'); if (v !== null && isEmptyValue(flaschen.get('bezeichnung'))) (flaschen.set as (k: string, v: unknown) => void)('bezeichnung', coerce(flaschen, 'bezeichnung', v)); }
    { const v = linkedParams.get('alkoholgehalt'); if (v !== null && isEmptyValue(flaschen.get('alkoholgehalt'))) (flaschen.set as (k: string, v: unknown) => void)('alkoholgehalt', coerce(flaschen, 'alkoholgehalt', v)); }
    { const v = linkedParams.get('flaschengroesse'); if (v !== null && isEmptyValue(flaschen.get('flaschengroesse'))) (flaschen.set as (k: string, v: unknown) => void)('flaschengroesse', coerce(flaschen, 'flaschengroesse', v)); }
    {
      const cur = forms.flaschen.get('brennerei');
      const fromLink = linkedParams.get('brennerei');
      const unnamed = typeof cur === 'string' && cur !== '' && !forms.flaschen.labels[cur] ? cur : null;
      const id = fromLink && isEmptyValue(cur) ? fromLink : unnamed;
      if (id) void servicePort.get('brennereien', id).then(rec => {
        if (!on || !rec) return;
        picks.brennerei.adopt(rec);
        const name = picks.brennerei.labelOf(rec.id) ?? rec.id;
        (forms.flaschen.set as (k: string, v: unknown, l?: string) => void)('brennerei', rec.id, name);
        prefillFrom('brennerei', rec);
      }).catch(() => undefined);
    }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: FlascheAufnehmenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: FlascheAufnehmenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)));
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); };

  return {
    slug: 'flasche-aufnehmen' as const,
    draftKey: 'flasche-aufnehmen' as const,    entity: 'flaschen' as const,
    form: flaschen,
    forms, formList, picks, submit, steps,    reviewStep: FLASCHEAUFNEHMEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type FlascheAufnehmenFlow = ReturnType<typeof useFlascheAufnehmenFlow>;
