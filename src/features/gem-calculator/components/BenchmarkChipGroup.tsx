import { cn } from '@/shared/lib/utils'
import type { BenchmarkChip } from '@/features/gem-calculator/types'

type BenchmarkChipGroupProps = {
  title: string
  benchmarks: BenchmarkChip[]
  activeId: string | null
  compact?: boolean
  showTitle?: boolean
  testIdPrefix: string
}

export function BenchmarkChipGroup({
  title,
  benchmarks,
  activeId,
  compact = false,
  showTitle = true,
  testIdPrefix,
}: BenchmarkChipGroupProps) {
  return (
    <div className={cn('min-w-0', compact ? 'flex flex-col items-end' : 'flex-1')}>
      {showTitle ? (
        <p className="mb-1.5 whitespace-nowrap text-right text-[11px] font-medium text-[#8b97a8]">
          {title}
        </p>
      ) : null}
      <div
        role="radiogroup"
        aria-label={title}
        className={cn(compact ? 'flex justify-end gap-2' : 'grid grid-cols-5 gap-1.5')}
      >
        {benchmarks.map((benchmark) => {
          const active = benchmark.id === activeId
          return (
            <div
              key={benchmark.id}
              role="radio"
              aria-checked={active}
              data-testid={`${testIdPrefix}-${benchmark.id}`}
              data-active={active ? 'true' : 'false'}
              className={cn(
                'flex flex-col items-center rounded-[8px] px-1 pb-1 pt-1.5',
                compact ? 'w-[84px]' : 'min-w-0',
                active
                  ? 'border border-[#8eb4fb] bg-[#f0f6fe]'
                  : 'border border-[#ededed] bg-[#f5f5f5]',
              )}
            >
              <span
                className={cn(
                  'whitespace-nowrap text-center text-[11px] font-semibold leading-none tracking-tight',
                  active ? 'text-[#1f3a8a]' : 'text-[#1f2937]',
                )}
              >
                {benchmark.label}
              </span>
              <span
                className={cn(
                  'mt-1.5 w-full whitespace-nowrap rounded-[4px] bg-white px-1 py-[3px] text-center text-[10px] font-medium leading-none',
                  active ? 'text-[#2563eb]' : 'text-[#b0b6c0]',
                )}
              >
                {benchmark.caption}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
