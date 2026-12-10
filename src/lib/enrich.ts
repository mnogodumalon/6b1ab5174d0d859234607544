import type { EnrichedFlaschen, EnrichedVerkostungen } from '@/types/enriched';
import type { Brennereien, Flaschen, Verkostungen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface FlaschenMaps {
  brennereienMap: Map<string, Brennereien>;
}

export function enrichFlaschen(
  flaschen: Flaschen[],
  maps: FlaschenMaps
): EnrichedFlaschen[] {
  return flaschen.map(r => ({
    ...r,
    brennereiName: resolveDisplay(r.fields.brennerei, maps.brennereienMap, 'name'),
  }));
}

interface VerkostungenMaps {
  flaschenMap: Map<string, Flaschen>;
}

export function enrichVerkostungen(
  verkostungen: Verkostungen[],
  maps: VerkostungenMaps
): EnrichedVerkostungen[] {
  return verkostungen.map(r => ({
    ...r,
    flascheName: resolveDisplay(r.fields.flasche, maps.flaschenMap, 'bezeichnung'),
  }));
}
