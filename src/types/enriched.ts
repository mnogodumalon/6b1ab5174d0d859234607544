import type { Flaschen, Verkostungen } from './app';

export type EnrichedFlaschen = Flaschen & {
  brennereiName: string;
};

export type EnrichedVerkostungen = Verkostungen & {
  flascheName: string;
};
