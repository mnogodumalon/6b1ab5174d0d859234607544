import type { Flaschen, Brennereien, Verkostungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface FlaschenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Flaschen;
  /** N:1-Ziel „Brennereien": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  brennereienList: Brennereien[];
  /** Klick auf die Brennereien-Relation → overlay.push auf dessen Detail. */
  onOpenBrennereien?: (record: Brennereien) => void;
  /** 1:N „Verkostungen" (flasche): VOLLE Liste — der Block filtert auf diesen Record. */
  verkostungenList: Verkostungen[];
  /** Zeilen-Klick → overlay.push auf das Verkostungen-Detail (nie der Edit-Dialog). */
  onOpenVerkostungen: (record: Verkostungen) => void;
  /** Kontextuelles „+": öffnet den Verkostungen-Dialog mit diesem Record vorgesetzt. */
  onAddVerkostungen?: () => void;
}

export function FlaschenDetails({
  record,
  brennereienList,
  onOpenBrennereien,
  verkostungenList,
  onOpenVerkostungen,
  onAddVerkostungen,
}: FlaschenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const brennereiTarget = brennereienList.find(r => r.record_id === extractRecordId(record.fields.brennerei));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('flaschen', 'bezeichnung')} value={record.fields.bezeichnung} format="text" />
        <RecordField label={fieldLabel('flaschen', 'whisky_typ')} value={record.fields.whisky_typ} format="pill" />
        <RecordField label={fieldLabel('flaschen', 'alter_jahre')} value={record.fields.alter_jahre} format="text" />
        <RecordField label={fieldLabel('flaschen', 'jahrgang')} value={record.fields.jahrgang} format="text" />
        <RecordField label={fieldLabel('flaschen', 'alkoholgehalt')} value={record.fields.alkoholgehalt} format="text" />
        <RecordField label={fieldLabel('flaschen', 'flaschengroesse')} value={record.fields.flaschengroesse} format="text" />
        <RecordField label={fieldLabel('flaschen', 'fassart')} value={record.fields.fassart} format="text" />
        <RecordField label={fieldLabel('flaschen', 'abfueller')} value={record.fields.abfueller} format="text" />
        <RecordField label={fieldLabel('flaschen', 'kaufdatum')} value={record.fields.kaufdatum} format="date" />
        <RecordField label={fieldLabel('flaschen', 'kaufpreis')} value={record.fields.kaufpreis} format="text" />
        <RecordField label={fieldLabel('flaschen', 'kaufort')} value={record.fields.kaufort} format="text" />
        <RecordField label={fieldLabel('flaschen', 'fuellstand')} value={record.fields.fuellstand} format="pill" />
        <RecordField label={fieldLabel('flaschen', 'lagerort')} value={record.fields.lagerort} format="text" />
        <RecordField label={fieldLabel('flaschen', 'anzahl')} value={record.fields.anzahl} format="text" />
        <RecordField label={fieldLabel('flaschen', 'bemerkungen')} value={record.fields.bemerkungen} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('flaschen', 'brennerei')}
          name={brennereiTarget ? (displayNameOf('brennereien', brennereiTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[brennereiTarget?.fields.land, brennereiTarget?.fields.region].filter(Boolean).join(' · ') || undefined}
          onClick={brennereiTarget && onOpenBrennereien ? () => onOpenBrennereien!(brennereiTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('verkostungen')}
        items={verkostungenList.filter(r => extractRecordId(r.fields.flasche) === record.record_id)}
        map={r => ({ name: displayNameOf('verkostungen', r.fields as Record<string, unknown>) || appLabel('verkostungen'), meta: displayPart(r.fields.verkostungsdatum) })}
        onOpen={onOpenVerkostungen}
        onAdd={onAddVerkostungen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.FLASCHEN} recordId={record.record_id} readOnly={!perms.canWrite('flaschen')} />
    </>
  );
}
