import { describe, expect, it } from 'vitest'
import { formatPercentage } from '@/features/gem-calculator/lib/format'
import {
  landscapeAreaPercentage,
  parseArea,
  percentageForFields,
} from '@/features/gem-calculator/lib/percentage'
import { initialValues } from '@/features/gem-calculator/lib/values'
import { gemLandscapeWaterCredit } from '@/features/gem-calculator/mock/gemCalculatorMock'
import type { CalculatorField } from '@/features/gem-calculator/types'

const fields: CalculatorField[] = [
  { id: 'site', label: 'Total Site Area', value: '5000', role: 'siteArea' },
  { id: 'a', label: 'Landscape Area', value: '450', role: 'landscapeArea' },
  { id: 'b', label: 'Landscape Area', value: '450', role: 'landscapeArea' },
  { id: 'c', label: 'Landscape Area', value: '', role: 'landscapeArea' },
]

describe('landscapeAreaPercentage', () => {
  it('divides landscape area by total site area', () => {
    expect(landscapeAreaPercentage(600, 5000)).toBe(12)
    expect(landscapeAreaPercentage(450, 5000)).toBe(9)
    expect(formatPercentage(12)).toBe('12%')
  })

  it('returns 0 when site area is missing or not positive', () => {
    expect(landscapeAreaPercentage(450, 0)).toBe(0)
    expect(landscapeAreaPercentage(450, -10)).toBe(0)
    expect(parseArea('')).toBe(0)
    expect(parseArea('nope')).toBe(0)
  })

  it('sums every landscape area field against the site area field', () => {
    const values = {
      fields: { site: '5000', a: '450', b: '150', c: '' },
      rows: {},
    }
    expect(percentageForFields(fields, values)).toBe(12)
  })

  it('derives the reference inputs instead of storing a percentage', () => {
    const landscape = gemLandscapeWaterCredit.calculators[0]
    expect(landscape?.kind).toBe('landscape-area')
    if (landscape?.kind !== 'landscape-area') return
    const values = initialValues(gemLandscapeWaterCredit)
    // 450 + 450 + 450 = 1350; 1350 / 5000 = 27
    expect(percentageForFields(landscape.fields, values)).toBe(27)
  })
})
