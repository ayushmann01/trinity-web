import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ScorecardSummaryBar } from '@/features/scorecard/components/ScorecardSummaryBar'
import type { ScorecardThreshold } from '@/features/scorecard/types'

const grihaThresholds: ScorecardThreshold[] = [
  { id: 'C1_T1', label: 'GRIHA 1 Star', points: 25 },
  { id: 'C1_T2', label: 'GRIHA 2 Star', points: 41 },
  { id: 'C1_T3', label: 'GRIHA 3 Star', points: 56 },
  { id: 'C1_T4', label: 'GRIHA 4 Star', points: 71 },
  { id: 'C1_T5', label: 'GRIHA 5 Star', points: 86 },
]

const igbcThresholds: ScorecardThreshold[] = [
  { id: 'C2_T1', label: 'Certified', points: 40 },
  { id: 'C2_T2', label: 'Silver', points: 50 },
  { id: 'C2_T3', label: 'Gold', points: 60 },
  { id: 'C2_T4', label: 'Platinum', points: 80 },
]

function renderBar(
  overrides: Partial<{
    yesPoints: number
    maybePoints: number
    totalPoints: number
    thresholds: ScorecardThreshold[]
    activeThresholdId: string | null
  }> = {},
) {
  return render(
    <ScorecardSummaryBar
      certificationName="GRIHA"
      subtitle="Build your credit plan"
      collapsed={false}
      onToggleCollapsed={vi.fn()}
      yesPoints={0}
      maybePoints={1}
      totalPoints={100}
      thresholds={grihaThresholds}
      {...overrides}
    />,
  )
}

describe('ScorecardSummaryBar', () => {
  it('headlines yes plus maybe over the certification scale and keeps the Yes/Maybe legend split', () => {
    renderBar()

    expect(screen.getByTestId('scorecard-total')).toHaveTextContent('1 / 100 pts')
    expect(screen.getByText('Yes 0 pts')).toBeInTheDocument()
    expect(screen.getByText('Maybe 1 pts')).toBeInTheDocument()
    expect(screen.getByTestId('scorecard-progress')).toHaveAttribute('aria-valuenow', '1')
    expect(screen.getByTestId('progress-maybe')).toHaveStyle({ width: '1%' })
  })

  it('renders GRIHA-like target_title markers at min_pts and highlights the selected band', () => {
    renderBar({ yesPoints: 20, maybePoints: 10, activeThresholdId: 'C1_T4' })

    expect(screen.getByTestId('scorecard-total')).toHaveTextContent('30 / 100 pts')
    expect(screen.getByText('GRIHA 1 Star 25pts')).toHaveClass('bg-neutral-200')
    expect(screen.getByText('GRIHA 2 Star 41pts')).toHaveClass('bg-neutral-100')
    expect(screen.getByText('GRIHA 4 Star 71pts')).toHaveClass('bg-neutral-900')
    expect(screen.getByTestId('scorecard-threshold-C1_T1')).toHaveStyle({ left: '25%' })
    expect(screen.getByTestId('scorecard-threshold-C1_T5')).toHaveStyle({ left: '86%' })
    expect(screen.queryByText('Certified 25pts')).not.toBeInTheDocument()
    expect(screen.queryByText('Platinum 90pts')).not.toBeInTheDocument()
  })

  it('scales a different certification to its own max and staggers overlapping labels', () => {
    renderBar({
      totalPoints: 110,
      thresholds: igbcThresholds,
      yesPoints: 0,
      maybePoints: 0,
    })

    expect(screen.getByTestId('scorecard-total')).toHaveTextContent('0 / 110 pts')
    expect(screen.getByText('Certified 40pts')).toBeInTheDocument()
    expect(screen.getByText('Platinum 80pts')).toBeInTheDocument()
    expect(screen.getByTestId('scorecard-threshold-C2_T1')).toHaveAttribute('data-lane', '0')
    expect(screen.getByTestId('scorecard-threshold-C2_T2')).toHaveAttribute('data-lane', '1')
    expect(screen.getByTestId('scorecard-progress')).toHaveAttribute('aria-valuemax', '110')
  })

  it('omits fake LEED tiers and the /100 denominator when benchmarks are missing', () => {
    renderBar({ totalPoints: undefined, thresholds: [], yesPoints: 4, maybePoints: 0 })

    expect(screen.getByTestId('scorecard-total')).toHaveTextContent('4 pts')
    expect(screen.getByTestId('scorecard-total')).not.toHaveTextContent('/')
    expect(screen.queryByTestId('scorecard-thresholds')).not.toBeInTheDocument()
    expect(screen.queryByText('Certified 25pts')).not.toBeInTheDocument()
    expect(screen.queryByText('Silver 50pts')).not.toBeInTheDocument()
  })
})
