/**
 * Derives up to 2 initials from a person's name, skipping common titles
 * (Dr., Mr., Mrs., Ms., Prof.) so "Dr. Sarah Mitchell" yields "SM" rather
 * than "DS".
 */
export function getInitials(name: string): string {
  const titles = new Set(['dr', 'dr.', 'mr', 'mr.', 'mrs', 'mrs.', 'ms', 'ms.', 'prof', 'prof.']);
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => !titles.has(w.toLowerCase()));
  return words
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}
