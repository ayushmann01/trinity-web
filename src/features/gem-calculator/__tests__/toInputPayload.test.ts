import { describe, expect, it } from 'vitest'
import { mapCalculatorResponse } from '@/features/gem-calculator/lib/mapCalculatorResponse'
import { toInputPayload } from '@/features/gem-calculator/lib/toInputPayload'
import { initialValues } from '@/features/gem-calculator/lib/values'
import {
  fixturesCalculatorCredit,
  landscapeCalculatorCredit,
} from '@/features/gem-calculator/mock/calculatorApiFixture'

describe('toInputPayload', () => {
  it('sends typed values and skips profile fields', () => {
    const credit = mapCalculatorResponse(landscapeCalculatorCredit)
    if (!credit) throw new Error('expected credit')
    const values = initialValues(credit)
    values.fields.landscape_natural_m2 = '900'
    values.fields.site_area_m2 = '1'

    expect(toInputPayload(credit, values)).toEqual({
      values: [
        { var_key: 'landscape_natural_m2', row_index: 0, value: 900, unit: 'm2' },
      ],
    })
  })

  it('treats a blank string as a delete (null) and serializes table rows', () => {
    const credit = mapCalculatorResponse(fixturesCalculatorCredit)
    if (!credit) throw new Error('expected credit')
    const values = initialValues(credit)
    const firstRow = credit.calculators[0]
    if (firstRow?.kind !== 'fixtures') throw new Error('expected table')
    const lobbyId = firstRow.rows[1]!.id
    values.rows[lobbyId] = {
      title: 'Lobby west',
      cells: { space_area_m2: '', fixture_watts: '12', fixture_qty: '2' },
    }

    expect(toInputPayload(credit, values)).toEqual({
      values: [
        { var_key: 'space_area_m2', row_index: 0, value: 120, unit: 'm2' },
        { var_key: 'fixture_watts', row_index: 0, value: 18, unit: 'W' },
        { var_key: 'fixture_qty', row_index: 0, value: 24, unit: null },
        { var_key: 'space_area_m2', row_index: 1, value: null, unit: 'm2' },
        { var_key: 'fixture_watts', row_index: 1, value: 12, unit: 'W' },
        { var_key: 'fixture_qty', row_index: 1, value: 2, unit: null },
      ],
      row_titles: [
        { calc_id: 'C-P23-03', row_index: 0, title: '' },
        { calc_id: 'C-P23-03', row_index: 1, title: 'Lobby west' },
      ],
    })
  })

  it('does not send an untouched boolean default', () => {
    const credit = mapCalculatorResponse(landscapeCalculatorCredit)
    if (!credit) throw new Error('expected credit')
    const calculator = credit.calculators[0]
    if (calculator?.kind !== 'landscape-area') throw new Error('expected fields')
    calculator.fields.push({
      id: 'offsite_same_utility_area',
      label: 'Same utility area',
      value: '',
      role: 'other',
      dataType: 'boolean',
    })
    const values = initialValues(credit)
    expect(values.fields.offsite_same_utility_area).toBe('')
    const payload = toInputPayload(credit, values)
    expect(payload.values.some((item) => item.var_key === 'offsite_same_utility_area')).toBe(false)
  })

  it('emits remove_rows for every repeating column of a deleted row', () => {
    const credit = mapCalculatorResponse(fixturesCalculatorCredit)
    if (!credit) throw new Error('expected credit')
    const values = initialValues(credit)
    const payload = toInputPayload(credit, values, [{ calcId: 'C-P23-03', rowIndex: 2 }])
    expect(payload.remove_rows).toEqual([
      { var_key: 'space_area_m2', row_index: 2 },
      { var_key: 'fixture_watts', row_index: 2 },
      { var_key: 'fixture_qty', row_index: 2 },
    ])
  })
})
