import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { IconPlus, IconGlassFull, IconStar, IconBottle, IconCoin } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import { LOOKUP_OPTIONS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { lookupKey, formatDate, formatCurrency } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { Button } from '@/components/ui/button';
import { KanbanWidget, type KanbanCard } from '@/components/widgets/KanbanWidget';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';
import type { EnrichedFlaschen } from '@/types/enriched';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const crud = useEntityCrud(data);
  const flaschen = crud.enriched.flaschen;
  const verkostungen = crud.enriched.verkostungen;
  const clock = useClock();
  const [onlyUntasted, setOnlyUntasted] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const columns = (LOOKUP_OPTIONS['flaschen']?.['fuellstand'] ?? []).map(o => ({
    key: o.key,
    label: o.label,
    tone: o.key === 'angebrochen' ? ('warning' as const) : o.key === 'leer' ? ('default' as const) : ('primary' as const),
  }));

  const tastedIds = useMemo(() => {
    const s = new Set<string>();
    for (const v of verkostungen) {
      const id = extractRecordId(v.fields.flasche);
      if (id) s.add(id);
    }
    return s;
  }, [verkostungen]);

  const active = flaschen.filter(f => lookupKey(f.fields.fuellstand) !== 'leer');
  const untasted = active.filter(f => !tastedIds.has(f.record_id));
  const opened = flaschen.filter(f => lookupKey(f.fields.fuellstand) === 'angebrochen');

  const rated = verkostungen.filter(v => typeof v.fields.bewertung === 'number');
  const avg = rated.length ? rated.reduce((s, v) => s + (v.fields.bewertung ?? 0), 0) / rated.length : null;
  const topTastings = [...verkostungen].sort((a, b) => (b.fields.bewertung ?? -1) - (a.fields.bewertung ?? -1));

  const cards: KanbanCard[] = (onlyUntasted ? flaschen.filter(f => !tastedIds.has(f.record_id)) : flaschen).map(f => ({
    id: f.record_id,
    column: lookupKey(f.fields.fuellstand) ?? '',
    title: f.fields.bezeichnung ?? '—',
    subtitle: [f.brennereiName, f.fields.alter_jahre ? tx`${f.fields.alter_jahre} Jahre` : null, f.fields.lagerort].filter(Boolean).join(' · '),
    tone: lookupKey(f.fields.fuellstand) === 'angebrochen' ? 'warning' : 'default',
  }));

  const chartRows: ChartRow<EnrichedFlaschen>[] = active.map(f => ({ id: `flasche:${f.record_id}`, data: f }));
  const wert = active.reduce((s, f) => s + (f.fields.kaufpreis ?? 0) * (f.fields.anzahl ?? 1), 0);

  const context = opened.length > 0
    ? tx`${gruss(clock)} Angebrochen: ${namen(opened.map(f => f.fields.bezeichnung ?? ''), 3)}.`
    : active.length > 0
      ? tx`${gruss(clock)} ${countOf('flaschen', active.length, appLabel('flaschen'))} warten im Regal.`
      : tx`${gruss(clock)} Nimm deine erste Flasche in die Sammlung auf.`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{tx('Whisky-Sammlung')}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
          <p className="text-xs text-muted-foreground">{format(clock, 'EEEE, d. MMMM yyyy', { locale: dateFnsLocale() })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => { window.location.hash = '/intents/flasche-aufnehmen'; }}>
            <IconPlus size={16} className="shrink-0" /> {tx('Flasche aufnehmen')}
          </Button>
          <Button variant="outline" onClick={() => { window.location.hash = '/intents/verkostung-erfassen'; }}>
            <IconGlassFull size={16} className="shrink-0" /> {tx('Verkostung erfassen')}
          </Button>
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Im Regal')}
              value={active.length}
              icon={<IconBottle size={18} className="text-muted-foreground" />}
            />
            <StatStripItem
              title={tx('Noch nicht verkostet')}
              value={untasted.length}
              tone={untasted.length > 0 ? 'primary' : 'default'}
              icon={<IconGlassFull size={18} className="text-muted-foreground" />}
              onClick={() => setOnlyUntasted(v => !v)}
              active={onlyUntasted}
            />
            <StatStripItem
              title={tx('Ø Bewertung')}
              value={avg === null ? tx('offen') : Math.round(avg * 10) / 10}
              icon={<IconStar size={18} className="text-muted-foreground" />}
            />
          </StatStrip>
        }
        primary={
          <KanbanWidget
            cards={cards}
            columns={columns}
            defaultCollapsed={['leer']}
            onCardClick={c => {
              const r = flaschen.find(f => f.record_id === c.id);
              if (r) crud.flaschen.openDetail(r);
            }}
            onAddCard={crud.flaschen.canWrite ? () => { window.location.hash = '/intents/flasche-aufnehmen'; } : undefined}
          >
            {onlyUntasted || notice ? (
              <p className="px-1 pb-2 text-xs text-muted-foreground">
                {onlyUntasted ? tx('Nur noch nicht verkostete Flaschen') : notice}
              </p>
            ) : null}
          </KanbanWidget>
        }
        aside={
          <>
            <WorkList
              title={tx('Beste Verkostungen')}
              icon={<IconStar size={16} />}
              items={topTastings.map(v => ({
                id: v.record_id,
                title: v.flascheName || '—',
                secondLine: (
                  <>
                    <span className="font-medium text-foreground">
                      {typeof v.fields.bewertung === 'number' ? tx`${v.fields.bewertung} Punkte` : tx('ohne Bewertung')}
                    </span>
                    <span className="text-muted-foreground"> · {formatDate(v.fields.verkostungsdatum)}</span>
                  </>
                ),
              }))}
              onItemClick={id => {
                const r = verkostungen.find(v => v.record_id === id);
                if (r) crud.verkostungen.openDetail(r);
              }}
              empty={{
                text: tx('Noch keine Verkostung erfasst'),
                action: { label: tx('Verkostung erfassen'), onClick: () => { window.location.hash = '/intents/verkostung-erfassen'; } },
              }}
            />
            <WorkList
              title={tx('Noch ungetestet')}
              icon={<IconGlassFull size={16} />}
              items={untasted.map(f => {
                const go = lookupKey(f.fields.fuellstand) === 'ungeoeffnet' ? flowActionFor('flaschen', 'fuellstand', f.record_id, 'angebrochen') : null;
                return {
                  id: f.record_id,
                  title: f.fields.bezeichnung ?? '—',
                  secondLine: <span className="text-muted-foreground">{f.fields.fuellstand?.label}{f.brennereiName ? ` · ${f.brennereiName}` : ''}</span>,
                  action: go ? { label: tx('Öffnen'), onClick: go } : undefined,
                };
              })}
              onItemClick={id => {
                const r = flaschen.find(f => f.record_id === id);
                if (r) crud.flaschen.openDetail(r);
              }}
              empty={{ text: tx('Alle Flaschen im Regal wurden verkostet') }}
            />
            <ChartWidget<EnrichedFlaschen>
              title={tx('Sammlungswert nach Whisky-Typ')}
              rows={chartRows}
              dimension={{ kind: 'category', accessor: r => r.data.fields.whisky_typ, label: tx('Whisky-Typ') }}
              measure={{
                aggregate: 'sum',
                label: tx('Sammlungswert'),
                value: r => (r.data.fields.kaufpreis ?? 0) * (r.data.fields.anzahl ?? 1),
                format: 'currency',
              }}
              footer={<>{tx`Gesamt aus Kaufpreisen: ${formatCurrency(wert)}`}</>}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
