import { describe, expect, it } from 'vitest'
import type { CertificationBenchmark } from '@/features/projects/types'
import {
  certificationScaleFromBenchmarks,
  layoutThresholdMarkers,
  scorecardThresholdsFromBenchmarks,
} from '@/features/scorecard/lib/thresholds'

const griha: CertificationBenchmark[] = [
  { targetId: 'C1_T5', targetTitle: 'GRIHA 5 Star', minPts: 86, maxPts: 100 },
  { targetId: 'C1_T1', targetTitle: 'GRIHA 1 Star', minPts: 25, maxPts: 40 },
  { targetId: 'C1_T4', targetTitle: 'GRIHA 4 Star', minPts: 71, maxPts: 85 },
  { targetId: 'C1_T2', targetTitle: 'GRIHA 2 Star', minPts: 41, maxPts: 55 },
  { targetId: 'C1_T3', targetTitle: 'GRIHA 3 Star', minPts: 56, maxPts: 70 },
]

const igbc: CertificationBenchmark[] = [
  { targetId: 'C2_T1', targetTitle: 'Certified', minPts: 40, maxPts: 49 },
  { targetId: 'C2_T2', targetTitle: 'Silver', minPts: 50, maxPts: 59 },
  { targetId: 'C2_T3', targetTitle: 'Gold', minPts: 60, maxPts: 79 },
  { targetId: 'C2_T4', targetTitle: 'Platinum', minPts: 80, maxPts: 110 },
]

describe('scorecardThresholdsFromBenchmarks', () => {
  it('maps GRIHA-like bands to min_pts markers sorted ascending', () => {
    expect(scorecardThresholdsFromBenchmarks(griha)).toEqual([
      { id: 'C1_T1', label: 'GRIHA 1 Star', points: 25 },
      { id: 'C1_T2', label: 'GRIHA 2 Star', points: 41 },
      { id: 'C1_T3', label: 'GRIHA 3 Star', points: 56 },
      { id: 'C1_T4', label: 'GRIHA 4 Star', points: 71 },
      { id: 'C1_T5', label: 'GRIHA 5 Star', points: 86 },
    ])
  })

  it('maps a certification with different labels and a non-100 max', () => {
    expect(scorecardThresholdsFromBenchmarks(igbc).map((item) => item.label)).toEqual([
      'Certified',
      'Silver',
      'Gold',
      'Platinum',
    ])
    expect(certificationScaleFromBenchmarks(igbc)).toBe(110)
  })

  it('uses the highest benchmark max_pts as the GRIHA scale, not the selected band', () => {
    expect(certificationScaleFromBenchmarks(griha)).toBe(100)
    expect(certificationScaleFromBenchmarks(griha.slice(0, 1))).toBe(100)
    expect(certificationScaleFromBenchmarks([])).toBeUndefined()
  })
})

describe('layoutThresholdMarkers', () => {
  it('places markers at min_pts / max and staggers labels that would overlap', () => {
    const grihaLayout = layoutThresholdMarkers(scorecardThresholdsFromBenchmarks(griha), 100)
    expect(grihaLayout.map((item) => item.leftPercent)).toEqual([25, 41, 56, 71, 86])
    expect(grihaLayout.every((item) => item.lane === 0)).toBe(true)

    const crowded = layoutThresholdMarkers(scorecardThresholdsFromBenchmarks(igbc), 110)
    expect(crowded.map((item) => item.lane)).toEqual([0, 1, 0, 0])
    expect(layoutThresholdMarkers([{ id: 'low', label: 'Min', points: 5 }], 100)[0]?.align).toBe('start')
    expect(layoutThresholdMarkers([{ id: 'top', label: 'Max', points: 95 }], 100)[0]?.align).toBe('end')
  })
})
