import { persisted } from './storage';

export const ACCENTS = [
  { id: 'mango', colour: '#ffc93c' },
  { id: 'coral', colour: '#ff6b57' },
  { id: 'lagoon', colour: '#19c3a6' },
  { id: 'lotus', colour: '#ff7eb6' },
  { id: 'sky', colour: '#4da8ff' },
] as const;
export type Accent = (typeof ACCENTS)[number]['id'];

export const accent = persisted<Accent>('tz-accent', 'mango');
if (!ACCENTS.some((a) => a.id === accent.value)) accent.value = 'mango';

export const toursEnabled = persisted<boolean>('tz-tours', true);
export const toursSeen = persisted<Record<string, number>>('tz-seen', {});
