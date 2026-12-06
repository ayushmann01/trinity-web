import { describe, expect, it } from 'vitest'
import { activeBenchmarkId } from '@/features/gem-calculator/lib/benchmarks'
import { gemLandscapeWaterCredit } from '@/features/gem-calculator/mock/gemCalculatorMock'

function benchmarks(kind: 'landscape-area' | 'fixtures') {
  const calculator = gemLandscapeWaterCredit.calculators.find((item) => item.kind === kind)
  if (!calculator) throw new Error(`missing ${kind}`)
  return calculator.result.benchmarks
}

describe('activeBenchmarkId', () => {
  const landscape = benchmarks('landscape-area')
  const rainwater = benchmarks('fixtures')

  it('highlights >=10% · 1 pt at 12%, matching the landscape reference state', () => {
    expect(activeBenchmarkId(landscape, 12)).toBe('gte-10')
  })

  it('highlights the 2 pt tier once the percentage reaches 15', () => {
    expect(activeBenchmarkId(landscape, 15)).toBe('gte-15')
    expect(activeBenchmarkId(landscape, 27)).toBe('gte-15')
  })

  it('highlights 10% - 20% · 2 pts for rainwater at 12%', () => {
    expect(activeBenchmarkId(rainwater, 12)).toBe('band-10-20')
  })

  it('falls through to the open >10% tier when rainwater is above 20%', () => {
    expect(activeBenchmarkId(rainwater, 27)).toBe('gt-10-a')
  })

  it('selects nothing below every threshold', () => {
    expect(activeBenchmarkId(landscape, 9)).toBeNull()
    expect(activeBenchmarkId(rainwater, 9)).toBeNull()
  })
})
