/** Local calendar date as YYYY-MM-DD (the practice log is keyed by the learner's own day). */
export const dayKey = (d: Date): string =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const today = (): string => dayKey(new Date());
