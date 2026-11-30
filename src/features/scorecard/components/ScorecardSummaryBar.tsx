import { ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { layoutThresholdMarkers } from '@/features/scorecard/lib/thresholds'
import type { ScorecardThreshold } from '@/features/scorecard/types'

type ScorecardSummaryBarProps = {
  certificationName: string
  subtitle: string
  collapsed: boolean
  onToggleCollapsed: () => void
  yesPoints: number
  maybePoints: number
  totalPoints?: number
  thresholds?: ScorecardThreshold[]
  activeThresholdId?: string | null
}

export function ScorecardSummaryBar({
  certificationName,
  subtitle,
  collapsed,
  onToggleCollapsed,
  yesPoints,
  maybePoints,
  totalPoints,
  thresholds = [],
  activeThresholdId,
}: ScorecardSummaryBarProps) {
  const combined = yesPoints + maybePoints
  const hasScale = totalPoints != null && totalPoints > 0
  const scale = hasScale ? totalPoints : Math.max(combined, 1)
  const yesWidth = Math.min(100, (yesPoints / scale) * 100)
  const maybeWidth = Math.min(100 - yesWidth, (maybePoints / scale) * 100)
  const markers = layoutThresholdMarkers(thresholds, scale)
  const twoLanes = markers.some((marker) => marker.lane === 1)

  return (
    <div
      className="flex shrink-0 items-start justify-between gap-6 border-b border-neutral-200 bg-white px-6 py-4"
      data-testid="scorecard-summary"
    >
      <div className="min-w-[220px] max-w-[280px]">
        <button
          type="button"
          className="flex items-center gap-1 text-left text-[15px] font-semibold text-neutral-900"
          onClick={onToggleCollapsed}
          aria-expanded={!collapsed}
          data-testid="scorecard-title-toggle"
        >
          {certificationName} Scorecard
          {collapsed ? (
            <ChevronDown className="h-4 w-4 text-neutral-500" />
          ) : (
            <ChevronUp className="h-4 w-4 text-neutral-500" />
          )}
        </button>
        {!collapsed ? (
          <p className="mt-1 text-[12px] leading-snug text-neutral-500">{subtitle}</p>
        ) : null}
      </div>

      <div className="min-w-0 flex-1 pt-1">
        {markers.length > 0 ? (
          <div
            className={cn('relative mb-2 w-full', twoLanes ? 'h-11' : 'h-6')}
            data-testid="scorecard-thresholds"
          >
            {markers.map((tier) => {
              const highlighted = activeThresholdId === tier.id
              const reached = combined >= tier.points
              return (
                <div
                  key={tier.id}
                  className={cn(
                    'absolute whitespace-nowrap',
                    tier.align === 'start' && 'translate-x-0',
                    tier.align === 'center' && '-translate-x-1/2',
                    tier.align === 'end' && '-translate-x-full',
                  )}
                  style={{ left: `${tier.leftPercent}%`, top: tier.lane * 18 }}
                  data-testid={`scorecard-threshold-${tier.id}`}
                  data-lane={tier.lane}
                  data-align={tier.align}
                >
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium',
                      highlighted
                        ? 'bg-neutral-900 text-white'
                        : reached
                          ? 'bg-neutral-200 text-neutral-800'
                          : 'bg-neutral-100 text-neutral-500',
                    )}
                  >
                    {tier.label} {tier.points}pts
                  </span>
                </div>
              )
            })}
          </div>
        ) : null}
        <div
          className="relative h-2 overflow-hidden rounded-full bg-neutral-100"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={scale}
          aria-valuenow={combined}
          data-testid="scorecard-progress"
        >
          <div
            className="absolute inset-y-0 left-0 bg-blue-600"
            style={{ width: `${yesWidth}%` }}
            data-testid="progress-yes"
          />
          <div
            className="absolute inset-y-0 bg-orange-400"
            style={{ left: `${yesWidth}%`, width: `${maybeWidth}%` }}
            data-testid="progress-maybe"
          />
          {markers.map((tier) => (
            <span
              key={`tick-${tier.id}`}
              className="absolute top-0 h-full w-px bg-white/80"
              style={{ left: `${tier.leftPercent}%` }}
            />
          ))}
        </div>
      </div>

      <div className="w-[140px] shrink-0 text-right">
        <p className="text-[18px] font-semibold tabular-nums text-neutral-900" data-testid="scorecard-total">
          {hasScale ? `${combined} / ${scale} pts` : `${combined} pts`}
        </p>
        <div className="mt-1 flex items-center justify-end gap-3 text-[11px] text-neutral-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            Yes {yesPoints} pts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
            Maybe {maybePoints} pts
          </span>
        </div>
      </div>
    </div>
  )
}
