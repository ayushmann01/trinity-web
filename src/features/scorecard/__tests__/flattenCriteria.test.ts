import { describe, expect, it } from 'vitest'
import { recordFromNode } from '@/features/scorecard/lib/flattenCriteria'

describe('recordFromNode calculator_id', () => {
  it('keeps a non-empty calculator_id text array', () => {
    expect(recordFromNode({ id: 1, calculator_id: ['C-P09-01'] }).calculator_id).toEqual(['C-P09-01'])
  })

  it('treats null, empty arrays, and blank strings as no calculator', () => {
    expect(recordFromNode({ id: 1, calculator_id: null }).calculator_id).toBeNull()
    expect(recordFromNode({ id: 1, calculator_id: [] }).calculator_id).toBeNull()
    expect(recordFromNode({ id: 1, calculator_id: ['', ' '] }).calculator_id).toBeNull()
    expect(recordFromNode({ id: 1 }).calculator_id).toBeNull()
  })

  it('reads calculator_ids, a lone string, or nested calculator / criteria_data', () => {
    expect(recordFromNode({ id: 1, calculator_ids: ['C-G01-01'] }).calculator_id).toEqual(['C-G01-01'])
    expect(recordFromNode({ id: 1, calculator_id: 'C-P01-01' as unknown as string[] }).calculator_id).toEqual([
      'C-P01-01',
    ])
    expect(recordFromNode({ id: 1, calculator: { id: 'C-NEST-01' } }).calculator_id).toEqual(['C-NEST-01'])
    expect(
      recordFromNode({ id: 1, criteria_data: { calculator_id: ['C-DATA-01'] } }).calculator_id,
    ).toEqual(['C-DATA-01'])
  })
})

describe('recordFromNode references', () => {
  it('keeps a URL and drops null, empty string, or empty arrays', () => {
    expect(recordFromNode({ id: 1, references: 'https://www.grihaindia.org' }).references).toBe(
      'https://www.grihaindia.org',
    )
    expect(recordFromNode({ id: 1, references: null }).references).toBeNull()
    expect(recordFromNode({ id: 1, references: '  ' }).references).toBeNull()
    expect(recordFromNode({ id: 1, references: [] as unknown as string }).references).toBeNull()
  })

  it('joins a non-empty references array', () => {
    expect(
      recordFromNode({ id: 1, references: ['https://a.example', 'https://b.example'] as unknown as string })
        .references,
    ).toBe('https://a.example\nhttps://b.example')
  })
})

describe('recordFromNode rules', () => {
  it('keeps numeric and target_pt count-tier maps', () => {
    expect(recordFromNode({ id: 1, rules: { '3': 1 } }).rules).toEqual({ '3': 1 })
    expect(recordFromNode({ id: 1, rules: { target_pt_2: 4, target_pt_3: 6 } }).rules).toEqual({
      target_pt_2: 4,
      target_pt_3: 6,
    })
  })

  it('keeps live min_selections / max_selections maps used by P12 id 16105', () => {
    expect(
      recordFromNode({ id: 16105, rules: { min_selections: 3, max_selections: 4 } }).rules,
    ).toEqual({ min_selections: 3, max_selections: 4 })
  })

  it('flattens array {count, points} tiers used by some catalog rows', () => {
    expect(
      recordFromNode({
        id: 16105,
        rules: [
          { count: 3, points: 1 },
        ] as unknown as Record<string, number>,
      }).rules,
    ).toEqual({ '3': 1 })
    expect(
      recordFromNode({
        id: 1,
        rules: [
          { count: 4, points: 2 },
          { count: 6, points: 3 },
        ] as unknown as Record<string, number>,
      }).rules,
    ).toEqual({ '4': 2, '6': 3 })
  })
})
