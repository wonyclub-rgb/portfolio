export function countBy<T>(
  items: T[],
  key: (item: T) => string | null | undefined,
): { name: string; value: number }[] {
  const map = new Map<string, number>();
  for (const item of items) {
    const k = key(item);
    if (!k) continue;
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function monthlySeries(
  items: { createdAt: Date }[],
  months: number,
): { month: string; count: number }[] {
  const now = new Date();
  const buckets: { month: string; count: number }[] = [];
  const index = new Map<string, number>();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    index.set(label, buckets.length);
    buckets.push({ month: label, count: 0 });
  }
  for (const item of items) {
    const label = item.createdAt.toISOString().slice(0, 7);
    const i = index.get(label);
    if (i !== undefined) buckets[i].count += 1;
  }
  return buckets;
}
