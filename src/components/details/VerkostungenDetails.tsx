import type { Verkostungen, Flaschen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface VerkostungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Verkostungen;
  /** N:1-Ziel „Flaschen": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  flaschenList: Flaschen[];
  /** Klick auf die Flaschen-Relation → overlay.push auf dessen Detail. */
  onOpenFlaschen?: (record: Flaschen) => void;
}

export function VerkostungenDetails({
  record,
  flaschenList,
  onOpenFlaschen,
}: VerkostungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const flascheTarget = flaschenList.find(r => r.record_id === extractRecordId(record.fields.flasche));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('verkostungen', 'verkostungsdatum')} value={record.fields.verkostungsdatum} format="date" />
        <RecordField label={fieldLabel('verkostungen', 'farbe')} value={record.fields.farbe} format="text" />
        <RecordField label={fieldLabel('verkostungen', 'nase')} value={record.fields.nase} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('verkostungen', 'gaumen')} value={record.fields.gaumen} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('verkostungen', 'abgang')} value={record.fields.abgang} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('verkostungen', 'bewertung')} value={record.fields.bewertung} format="text" />
        <RecordField label={fieldLabel('verkostungen', 'notizen')} value={record.fields.notizen} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('verkostungen', 'flasche')}
          name={flascheTarget ? (displayNameOf('flaschen', flascheTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[flascheTarget?.fields.fassart, flascheTarget?.fields.abfueller].filter(Boolean).join(' · ') || undefined}
          onClick={flascheTarget && onOpenFlaschen ? () => onOpenFlaschen!(flascheTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.VERKOSTUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('verkostungen')} />
    </>
  );
}
