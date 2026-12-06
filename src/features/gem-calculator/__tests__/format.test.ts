import { describe, expect, it } from 'vitest'
import {
  displayVariableTitle,
  formatUnitLabel,
  humanizeVarKey,
} from '@/features/gem-calculator/lib/format'
import { calculatorResultMode, resultPlaceholderMessage } from '@/features/gem-calculator/lib/resultMode'
import type { GemCalculatorSection } from '@/features/gem-calculator/types'

function section(
  over: Partial<GemCalculatorSection> & Pick<GemCalculatorSection, 'liveResult' | 'result'>,
): Pick<GemCalculatorSection, 'liveResult' | 'result'> {
  return over
}

describe('format helpers', () => {
  it('humanizes raw keys and keeps real titles', () => {
    expect(humanizeVarKey('surface_area_m2', 'm2')).toBe('Surface area (m²)')
    expect(displayVariableTitle('surface_area_m2', 'surface_area_m2', 'm2')).toBe('Surface area (m²)')
    expect(displayVariableTitle('Site area', 'site_area_m2', 'm2')).toBe('Site area')
    expect(formatUnitLabel('m2')).toBe('m²')
  })
})

describe('calculatorResultMode', () => {
  const emptyResult = { label: 'x', benchmarkTitle: 'Benchmark', benchmarks: [] }

  it('hides uncomputed and missing-input results', () => {
    expect(
      calculatorResultMode(section({ liveResult: null, result: { ...emptyResult, metricPercent: null } })),
    ).toBe('empty')
    expect(
      resultPlaceholderMessage(
        calculatorResultMode(
          section({
            liveResult: {
              status: 'MISSING_INPUTS',
              metricPercent: null,
              points: 0,
              activeBandId: null,
              missingInputs: ['x'],
              message: 'Missing inputs: x',
              inputHash: null,
              appliedState: null,
              appliedAt: null,
              stale: false,
              computedAt: null,
            },
            result: { ...emptyResult, metricPercent: null },
          }),
        ),
      ),
    ).toBe('Enter inputs to see the result')
  })

  it('uses a quiet note when the calc module is missing', () => {
    expect(
      resultPlaceholderMessage(
        calculatorResultMode(
          section({
            liveResult: {
              status: 'ERROR',
              metricPercent: null,
              points: 0,
              activeBandId: null,
              missingInputs: [],
              message: 'No TypeScript module registered for C-P09-01',
              inputHash: null,
              appliedState: null,
              appliedAt: null,
              stale: false,
              computedAt: null,
            },
            result: emptyResult,
          }),
        ),
      ),
    ).toBe('Calculation not available yet')
  })
})
