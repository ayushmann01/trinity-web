import type { CertificationBenchmark } from '@/features/projects/types'
import type { ScorecardThreshold } from '@/features/scorecard/types'

export const CERTIFICATION_SCALE = 100

export const DEFAULT_SCORECARD_THRESHOLDS: ScorecardThreshold[] = [
  { id: 'certified', label: 'Certified', points: 25 },
  { id: 'silver', label: 'Silver', points: 50 },
  { id: 'gold', label: 'Gold', points: 75 },
  { id: 'platinum', label: 'Platinum', points: 90 },
]

/** Marker chips sit at each band's min_pts, sorted ascending. */
export function scorecardThresholdsFromBenchmarks(
  benchmarks: CertificationBenchmark[],
): ScorecardThreshold[] {
  return [...benchmarks]
    .filter((item) => Number.isFinite(item.minPts))
    .sort((left, right) => left.minPts - right.minPts || left.targetTitle.localeCompare(right.targetTitle))
    .map((item) => ({
      id: item.targetId,
      label: item.targetTitle,
      points: item.minPts,
    }))
}

/**
 * Certification scale for the progress bar. certification_data has no dedicated
 * total-points column; project/criteria `max_pts` is the *selected target*
 * ceiling. The catalog scale is the highest benchmark.max_pts on the chosen row.
 */
export function certificationScaleFromBenchmarks(
  benchmarks: CertificationBenchmark[],
): number | undefined {
  const maxes = benchmarks
    .map((item) => item.maxPts)
    .filter((value): value is number => Number.isFinite(value) && value > 0)
  if (maxes.length === 0) return undefined
  return Math.max(...maxes)
}

export type ThresholdMarkerLayout = ScorecardThreshold & {
  leftPercent: number
  lane: 0 | 1
  align: 'start' | 'center' | 'end'
}

const MIN_MARKER_GAP_PERCENT = 14

/** Stagger nearby chips so labels that would overlap sit on a second row. */
export function layoutThresholdMarkers(
  thresholds: ScorecardThreshold[],
  scale: number,
): ThresholdMarkerLayout[] {
  const safeScale = Math.max(scale, 1)
  const lastInLane: [number, number] = [-Infinity, -Infinity]

  return [...thresholds]
    .sort((left, right) => left.points - right.points || left.label.localeCompare(right.label))
    .map((tier) => {
      const leftPercent = Math.min(
        100,
        Math.max(0, Math.round((tier.points / safeScale) * 10000) / 100),
      )
      const gap0 = leftPercent - lastInLane[0]
      const gap1 = leftPercent - lastInLane[1]
      let lane: 0 | 1 = 0
      if (gap0 < MIN_MARKER_GAP_PERCENT && gap1 >= MIN_MARKER_GAP_PERCENT) lane = 1
      else if (gap0 < MIN_MARKER_GAP_PERCENT && gap1 < MIN_MARKER_GAP_PERCENT) {
        lane = gap1 >= gap0 ? 1 : 0
      }
      lastInLane[lane] = leftPercent
      const align: ThresholdMarkerLayout['align'] =
        leftPercent <= 8 ? 'start' : leftPercent >= 92 ? 'end' : 'center'
      return { ...tier, leftPercent, lane, align }
    })
}

const GRIHA_RATING_TO_THRESHOLD: Record<string, string> = {
  '1-star': 'certified',
  '1star': 'certified',
  certified: 'certified',
  '2-star': 'silver',
  '2star': 'silver',
  silver: 'silver',
  '3-star': 'silver',
  '3star': 'silver',
  '4-star': 'gold',
  '4star': 'gold',
  gold: 'gold',
  '5-star': 'platinum',
  '5star': 'platinum',
  platinum: 'platinum',
}

export function thresholdsForCertification(certificationId?: string): ScorecardThreshold[] {
  void certificationId
  return DEFAULT_SCORECARD_THRESHOLDS
}

export function activeThresholdId(
  targetRatingId?: string | null,
  certificationTarget?: string | null,
): string | null {
  const raw = (targetRatingId || certificationTarget || '').trim().toLowerCase()
  if (!raw) return null
  const key = raw.replace(/[\s_]+/g, '-')
  if (GRIHA_RATING_TO_THRESHOLD[key]) return GRIHA_RATING_TO_THRESHOLD[key]
  const compact = key.replace(/-/g, '')
  return GRIHA_RATING_TO_THRESHOLD[compact] ?? null
}

export function targetPointsForRating(
  targetRatingId?: string | null,
  fallbackMin?: number | null,
): number | null {
  const thresholdId = activeThresholdId(targetRatingId)
  const match = DEFAULT_SCORECARD_THRESHOLDS.find((item) => item.id === thresholdId)
  if (match) return match.points
  return fallbackMin ?? null
}
