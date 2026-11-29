// Connectors are skipped: "Municipalidad de Rosario" reads as MR.
const SKIPPED = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y']);

/** Up to two initials from the first meaningful words of a name. */
export function initials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  const meaningful = words.filter((word) => !SKIPPED.has(word.toLowerCase()));
  const letters = (meaningful.length > 0 ? meaningful : words)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('');
  return letters.toUpperCase() || '?';
}
