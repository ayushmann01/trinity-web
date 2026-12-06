import { CircleAlert, Info } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { BenchmarkChipGroup } from '@/features/gem-calculator/components/BenchmarkChipGroup'
import { activeBenchmarkId } from '@/features/gem-calculator/lib/benchmarks'
import { fillHelperTemplate, formatPercentage } from '@/features/gem-calculator/lib/format'
import type { CalculatorNotice, ResultPanelConfig } from '@/features/gem-calculator/types'

type ResultPanelProps = {
  config: ResultPanelConfig
  percentage: number
  testIdPrefix: string
}

export function ResultPanel({ config, percentage, testIdPrefix }: ResultPanelProps) {
  const compact = config.compact === true
  const displayPercent = config.metricPercent !== undefined ? (config.metricPercent ?? 0) : percentage
  const helper = config.helperTemplate
    ? fillHelperTemplate(config.helperTemplate, displayPercent)
    : null
  const activeId =
    config.activeBandId === undefined
      ? activeBenchmarkId(config.benchmarks, displayPercent)
      : config.activeBandId
  const warning = config.notice?.tone === 'warning' ? config.notice : null
  const muted = config.notice?.tone === 'muted' ? config.notice : null

  return (
    <div className="rounded-[10px] border border-[#e6ebf2] bg-white px-3 py-2.5">
      {compact ? null : (
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          <p className="whitespace-nowrap text-[11px] font-medium text-[#8b97a8]">{config.label}</p>
          <p className="whitespace-nowrap text-[11px] font-medium text-[#8b97a8]">
            {config.benchmarkTitle}
          </p>
        </div>
      )}
      <div className={cn('flex gap-3', compact ? 'items-center' : 'items-start')}>
        <div className={cn('shrink-0', compact ? 'min-w-[150px]' : 'w-[156px]')}>
          {compact ? (
            <p className="whitespace-nowrap text-[11px] font-medium leading-none text-[#8b97a8]">
              {config.label}
            </p>
          ) : null}
          <p
            className={cn(
              'text-[32px] font-bold leading-none tracking-tight text-[#111729]',
              compact && 'mt-1',
            )}
            data-testid={`${testIdPrefix}-percentage`}
          >
            {formatPercentage(displayPercent)}
          </p>
          {config.statusLabel ? (
            <p className="mt-1 text-[11px] leading-none text-[#8b97a8]">{config.statusLabel}</p>
          ) : null}
          {helper ? (
            <p className="mt-1.5 max-w-[148px] text-[11px] leading-[1.35] text-[#8b97a8]">
              {helper}
            </p>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <BenchmarkChipGroup
            title={config.benchmarkTitle}
            benchmarks={config.benchmarks}
            activeId={activeId}
            compact={compact}
            showTitle={compact}
            testIdPrefix={`${testIdPrefix}-benchmark`}
          />
          {warning ? (
            <div className="mt-2">
              <Notice notice={warning} testId={`${testIdPrefix}-notice`} />
            </div>
          ) : null}
        </div>
      </div>
      {muted ? (
        <div className="mt-3">
          <Notice notice={muted} testId={`${testIdPrefix}-notice`} />
        </div>
      ) : null}
    </div>
  )
}

function Notice({ notice, testId }: { notice: CalculatorNotice; testId: string }) {
  const warning = notice.tone === 'warning'
  return (
    <p
      data-testid={testId}
      className={cn(
        'flex w-full items-center justify-center gap-1.5 rounded-md text-[11px] leading-none',
        warning
          ? 'bg-[#fbf6e9] px-2 py-1 text-[#c4842f]'
          : 'justify-start bg-[#f5f5f5] px-3 py-2 text-[12px] text-[#9aa3af]',
      )}
    >
      {warning ? (
        <CircleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {notice.message}
    </p>
  )
}
