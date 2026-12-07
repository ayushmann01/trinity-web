import { describe, expect, it } from 'vitest'
import {
  applyPreviewResults,
  fixtureRowCode,
  formatAttributionDate,
  mapCalculatorResponse,
  valueToInputString,
} from '@/features/gem-calculator/lib/mapCalculatorResponse'
import {
  chainedCalculatorCredit,
  fixturesCalculatorCredit,
  landscapeCalculatorCredit,
  landscapeCalculatorCreditComputed,
  landscapePreviewResponse,
  p9EmptyCalculatorCredit,
} from '@/features/gem-calculator/mock/calculatorApiFixture'

describe('mapCalculatorResponse', () => {
  it('maps the landscape GET contract onto GemCredit field cards', () => {
    const credit = mapCalculatorResponse(landscapeCalculatorCredit)
    expect(credit).toMatchObject({
      id: '15502',
      code: 'P6',
      title: 'Landscape area',
      pointsLabel: '2 pts',
      methodologyTitle: 'Calculations & methodology',
    })
    expect(credit?.calculators).toHaveLength(1)
    const calculator = credit?.calculators[0]
    expect(calculator).toMatchObject({
      kind: 'landscape-area',
      id: 'C-P06-01',
      title: 'Landscape area percentage',
      readOnly: false,
      dependsOn: [],
      liveResult: null,
    })
    if (calculator?.kind !== 'landscape-area') throw new Error('expected fields layout')
    expect(calculator.fields.map((field) => field.id)).toEqual([
      'landscape_natural_m2',
      'site_area_m2',
      'project_type',
    ])
    const site = calculator.fields.find((field) => field.id === 'site_area_m2')
    expect(site).toMatchObject({
      label: 'Site area',
      value: '5000',
      disabled: true,
      source: 'PROFILE',
      info: 'Comes from the project profile',
      role: 'other',
      attribution: { name: 'Abdus Samad', dateLabel: '12 Sep' },
    })
    expect(calculator.fields.find((field) => field.id === 'landscape_natural_m2')).toMatchObject({
      value: '450',
      disabled: false,
      source: 'USER',
    })
    expect(calculator.fields.find((field) => field.id === 'project_type')).toMatchObject({
      value: 'RESIDENTIAL',
      disabled: true,
      source: 'PROFILE',
    })
    expect(calculator.result.metricPercent).toBeNull()
    expect(calculator.result.benchmarks.map((band) => band.id)).toEqual(['b1', 'b2'])
  })

  it('keeps result null when the calc has never been computed', () => {
    const credit = mapCalculatorResponse(landscapeCalculatorCredit)
    expect(credit?.calculators[0]?.liveResult).toBeNull()
    expect(credit?.calculators[0]?.result.notice).toBeUndefined()
  })

  it('maps a stored result metric and band chips', () => {
    const credit = mapCalculatorResponse(landscapeCalculatorCreditComputed)
    const calculator = credit?.calculators[0]
    expect(calculator?.result.metricPercent).toBe(9)
    expect(calculator?.result.activeBandId).toBeNull()
    expect(calculator?.liveResult).toMatchObject({
      status: 'OK',
      points: 0,
      inputHash: '9f2c',
    })
  })

  it('maps repeating variables as a fixtures table with SP_01 titles from row_index', () => {
    const credit = mapCalculatorResponse(fixturesCalculatorCredit)
    const calculator = credit?.calculators[0]
    expect(calculator).toMatchObject({
      kind: 'fixtures',
      id: 'C-P23-03',
      result: { compact: true },
    })
    if (calculator?.kind !== 'fixtures') throw new Error('expected table layout')
    expect(calculator.columns.map((column) => column.id)).toEqual([
      'space_area_m2',
      'fixture_watts',
      'fixture_qty',
    ])
    expect(calculator.rows[0]).toMatchObject({
      id: 'C-P23-03-row-0',
      code: 'SP_01',
      title: '',
      rowIndex: 0,
      cells: {
        space_area_m2: { value: '120' },
        fixture_watts: { value: '18' },
        fixture_qty: { value: '24' },
      },
    })
    expect(calculator.rows[1]).toMatchObject({ code: 'SP_02', title: '' })
    expect(calculator.result.notice).toBeUndefined()
  })

  it('renders chained calcs in order without a missing-inputs banner', () => {
    const credit = mapCalculatorResponse(chainedCalculatorCredit)
    expect(credit?.calculators.map((item) => item.id)).toEqual(['C-P09-02', 'C-P09-03'])
    expect(credit?.calculators[0]).toMatchObject({
      readOnly: false,
      dependsOn: [],
      liveResult: { status: 'OK' },
    })
    expect(credit?.calculators[1]).toMatchObject({
      id: 'C-P09-03',
      dependsOn: ['C-P09-02'],
      liveResult: { status: 'MISSING_INPUTS' },
      result: { notice: undefined },
    })
    const first = credit?.calculators[0]
    if (first?.kind !== 'landscape-area') throw new Error('expected fields')
    expect(first.fields[0]?.disabled).toBe(false)
  })

  it('unwraps a { data } envelope the same way as the scorecard mapper', () => {
    const credit = mapCalculatorResponse({ data: landscapeCalculatorCredit })
    expect(credit?.id).toBe('15502')
    expect(mapCalculatorResponse(null)).toBeNull()
    expect(mapCalculatorResponse({})).toBeNull()
  })

  it('applies a preview result onto the mapped credit', () => {
    const credit = mapCalculatorResponse(landscapeCalculatorCredit)
    if (!credit) throw new Error('expected credit')
    const previewed = applyPreviewResults(credit, landscapePreviewResponse.results, 'Not saved')
    expect(previewed.calculators[0]?.result).toMatchObject({
      metricPercent: 18,
      activeBandId: 'b2',
      statusLabel: 'Not saved',
    })
    expect(previewed.calculators[0]?.liveResult?.points).toBe(2)
  })
})

describe('value helpers', () => {
  it('stringifies JSON values and formats UTC dates like the mock attribution', () => {
    expect(valueToInputString(450)).toBe('450')
    expect(valueToInputString(true)).toBe('true')
    expect(valueToInputString(null)).toBe('')
    expect(formatAttributionDate('2026-09-12T06:30:00Z')).toBe('12 Sep')
    expect(fixtureRowCode(0)).toBe('SP_01')
    expect(fixtureRowCode(11)).toBe('SP_12')
  })
})

describe('empty P9 mapping', () => {
  it('humanizes a raw var_key, seeds one empty table row, and drops missing-input notices', () => {
    const credit = mapCalculatorResponse(p9EmptyCalculatorCredit)
    const rainfall = credit?.calculators[0]
    const runoff = credit?.calculators[1]
    if (rainfall?.kind !== 'fixtures') throw new Error('expected table')
    if (runoff?.kind !== 'landscape-area') throw new Error('expected fields')
    expect(rainfall.rows).toHaveLength(1)
    expect(rainfall.rows[0]).toMatchObject({ code: 'SP_01', title: '' })
    expect(runoff.fields[0]).toMatchObject({
      id: 'surface_area_m2',
      label: 'Surface area (m²)',
      value: '',
    })
    expect(rainfall.result.notice).toBeUndefined()
    expect(rainfall.liveResult?.status).toBe('ERROR')
  })
})
