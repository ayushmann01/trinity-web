import { describe, expect, it } from 'vitest'
import {
  calculatorBadgeForStatuses,
  calculatorBadgesByCriteriaId,
} from '@/features/gem-calculator/lib/calculatorBadge'
import { calculatorStatusList } from '@/features/gem-calculator/mock/calculatorApiFixture'
import type { CalculatorStatusDto } from '@/features/gem-calculator/api/types'

function status(over: Partial<CalculatorStatusDto> & Pick<CalculatorStatusDto, 'calc_id'>): CalculatorStatusDto {
  return {
    criteria_id: 15502,
    status: null,
    points: null,
    max_points: 2,
    applied_state: null,
    stale: false,
    computed_at: null,
    ...over,
  }
}

describe('calculatorBadgeForStatuses', () => {
  it('returns null when there are no rows', () => {
    expect(calculatorBadgeForStatuses(undefined)).toBeNull()
    expect(calculatorBadgeForStatuses([])).toBeNull()
  })

  it('prefers changed-since-applied, then applied, then missing, then points ready', () => {
    expect(
      calculatorBadgeForStatuses([status({ calc_id: 'C-P06-01', stale: true, applied_state: 'YES' })]),
    ).toEqual({ kind: 'changed', label: 'Changed since applied' })
    expect(
      calculatorBadgeForStatuses([
        status({ calc_id: 'C-P06-01', status: 'OK', points: 1, applied_state: 'MAYBE' }),
      ]),
    ).toEqual({ kind: 'applied', label: 'Applied' })
    expect(
      calculatorBadgeForStatuses([
        status({ calc_id: 'C-P23-03', status: 'MISSING_INPUTS', points: 0 }),
      ]),
    ).toEqual({ kind: 'missing-inputs', label: 'Missing inputs' })
    expect(
      calculatorBadgeForStatuses([status({ calc_id: 'C-P06-01', status: 'OK', points: 2 })]),
    ).toEqual({ kind: 'ready', label: '2 pts ready' })
    expect(calculatorBadgeForStatuses([status({ calc_id: 'C-P25-01' })])).toEqual({
      kind: 'not-started',
      label: 'Not started',
    })
  })

  it('groups the GET status list by criteria id', () => {
    const badges = calculatorBadgesByCriteriaId(calculatorStatusList)
    expect(badges[15502]).toEqual({ kind: 'applied', label: 'Applied' })
    expect(badges[17248]).toEqual({ kind: 'missing-inputs', label: 'Missing inputs' })
    expect(badges[17402]).toEqual({ kind: 'not-started', label: 'Not started' })
  })
})
