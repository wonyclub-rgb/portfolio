/**
 * Parse a route/query value as a positive integer id. Returns null when the
 * value is missing or not a valid positive integer.
 */
export function parseId(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}
