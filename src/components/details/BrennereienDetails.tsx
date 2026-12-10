import type { Brennereien, Flaschen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface BrennereienDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Brennereien;
  /** 1:N „Flaschen" (brennerei): VOLLE Liste — der Block filtert auf diesen Record. */
  flaschenList: Flaschen[];
  /** Zeilen-Klick → overlay.push auf das Flaschen-Detail (nie der Edit-Dialog). */
  onOpenFlaschen: (record: Flaschen) => void;
  /** Kontextuelles „+": öffnet den Flaschen-Dialog mit diesem Record vorgesetzt. */
  onAddFlaschen?: () => void;
}

export function BrennereienDetails({
  record,
  flaschenList,
  onOpenFlaschen,
  onAddFlaschen,
}: BrennereienDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('brennereien', 'name')} value={record.fields.name} format="text" />
        <RecordField label={fieldLabel('brennereien', 'land')} value={record.fields.land} format="text" />
        <RecordField label={fieldLabel('brennereien', 'region')} value={record.fields.region} format="text" />
        <RecordField label={fieldLabel('brennereien', 'gruendungsjahr')} value={record.fields.gruendungsjahr} format="text" />
        <RecordField label={fieldLabel('brennereien', 'website')} value={record.fields.website} format="url" />
        <RecordField label={fieldLabel('brennereien', 'beschreibung')} value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('flaschen')}
        items={flaschenList.filter(r => extractRecordId(r.fields.brennerei) === record.record_id)}
        map={r => ({ name: displayNameOf('flaschen', r.fields as Record<string, unknown>) || appLabel('flaschen'), meta: displayPart(r.fields.kaufdatum) })}
        onOpen={onOpenFlaschen}
        onAdd={onAddFlaschen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.BRENNEREIEN} recordId={record.record_id} readOnly={!perms.canWrite('brennereien')} />
    </>
  );
}
