/**
 * N-Rank ranking logic helpers.
 *
 * Rank semantics: a LOWER rank number is better (rank 1 is the top result).
 * "순위권외" (out of ranking) means the product is beyond the trackable
 * threshold (default top 100) or could not be found.
 *
 * The status string drives the colored badge across the UI:
 *   상승(green) 하락(red) 유지(gray) 목표달성(blue) 신규진입 순위권외
 */

export const NRANK_REFERENCE_DATE = "2026-06-07";
export const DEFAULT_RANK_OUT_THRESHOLD = 100;

export function computeRankChange(
  currentRank: number | null,
  previousRank: number | null,
): number {
  if (currentRank === null || previousRank === null) return 0;
  // positive = improved (moved up toward rank 1)
  return previousRank - currentRank;
}

export function computeRankStatus(opts: {
  currentRank: number | null;
  previousRank: number | null;
  targetRank: number;
  rankOutThreshold?: number;
}): string {
  const { currentRank, previousRank, targetRank } = opts;
  const threshold = opts.rankOutThreshold ?? DEFAULT_RANK_OUT_THRESHOLD;
  if (currentRank === null || currentRank > threshold) return "순위권외";
  if (currentRank <= targetRank) return "목표달성";
  if (previousRank === null || previousRank > threshold) return "신규진입";
  if (currentRank < previousRank) return "상승";
  if (currentRank > previousRank) return "하락";
  return "유지";
}

export function isRanked(
  rank: number | null,
  rankOutThreshold = DEFAULT_RANK_OUT_THRESHOLD,
): rank is number {
  return rank !== null && rank <= rankOutThreshold;
}

export function dateMinusDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}
