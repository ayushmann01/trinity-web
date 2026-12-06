import type { BenchmarkChip, BenchmarkMatch } from '@/features/gem-calculator/types'

export function benchmarkMatches(match: BenchmarkMatch, percentage: number): boolean {
  if (!Number.isFinite(percentage)) return false
  if (match.minInclusive != null && percentage < match.minInclusive) return false
  if (match.minExclusive != null && percentage <= match.minExclusive) return false
  if (match.maxInclusive != null && percentage > match.maxInclusive) return false
  if (match.maxExclusive != null && percentage >= match.maxExclusive) return false
  return true
}

/**
 * Highlight the matching tier worth the most points.
 * Equal points keep the earlier chip so the reference order stays stable.
 */
export function activeBenchmarkId(benchmarks: BenchmarkChip[], percentage: number): string | null {
  let active: BenchmarkChip | null = null
  for (const benchmark of benchmarks) {
    if (!benchmarkMatches(benchmark.match, percentage)) continue
    if (!active || benchmark.points > active.points) active = benchmark
  }
  return active?.id ?? null
}
