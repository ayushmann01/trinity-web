import type { GemCalculatorSection } from '@/features/gem-calculator/types'

export type CalculatorResultMode = 'metric' | 'mock' | 'unavailable' | 'empty' | 'na'

export function calculatorResultMode(
  calculator: Pick<GemCalculatorSection, 'liveResult' | 'result'>,
): CalculatorResultMode {
  const live = calculator.liveResult
  const metric = calculator.result.metricPercent
  if (live?.status === 'OK' && typeof metric === 'number') return 'metric'
  if (live?.status === 'ERROR') return 'unavailable'
  if (live?.status === 'NOT_APPLICABLE') return 'na'
  if (typeof metric === 'number') return 'metric'
  if (live == null && metric === undefined) return 'mock'
  return 'empty'
}

export function resultPlaceholderMessage(mode: CalculatorResultMode, fallback?: string | null): string {
  if (mode === 'unavailable') return 'Calculation not available yet'
  if (mode === 'na') return fallback?.trim() || 'Not applicable for this typology'
  return 'Enter inputs to see the result'
}
