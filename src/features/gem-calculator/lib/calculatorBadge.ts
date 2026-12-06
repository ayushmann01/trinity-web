import type { CalculatorStatusDto } from '@/features/gem-calculator/api/types'

export type CalculatorBadge = {
  kind: 'not-started' | 'missing-inputs' | 'ready' | 'applied' | 'changed'
  label: string
}

export function calculatorBadgeForStatuses(
  statuses: CalculatorStatusDto[] | undefined,
): CalculatorBadge | null {
  if (!statuses || statuses.length === 0) return null
  if (statuses.some((row) => row.stale)) {
    return { kind: 'changed', label: 'Changed since applied' }
  }
  if (statuses.some((row) => row.applied_state === 'YES' || row.applied_state === 'MAYBE')) {
    return { kind: 'applied', label: 'Applied' }
  }
  if (statuses.some((row) => row.status === 'MISSING_INPUTS')) {
    return { kind: 'missing-inputs', label: 'Missing inputs' }
  }
  const readyPoints = statuses
    .filter((row) => row.status === 'OK' && (row.points ?? 0) > 0)
    .reduce((max, row) => Math.max(max, row.points ?? 0), 0)
  if (readyPoints > 0) {
    return { kind: 'ready', label: `${readyPoints} pts ready` }
  }
  if (statuses.every((row) => row.status == null)) {
    return { kind: 'not-started', label: 'Not started' }
  }
  return { kind: 'not-started', label: 'Not started' }
}

export function calculatorBadgesByCriteriaId(
  statuses: CalculatorStatusDto[] | undefined,
): Record<number, CalculatorBadge> {
  const grouped = new Map<number, CalculatorStatusDto[]>()
  for (const row of statuses ?? []) {
    const list = grouped.get(row.criteria_id) ?? []
    list.push(row)
    grouped.set(row.criteria_id, list)
  }
  const out: Record<number, CalculatorBadge> = {}
  for (const [id, list] of grouped) {
    const badge = calculatorBadgeForStatuses(list)
    if (badge) out[id] = badge
  }
  return out
}
