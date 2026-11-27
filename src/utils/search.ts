// Strips accents so that "cordoba" also finds "Córdoba".
const normalize = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Client-side filter: true when any value contains the query. An empty query matches everything. */
export function matchesSearch(query: string, ...values: string[]): boolean {
  const needle = normalize(query.trim());
  return values.some((value) => normalize(value).includes(needle));
}
