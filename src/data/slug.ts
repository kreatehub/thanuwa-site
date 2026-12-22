/** URL slug from a title (Latin letters and digits only; Sinhala titles fall back to "song"). */
export const slugify = (title: string) =>
  (
    title
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'song'
  ).slice(0, 40);

/** A slug that won't clash with existing ones: title + short random tail. */
export const uniqueSlug = (title: string) => `${slugify(title)}-${Math.random().toString(36).slice(2, 7)}`;
