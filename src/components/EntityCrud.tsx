/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'brennereien'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.brennereien.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.brennereien.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.brennereien.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.brennereien              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled; list-field back-references additionally get a
 * "choose existing" picker that links an EXISTING record — built in, do not
 * re-roll). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   brennereien: name, land, region, gruendungsjahr, website, beschreibung  ·  ← flaschen (list + contextual +)
 *   flaschen: bezeichnung, brennerei, whisky_typ, alter_jahre, jahrgang, alkoholgehalt, flaschengroesse, fassart, …  ·  → brennereien · ← verkostungen (list + contextual +)
 *   verkostungen: flasche, verkostungsdatum, farbe, nase, gaumen, abgang, bewertung, notizen  ·  → flaschen
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { Brennereien, Flaschen, Verkostungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichFlaschen, enrichVerkostungen } from '@/lib/enrich';
import type { EnrichedFlaschen, EnrichedVerkostungen } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { BrennereienDialog, type BrennereienDialogDefaults } from '@/components/dialogs/BrennereienDialog';
import { BrennereienDetails } from '@/components/details/BrennereienDetails';
import { FlaschenDialog, type FlaschenDialogDefaults } from '@/components/dialogs/FlaschenDialog';
import { FlaschenDetails } from '@/components/details/FlaschenDetails';
import { VerkostungenDialog, type VerkostungenDialogDefaults } from '@/components/dialogs/VerkostungenDialog';
import { VerkostungenDetails } from '@/components/details/VerkostungenDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { usePermissions } from '@/lib/permissions';
import { toast } from 'sonner';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import { displayNameOf, displayPart } from '@/lib/journey/rules';
import { formatDate } from '@/lib/formatters';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'brennereien'; record: Brennereien }
  | { type: 'flaschen'; record: EnrichedFlaschen }
  | { type: 'verkostungen'; record: EnrichedVerkostungen };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  /** The action may return a sentence — the reason the step was NOT taken; the overlay shows it under the button. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void | string | Promise<void | string> } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
  /** May the signed-in user create/change records of this list? (the
   *  platform's rights — show a „+ Neu“ only when true; openCreate/openEdit
   *  refuse with a notice otherwise). */
  canWrite: boolean;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  brennereien: EntityCrudApi<Brennereien, BrennereienDialogDefaults>;
  flaschen: EntityCrudApi<Flaschen, FlaschenDialogDefaults>;
  verkostungen: EntityCrudApi<Verkostungen, VerkostungenDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { brennereien: Brennereien[]; flaschen: EnrichedFlaschen[]; verkostungen: EnrichedVerkostungen[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  // the platform's rights of the signed-in user (lib/permissions.ts) — unknown = allowed
  const perms = usePermissions();
  const refuse = () => { toast.error(t('perm_denied_title'), { description: t('perm_denied_desc') }); };
  const [brennereienDialog, setBrennereienDialog] = useState<{ defaults?: BrennereienDialogDefaults; editing?: Brennereien } | null>(null);
  const [flaschenDialog, setFlaschenDialog] = useState<{ defaults?: FlaschenDialogDefaults; editing?: Flaschen } | null>(null);
  const [verkostungenDialog, setVerkostungenDialog] = useState<{ defaults?: VerkostungenDialogDefaults; editing?: Verkostungen } | null>(null);
  const enrichedFlaschen = useMemo(() => enrichFlaschen(data.flaschen, { brennereienMap: data.brennereienMap }), [data.flaschen, data.brennereienMap]);
  const enrichedVerkostungen = useMemo(() => enrichVerkostungen(data.verkostungen, { flaschenMap: data.flaschenMap }), [data.verkostungen, data.flaschenMap]);

  function detailBrennereien(record: Brennereien, push = false) {
    const item: OverlayItem = { type: 'brennereien', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitBrennereien(fields: Brennereien['fields']) {
    const editing = brennereienDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setBrennereien(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateBrennereienEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('brennereien')} — ${t('crud_updated')}`, async () => {
        data.setBrennereien(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateBrennereienEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('brennereien', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createBrennereienEntry(fields);
      undoToast(`${appLabel('brennereien')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('brennereien', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailFlaschen(record: Flaschen, push = false) {
    const rec = enrichedFlaschen.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'flaschen', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitFlaschen(fields: Flaschen['fields']) {
    const editing = flaschenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setFlaschen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateFlaschenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('flaschen')} — ${t('crud_updated')}`, async () => {
        data.setFlaschen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateFlaschenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('flaschen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createFlaschenEntry(fields);
      undoToast(`${appLabel('flaschen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('flaschen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailVerkostungen(record: Verkostungen, push = false) {
    const rec = enrichedVerkostungen.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'verkostungen', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitVerkostungen(fields: Verkostungen['fields']) {
    const editing = verkostungenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setVerkostungen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateVerkostungenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('verkostungen')} — ${t('crud_updated')}`, async () => {
        data.setVerkostungen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateVerkostungenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('verkostungen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createVerkostungenEntry(fields);
      undoToast(`${appLabel('verkostungen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('verkostungen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <BrennereienDialog
        open={brennereienDialog !== null}
        onClose={() => setBrennereienDialog(null)}
        onSubmit={submitBrennereien}
        defaultValues={brennereienDialog?.defaults}
        recordId={brennereienDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Brennereien']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Brennereien']}
      />
      <FlaschenDialog
        open={flaschenDialog !== null}
        onClose={() => setFlaschenDialog(null)}
        onSubmit={submitFlaschen}
        defaultValues={flaschenDialog?.defaults}
        recordId={flaschenDialog?.editing?.record_id}
        brennereienList={data.brennereien}
        enablePhotoScan={AI_PHOTO_SCAN['Flaschen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Flaschen']}
      />
      <VerkostungenDialog
        open={verkostungenDialog !== null}
        onClose={() => setVerkostungenDialog(null)}
        onSubmit={submitVerkostungen}
        defaultValues={verkostungenDialog?.defaults}
        recordId={verkostungenDialog?.editing?.record_id}
        flaschenList={data.flaschen}
        enablePhotoScan={AI_PHOTO_SCAN['Verkostungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Verkostungen']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'brennereien') {
            return (
              <>
                <RecordHeader title={displayNameOf('brennereien', top.record.fields as Record<string, unknown>) || appLabel('brennereien')} subtitle={undefined} />
                <BrennereienDetails
                  record={top.record}
                  flaschenList={data.flaschen}
                  onOpenFlaschen={(r) => detailFlaschen(r, true)}
                  onAddFlaschen={perms.canWrite('flaschen') ? () => setFlaschenDialog({ defaults: { brennerei: createRecordUrl(APP_IDS.BRENNEREIEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'flaschen') {
            return (
              <>
                <RecordHeader title={displayNameOf('flaschen', top.record.fields as Record<string, unknown>) || appLabel('flaschen')} subtitle={top.record.fields.kaufdatum ? formatDate(top.record.fields.kaufdatum) : undefined} />
                <FlaschenDetails
                  record={top.record}
                  brennereienList={data.brennereien}
                  onOpenBrennereien={(r) => detailBrennereien(r, true)}
                  verkostungenList={data.verkostungen}
                  onOpenVerkostungen={(r) => detailVerkostungen(r, true)}
                  onAddVerkostungen={perms.canWrite('verkostungen') ? () => setVerkostungenDialog({ defaults: { flasche: createRecordUrl(APP_IDS.FLASCHEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'verkostungen') {
            return (
              <>
                <RecordHeader title={displayNameOf('verkostungen', top.record.fields as Record<string, unknown>) || appLabel('verkostungen')} subtitle={top.record.fields.verkostungsdatum ? formatDate(top.record.fields.verkostungsdatum) : undefined} />
                <VerkostungenDetails
                  record={top.record}
                  flaschenList={data.flaschen}
                  onOpenFlaschen={(r) => detailFlaschen(r, true)}
                />
              </>
            );
          }
          return null;
        }}
        canEdit={(top) => {
          if (top.type === 'brennereien') return perms.canWrite('brennereien');
          if (top.type === 'flaschen') return perms.canWrite('flaschen');
          if (top.type === 'verkostungen') return perms.canWrite('verkostungen');
          return true;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'brennereien') setBrennereienDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'flaschen') setFlaschenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'verkostungen') setVerkostungenDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    brennereien: {
      openCreate: (defaults?: BrennereienDialogDefaults) => (perms.canWrite('brennereien') ? setBrennereienDialog({ defaults }) : refuse()),
      openEdit: (record: Brennereien) => (perms.canWrite('brennereien') ? setBrennereienDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Brennereien) => detailBrennereien(record, false),
      canWrite: perms.canWrite('brennereien'),
    },
    flaschen: {
      openCreate: (defaults?: FlaschenDialogDefaults) => (perms.canWrite('flaschen') ? setFlaschenDialog({ defaults }) : refuse()),
      openEdit: (record: Flaschen) => (perms.canWrite('flaschen') ? setFlaschenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Flaschen) => detailFlaschen(record, false),
      canWrite: perms.canWrite('flaschen'),
    },
    verkostungen: {
      openCreate: (defaults?: VerkostungenDialogDefaults) => (perms.canWrite('verkostungen') ? setVerkostungenDialog({ defaults }) : refuse()),
      openEdit: (record: Verkostungen) => (perms.canWrite('verkostungen') ? setVerkostungenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Verkostungen) => detailVerkostungen(record, false),
      canWrite: perms.canWrite('verkostungen'),
    },
    enriched: { brennereien: data.brennereien, flaschen: enrichedFlaschen, verkostungen: enrichedVerkostungen },
  };
}
