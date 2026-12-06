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
    expect(normalizeCalcId('C-P06-01')).toBe('C-P06-01')
  })

  it('maps landscape to C-P06-01 and the fixtures table to C-P23-03', () => {
    const landscape = sectionForCalcId('C-P06-01')
    expect(landscape.kind).toBe('landscape-area')
    expect(landscape.id).toBe('C-P06-01')
    expect(landscape.title).toBe('Landscape area percentage')
    if (landscape.kind === 'landscape-area') {
      expect(landscape.fields.find((field) => field.id === 'site_area_m2')?.disabled).toBe(true)
    }

    const fromUnderscore = sectionForCalcId('C_P06_01')
    expect(fromUnderscore).toMatchObject({ id: 'C-P06-01', kind: 'landscape-area' })

    const fixtures = sectionForCalcId('C-P23-03')
    expect(fixtures.kind).toBe('fixtures')
    if (fixtures.kind === 'fixtures') {
      expect(fixtures.title).toBe('Lighting power density')
      expect(fixtures.rows[0]?.code).toBe('SP_01')
    }

    expect(sectionForCalcId('C-P09-01').title).toBe('C-P09-01')

    const unknown = sectionForCalcId('C_P03_99')
    expect(unknown).toMatchObject({
      kind: 'landscape-area',
      id: 'C-P03-99',
      title: 'C-P03-99',
    })
  })

  it('builds one card per id from the API fixtures', () => {
    const sections = calculatorsForIds(['C-P06-01', 'C_P23_03', 'C-P06-01'])
    expect(sections.map((section) => section.id)).toEqual(['C-P06-01', 'C-P23-03'])
  })

  it('fills the credit header from the criterion and skips an empty id list', () => {
    expect(
      creditFromCalculatorIds({
        id: 'criterion-8',
        code: '8',
        title: 'Landscape Best Practices',
        pointsLabel: '3 pts',
        methodologyBody: 'Reduce irrigation demand.',
        calculatorIds: ['C-P06-01'],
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
