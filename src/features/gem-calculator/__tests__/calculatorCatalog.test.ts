import { describe, expect, it } from 'vitest'
import {
  calculatorsForIds,
  creditFromCalculatorIds,
  normalizeCalcId,
  sectionForCalcId,
} from '@/features/gem-calculator/mock/calculatorCatalog'

describe('calculator id lookup', () => {
  it('normalises underscores to hyphens', () => {
    expect(normalizeCalcId(' C_P03_01 ')).toBe('C-P03-01')
    expect(normalizeCalcId('C-P09-01')).toBe('C-P09-01')
  })

  it('maps the known P6 calculators and falls back for unknown ids', () => {
    const landscape = sectionForCalcId('C-P09-01')
    expect(landscape.kind).toBe('landscape-area')
    expect(landscape.id).toBe('C-P09-01')
    expect(landscape.title).toBe('Landscape Area Calculator')

    const fromUnderscore = sectionForCalcId('C_P09_01')
    expect(fromUnderscore).toMatchObject({ id: 'C-P09-01', kind: 'landscape-area' })

    const rainwater = sectionForCalcId('C-P09-02')
    expect(rainwater.kind).toBe('fixtures')
    if (rainwater.kind === 'fixtures') {
      expect(rainwater.title).toBe('Rainwater Storage & Harvesting Calculator')
      expect(rainwater.percentageFromCalculatorId).toBe('C-P09-01')
    }

    const unknown = sectionForCalcId('C_P03_99')
    expect(unknown).toMatchObject({
      kind: 'landscape-area',
      id: 'C-P03-99',
      title: 'C-P03-99',
    })
  })

  it('builds one card per id and keeps the rainwater percentage on a sibling landscape card', () => {
    const sections = calculatorsForIds(['C-P09-01', 'C_P09_02', 'C-P09-01'])
    expect(sections.map((section) => section.id)).toEqual(['C-P09-01', 'C-P09-02'])

    const onlyRainwater = calculatorsForIds(['C-P09-02', 'C-UNKNOWN-01'])
    const rainwater = onlyRainwater[0]
    expect(rainwater?.kind).toBe('fixtures')
    if (rainwater?.kind === 'fixtures') {
      expect(rainwater.percentageFromCalculatorId).toBe('C-UNKNOWN-01')
    }
  })

  it('fills the credit header from the criterion and skips an empty id list', () => {
    expect(
      creditFromCalculatorIds({
        id: 'criterion-8',
        code: '8',
        title: 'Landscape Best Practices',
        pointsLabel: '3 pts',
        methodologyBody: 'Reduce irrigation demand.',
        calculatorIds: ['C-P09-01', 'C-P09-02'],
      }),
    ).toMatchObject({
      id: 'criterion-8',
      code: '8',
      title: 'Landscape Best Practices',
      pointsLabel: '3 pts',
      methodologyBody: 'Reduce irrigation demand.',
    })

    expect(
      creditFromCalculatorIds({
        id: 'criterion-1',
        code: '1',
        title: 'Empty',
        pointsLabel: '0 pts',
        calculatorIds: [' ', ''],
      }),
    ).toBeNull()
  })
})
