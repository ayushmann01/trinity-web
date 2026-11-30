import { describe, expect, it } from 'vitest'
import { materializeCatalog } from '@/features/scorecard/lib/catalogFactory'
import {
  applicableCriteria,
  buildScorecard,
  countThresholds,
  normalizeCountRules,
  selectionError,
} from '@/features/scorecard/lib/criteriaTree'
import { toggleAttemptState } from '@/features/scorecard/lib/toggleSelection'
import { flattenCriteriaTree } from '@/features/scorecard/lib/flattenCriteria'
import { GRIHA_DESIGN_RECORDS } from '@/features/scorecard/data/grihaDesignCatalog'
import originalScorecard from '@/features/scorecard/data/trinityOriginalScorecard.json'

function score(
  rows: ReturnType<typeof materializeCatalog>,
  yes: number[] = [],
  maybe: number[] = [],
) {
  return buildScorecard({
    rows,
    projectTypology: null,
    attemptedYesIds: yes,
    maybeIds: maybe,
    targetMinPts: 25,
    targetMaxPts: 100,
  })
}

describe('criteriaTree scoring', () => {
  it('sums ROOT children and caps at parent.max_points', () => {
    const rows = materializeCatalog([
      {
        id: 1,
        criteria_id: '1',
        title: 'Root',
        max_points: 5,
        criteria_state: 'ROOT',
        children: [
          {
            id: 2,
            title: 'A',
            max_points: 4,
            criteria_state: 'NODE',
            criteria_status: 'BINARY',
          },
          {
            id: 3,
            title: 'B',
            max_points: 4,
            criteria_state: 'NODE',
            criteria_status: 'BINARY',
          },
        ],
      },
    ])

    const result = score(rows, [2, 3])
    expect(result.criteria[0]?.points_attempted).toBe(5)
    expect(result.summary.points_attempted).toBe(5)
  })

  it('scores BRANCH as the selected child only and switches alternatives in the UI', () => {
    const rows = materializeCatalog([
      {
        id: 10,
        title: 'Branch',
        max_points: 6,
        criteria_state: 'BRANCH',
        children: [
          {
            id: 11,
            title: 'Two',
            max_points: 2,
            criteria_state: 'NODE',
            criteria_status: 'BINARY',
          },
          {
            id: 12,
            title: 'Four',
            max_points: 4,
            criteria_state: 'NODE',
            criteria_status: 'BINARY',
          },
          {
            id: 13,
            title: 'Six',
            max_points: 6,
            criteria_state: 'NODE',
            criteria_status: 'BINARY',
          },
        ],
      },
    ])

    expect(score(rows, [12]).criteria[0]?.points_attempted).toBe(4)
    expect(selectionError(rows, [11, 12])).toMatch(/Select only one option/)
    expect(selectionError(rows, [], [11, 12])).toMatch(/Select only one option/)

    const switched = toggleAttemptState(rows, [11], [], 12, 'YES')
    expect(switched.attemptedIds).toEqual([12])
    expect(selectionError(rows, switched.attemptedIds)).toBeNull()
    expect(score(rows, switched.attemptedIds).criteria[0]?.points_attempted).toBe(4)

    const yesThenMaybe = toggleAttemptState(rows, [11], [], 12, 'MAYBE')
    expect(yesThenMaybe.attemptedIds).toEqual([11])
    expect(yesThenMaybe.maybeIds).toEqual([12])
    expect(selectionError(rows, yesThenMaybe.attemptedIds, yesThenMaybe.maybeIds)).toBeNull()
    const yesMaybeScore = score(rows, yesThenMaybe.attemptedIds, yesThenMaybe.maybeIds)
    expect(yesMaybeScore.criteria[0]?.points_attempted).toBe(2)
    expect(yesMaybeScore.criteria[0]?.points_maybe).toBe(2)

    const yesClearsSiblingYes = toggleAttemptState(rows, [11], [12], 13, 'YES')
    expect(yesClearsSiblingYes.attemptedIds).toEqual([13])
    expect(yesClearsSiblingYes.maybeIds).toEqual([12])

    const maybeClearsSiblingMaybe = toggleAttemptState(rows, [11], [12], 13, 'MAYBE')
    expect(maybeClearsSiblingMaybe.attemptedIds).toEqual([11])
    expect(maybeClearsSiblingMaybe.maybeIds).toEqual([13])

    const toggledOff = toggleAttemptState(rows, [11], [12], 11, 'NO')
    expect(toggledOff.attemptedIds).toEqual([])
    expect(toggledOff.maybeIds).toEqual([12])
  })

  it('normalizes count-tier rules from numeric keys, target_pt_*, and {count, points} arrays', () => {
    expect(normalizeCountRules({ '3': 1 })).toEqual({ '3': 1 })
    expect(normalizeCountRules({ target_pt_1: 3 })).toEqual({ target_pt_1: 3 })
    expect(normalizeCountRules({ target_pt_2: 4, target_pt_3: 6 })).toEqual({
      target_pt_2: 4,
      target_pt_3: 6,
    })
    expect(normalizeCountRules([{ count: 3, points: 1 }])).toEqual({ '3': 1 })
    expect(
      normalizeCountRules([
        { count: 4, points: 2 },
        { count: 6, points: 3 },
      ]),
    ).toEqual({ '4': 2, '6': 3 })

    expect(countThresholds({ '3': 1 })).toEqual([{ count: 3, points: 1 }])
    expect(countThresholds({ target_pt_1: 3 })).toEqual([{ count: 3, points: 1 }])
    expect(countThresholds({ target_pt_2: 4, target_pt_3: 6 })).toEqual([
      { count: 4, points: 2 },
      { count: 6, points: 3 },
    ])
    expect(normalizeCountRules({ min_selections: 3, max_selections: 4 })).toEqual({
      min_selections: 3,
      max_selections: 4,
    })
    expect(countThresholds({ min_selections: 3, max_selections: 4 })).toEqual([])
    expect(countThresholds({ min_selections: 3, max_selections: 4 }, 1)).toEqual([
      { count: 3, points: 1 },
    ])
  })

  it('scores P12 irrigation: 1 point for any three strategies, 0 for two (rules { "3": 1 })', () => {
    const rows = materializeCatalog([
      {
        id: 16100,
        criteria_id: 'P12',
        title: 'Water efficient irrigation',
        max_points: 1,
        criteria_state: 'ROOT',
        children: [
          {
            id: 16105,
            criteria_id: 'P12',
            title: 'Use water efficient irrigation systems such as: (1 point for any three strategies)',
            max_points: 1,
            criteria_state: 'SUB_ROOT',
            rules: { '3': 1 },
            children: [
              { id: 16106, title: 'Sprinklers', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
              { id: 16107, title: 'Drip irrigation', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
              {
                id: 16108,
                title: 'Time base controller',
                max_points: 1,
                criteria_state: 'SUB_NODE',
                criteria_status: 'BINARY',
              },
              { id: 16109, title: 'Moisture sensor', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
            ],
          },
        ],
      },
    ])

    const three = score(rows, [16106, 16107, 16108])
    const parent = three.criteria[0]?.children.find((node) => node.id === 16105)
    expect(parent).toMatchObject({ points_attempted: 1, points_maybe: 0, max_points: 1 })
    expect(parent?.children.map((child) => child.points_attempted)).toEqual([0, 0, 0, 0])
    expect(three.summary.points_attempted).toBe(1)

    const two = score(rows, [16106, 16107])
    expect(two.criteria[0]?.children.find((node) => node.id === 16105)?.points_attempted).toBe(0)
    expect(two.summary.points_attempted).toBe(0)

    const targetPtShape = materializeCatalog([
      {
        id: 16105,
        title: 'Irrigation',
        max_points: 1,
        criteria_state: 'SUB_ROOT',
        rules: { target_pt_1: 3 },
        children: [
          { id: 16106, title: 'A', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
          { id: 16107, title: 'B', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
          { id: 16108, title: 'C', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
          { id: 16109, title: 'D', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
        ],
      },
    ])
    expect(score(targetPtShape, [16106, 16107, 16108]).criteria[0]?.points_attempted).toBe(1)
    expect(score(targetPtShape, [16106, 16107]).criteria[0]?.points_attempted).toBe(0)
    expect(selectionError(rows, [16106, 16107, 16108])).toBeNull()
  })

  it('scores P12 irrigation from live min_selections/max_selections rules (id 16105)', () => {
    const rows = materializeCatalog([
      {
        id: 16105,
        criteria_id: 'P12',
        title: 'Use water efficient irrigation systems such as: (1 point for any three strategies)',
        max_points: 1,
        criteria_state: 'SUB_ROOT',
        rules: { min_selections: 3, max_selections: 4 },
        children: [
          { id: 16106, title: 'Sprinklers', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
          { id: 16107, title: 'Drip irrigation', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
          {
            id: 16108,
            title: 'Time base controller',
            max_points: 1,
            criteria_state: 'SUB_NODE',
            criteria_status: 'BINARY',
          },
          { id: 16109, title: 'Moisture sensor', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
        ],
      },
    ])

    const two = score(rows, [16106, 16107])
    expect(two.criteria[0]).toMatchObject({ points_attempted: 0, points_maybe: 0, max_points: 1 })
    expect(two.summary.points_attempted).toBe(0)

    const three = score(rows, [16106, 16107, 16108])
    expect(three.criteria[0]).toMatchObject({ points_attempted: 1, points_maybe: 0, max_points: 1 })
    expect(three.criteria[0]?.children.map((child) => child.points_attempted)).toEqual([0, 0, 0, 0])
    expect(three.summary.points_attempted).toBe(1)

    const four = score(rows, [16106, 16107, 16108, 16109])
    expect(four.criteria[0]?.points_attempted).toBe(1)
    expect(four.summary.points_attempted).toBe(1)

    const twoYesOneMaybe = score(rows, [16106, 16107], [16108])
    expect(twoYesOneMaybe.criteria[0]).toMatchObject({ points_attempted: 0, points_maybe: 1 })

    expect(selectionError(rows, [16106, 16107, 16108, 16109])).toBeNull()

    const asNode = materializeCatalog([
      {
        id: 16105,
        title: 'Irrigation',
        max_points: 1,
        criteria_state: 'NODE',
        rules: { min_selections: 3, max_selections: 4 },
        children: [
          { id: 16106, title: 'A', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
          { id: 16107, title: 'B', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
          { id: 16108, title: 'C', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
          { id: 16109, title: 'D', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
        ],
      },
    ])
    expect(score(asNode, [16106, 16107]).criteria[0]?.points_attempted).toBe(0)
    expect(score(asNode, [16106, 16107, 16108]).criteria[0]?.points_attempted).toBe(1)
    expect(score(asNode, [16106, 16107, 16108, 16109]).criteria[0]?.points_attempted).toBe(1)
  })

  it('scores P13 energy meters: 2 points for four, 3 for six, 0 below (both rule encodings)', () => {
    const children = [
      { id: 6331, title: 'Tenant level', max_points: 0, criteria_state: 'SUB_NODE' as const, criteria_status: 'BINARY' },
      {
        id: 6332,
        title: 'Interior common area lighting',
        max_points: 0,
        criteria_state: 'SUB_NODE' as const,
        criteria_status: 'BINARY',
      },
      {
        id: 6333,
        title: 'Interior common AC',
        max_points: 0,
        criteria_state: 'SUB_NODE' as const,
        criteria_status: 'BINARY',
      },
      {
        id: 6334,
        title: 'Separate meters for lighting/HVAC',
        max_points: 0,
        criteria_state: 'SUB_NODE' as const,
        criteria_status: 'BINARY',
      },
      { id: 6335, title: 'Exterior lighting', max_points: 0, criteria_state: 'SUB_NODE' as const, criteria_status: 'BINARY' },
      {
        id: 6336,
        title: 'Onsite renewable',
        max_points: 0,
        criteria_state: 'SUB_NODE' as const,
        criteria_status: 'BINARY',
      },
    ]

    const numeric = materializeCatalog([
      {
        id: 6330,
        criteria_id: 'P13',
        title: 'Provide following energy meters: (2 points for four meters, 3 points for six meters)',
        max_points: 3,
        criteria_state: 'NODE',
        rules: { '4': 2, '6': 3 },
        children,
      },
    ])
    expect(score(numeric, [6331, 6332, 6333]).criteria[0]?.points_attempted).toBe(0)
    expect(score(numeric, [6331, 6332, 6333, 6334]).criteria[0]).toMatchObject({
      points_attempted: 2,
      max_points: 3,
    })
    expect(score(numeric, [6331, 6332, 6333, 6334, 6335, 6336]).criteria[0]?.points_attempted).toBe(3)
    expect(score(numeric, [6331, 6332, 6333, 6334]).summary.points_attempted).toBe(2)

    const targetPt = materializeCatalog([
      {
        id: 6330,
        criteria_id: 'P13',
        title: 'Energy meters',
        max_points: 3,
        criteria_state: 'SUB_ROOT',
        rules: { target_pt_2: 4, target_pt_3: 6 },
        children,
      },
    ])
    expect(score(targetPt, [6331, 6332, 6333]).criteria[0]?.points_attempted).toBe(0)
    expect(score(targetPt, [6331, 6332, 6333, 6334]).criteria[0]?.points_attempted).toBe(2)
    expect(score(targetPt, [6331, 6332, 6333, 6334, 6335, 6336]).criteria[0]?.points_attempted).toBe(3)

    const twoYesTwoMaybe = score(targetPt, [6331, 6332], [6333, 6334])
    expect(twoYesTwoMaybe.criteria[0]).toMatchObject({ points_attempted: 0, points_maybe: 2 })
  })

  it('scores SUB_ROOT by selection count thresholds including maybe remainder', () => {
    const rows = materializeCatalog([
      {
        id: 20,
        title: 'Meters',
        max_points: 3,
        criteria_state: 'SUB_ROOT',
        rules: { target_pt_1: 2, target_pt_2: 3 },
        children: [
          { id: 21, title: 'A', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
          { id: 22, title: 'B', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
          { id: 23, title: 'C', max_points: 1, criteria_state: 'SUB_NODE', criteria_status: 'BINARY' },
        ],
      },
    ])

    const twoYes = score(rows, [21, 22])
    expect(twoYes.criteria[0]?.points_attempted).toBe(1)

    const twoYesOneMaybe = score(rows, [21, 22], [23])
    expect(twoYesOneMaybe.criteria[0]?.points_attempted).toBe(1)
    expect(twoYesOneMaybe.criteria[0]?.points_maybe).toBe(1)
  })

  it('auto-attempts mandatory leaves unless they sit in an unchosen BRANCH alternative', () => {
    const rows = materializeCatalog([
      {
        id: 30,
        title: 'Choice',
        max_points: 2,
        criteria_state: 'BRANCH',
        children: [
          {
            id: 31,
            title: 'Alt A',
            max_points: 2,
            criteria_state: 'ROOT',
            children: [
              {
                id: 32,
                title: 'Must A',
                max_points: 2,
                criteria_state: 'NODE',
                criteria_status: 'MANDATORY',
              },
            ],
          },
          {
            id: 33,
            title: 'Alt B',
            max_points: 1,
            criteria_state: 'ROOT',
            children: [
              {
                id: 34,
                title: 'Must B',
                max_points: 1,
                criteria_state: 'NODE',
                criteria_status: 'MANDATORY',
              },
            ],
          },
        ],
      },
    ])

    const untouched = score(rows)
    expect(untouched.criteria[0]?.points_attempted).toBe(0)

    const choseA = toggleAttemptState(rows, [], [], 32, 'YES')
    // mandatory leaf is not user-selectable
    expect(choseA.attemptedIds).toEqual([])

    const choseAlt = toggleAttemptState(rows, [], [], 33, 'NO')
    expect(choseAlt.attemptedIds).toEqual([])

    const withSelectable = materializeCatalog([
      {
        id: 40,
        title: 'Choice',
        max_points: 2,
        criteria_state: 'BRANCH',
        children: [
          {
            id: 41,
            title: 'Alt A',
            max_points: 2,
            criteria_state: 'NODE',
            criteria_status: 'BINARY',
          },
          {
            id: 42,
            title: 'Alt B',
            max_points: 1,
            criteria_state: 'NODE',
            criteria_status: 'BINARY',
          },
        ],
      },
    ])
    const picked = toggleAttemptState(withSelectable, [], [], 41, 'MAYBE')
    expect(picked.maybeIds).toEqual([41])
    expect(score(withSelectable, [], picked.maybeIds).criteria[0]?.points_maybe).toBe(2)
  })

  it('filters the original GRIHA payload by typology and still builds a tree', () => {
    const rows = applicableCriteria(
      flattenCriteriaTree(
        (originalScorecard as unknown as { criteria?: Parameters<typeof flattenCriteriaTree>[0] })
          .criteria,
      ),
      'OFFICE',
    )
    expect(rows.length).toBeGreaterThan(10)
    const result = score(rows)
    expect(result.criteria.length).toBeGreaterThan(0)
    expect(result.summary.points_available).toBeGreaterThan(0)
  })

  it('counts BRANCH stretch Maybe as remaining points above Yes', () => {
    const parking = (result: ReturnType<typeof score>) => {
      const root = result.criteria.find((node) => node.id === 6400)
      const band = root?.children.find((node) => node.id === 6401)
      return { root, band }
    }

    const both = score(GRIHA_DESIGN_RECORDS, [6402], [6403])
    expect(parking(both).band).toMatchObject({
      points_attempted: 2,
      points_maybe: 2,
      max_points: 4,
    })
    expect(parking(both).root).toMatchObject({
      points_attempted: 2,
      points_maybe: 2,
      max_points: 4,
    })

    const yesOnly = score(GRIHA_DESIGN_RECORDS, [6402], [])
    expect(parking(yesOnly).band).toMatchObject({ points_attempted: 2, points_maybe: 0 })

    const maybeOnly = score(GRIHA_DESIGN_RECORDS, [], [6403])
    expect(parking(maybeOnly).band).toMatchObject({ points_attempted: 0, points_maybe: 4 })
  })

  it('scores the design catalog energy meters with 2 points for 4 yes selections', () => {
    const meterChildren = [6311, 6312, 6313, 6314]
    const result = score(GRIHA_DESIGN_RECORDS, meterChildren)
    const meters = result.criteria
      .flatMap((root) => root.children)
      .flatMap((child) => child.children)
      .find((node) => node.id === 6310)
    expect(meters?.points_attempted).toBe(2)
  })

  it('passes certification_stage and calculator_id through to scorecard nodes', () => {
    const rows = materializeCatalog([
      {
        id: 90,
        criteria_id: '9',
        title: 'Calculator criterion',
        max_points: 1,
        criteria_state: 'ROOT',
      },
    ])
    rows[0]!.certification_stage = 'design'
    rows[0]!.calculator_id = ['C-P09-01']
    const node = score(rows).criteria[0]
    expect(node?.certification_stage).toBe('design')
    expect(node?.calculator_id).toEqual(['C-P09-01'])
  })

  it('orders roots and children by numeric id, not lexicographic criteria_id', () => {
    const rows = materializeCatalog([
      {
        id: 30,
        criteria_id: 'P10',
        title: 'Ten',
        max_points: 2,
        criteria_state: 'ROOT',
        children: [
          {
            id: 32,
            criteria_id: 'P10.2',
            title: 'Ten-b',
            max_points: 1,
            criteria_state: 'NODE',
            criteria_status: 'BINARY',
          },
          {
            id: 31,
            criteria_id: 'P10.1',
            title: 'Ten-a',
            max_points: 1,
            criteria_state: 'NODE',
            criteria_status: 'BINARY',
          },
        ],
      },
      {
        id: 10,
        criteria_id: 'P1',
        title: 'One',
        max_points: 1,
        criteria_state: 'ROOT',
      },
      {
        id: 20,
        criteria_id: 'P2',
        title: 'Two',
        max_points: 1,
        criteria_state: 'ROOT',
      },
    ])

    const result = score(rows)
    expect(result.criteria.map((node) => node.id)).toEqual([10, 20, 30])
    expect(result.criteria.map((node) => node.criteria_id)).toEqual(['P1', 'P2', 'P10'])
    expect(result.criteria[2]?.children.map((node) => node.id)).toEqual([31, 32])
    expect(result.criteria[2]?.children.map((node) => node.criteria_id)).toEqual(['P10.1', 'P10.2'])
  })
})
