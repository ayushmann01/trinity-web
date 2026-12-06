import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { AttributedInput } from '@/features/gem-calculator/components/AttributedInput'
import { CalculatorCard } from '@/features/gem-calculator/components/CalculatorCard'
import { CalculatorFooter } from '@/features/gem-calculator/components/CalculatorFooter'
import { FixturesTable } from '@/features/gem-calculator/components/FixturesTable'
import { ResultPanel } from '@/features/gem-calculator/components/ResultPanel'
import { percentageForFields } from '@/features/gem-calculator/lib/percentage'
import { initialValues } from '@/features/gem-calculator/lib/values'
import type {
  GemCalculatorSavePayload,
  GemCalculatorValues,
  GemCredit,
  LandscapeAreaCalculator,
} from '@/features/gem-calculator/types'

export type CalculatorLoadState = 'ready' | 'loading' | 'error' | 'empty'

type GemCalculatorPanelProps = {
  credit: GemCredit
  onDismiss?: () => void
  onSave?: (payload: GemCalculatorSavePayload) => void
  loadState?: CalculatorLoadState
  onRetry?: () => void
}

export function GemCalculatorPanel({
  credit,
  onDismiss,
  onSave,
  loadState = 'ready',
  onRetry,
}: GemCalculatorPanelProps) {
  const startingValues = useMemo(() => initialValues(credit), [credit])
  const [values, setValues] = useState<GemCalculatorValues>(startingValues)
  const [dismissed, setDismissed] = useState(false)

  const landscapeById = useMemo(() => {
    const map = new Map<string, LandscapeAreaCalculator>()
    for (const calculator of credit.calculators) {
      if (calculator.kind === 'landscape-area') map.set(calculator.id, calculator)
    }
    return map
  }, [credit])

  const percentageOf = (calculatorId: string) => {
    const calculator = landscapeById.get(calculatorId)
    if (!calculator) return 0
    return percentageForFields(calculator.fields, values)
  }

  const setField = (id: string, value: string) => {
    setValues((current) => ({ ...current, fields: { ...current.fields, [id]: value } }))
  }

  const setRowTitle = (rowId: string, title: string) => {
    setValues((current) => ({
      ...current,
      rows: {
        ...current.rows,
        [rowId]: { ...current.rows[rowId], title, cells: current.rows[rowId]?.cells ?? {} },
      },
    }))
  }

  const setRowCell = (rowId: string, columnId: string, value: string) => {
    setValues((current) => {
      const row = current.rows[rowId] ?? { title: '', cells: {} }
      return {
        ...current,
        rows: {
          ...current.rows,
          [rowId]: { ...row, cells: { ...row.cells, [columnId]: value } },
        },
      }
    })
  }

  if (dismissed) {
    return (
      <div
        className="flex items-center justify-center px-6 py-16 text-center"
        data-testid="gem-calculator"
      >
        <div>
          <p className="text-sm text-neutral-500">Calculator dismissed.</p>
          <button
            type="button"
            className="mt-3 text-sm font-medium text-neutral-800 underline"
            onClick={() => setDismissed(false)}
          >
            Show calculator
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white" data-testid="gem-calculator">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-200 px-4 py-2.5">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <span className="text-[15px] font-semibold text-neutral-900">{credit.code}</span>
          <h2 className="text-[15px] font-semibold text-neutral-900">{credit.title}</h2>
          <span className="text-[13px] text-neutral-400">• {credit.pointsLabel}</span>
        </div>
        <button
          type="button"
          aria-label="Close"
          data-testid="gem-close"
          onClick={() => {
            if (onDismiss) onDismiss()
            else setDismissed(true)
          }}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-neutral-400 outline-none hover:bg-neutral-100 hover:text-neutral-700 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">
        <div
          className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3"
          data-testid="gem-calculator-body"
        >
          <div className="rounded-[8px] bg-[#f2f5f9] px-2.5 py-2">
            <p className="text-[12px] font-semibold text-[#333333]">{credit.methodologyTitle}</p>
            <p className="mt-0.5 text-[11px] leading-[1.4] text-[#6b7280]">
              {credit.methodologyBody}
            </p>
          </div>

          {loadState === 'loading' ? (
            <CalculatorSkeletons />
          ) : loadState === 'error' ? (
            <LoadMessage
              testId="gem-calculator-error"
              message="Could not load this calculator."
              actionLabel="Retry"
              onAction={onRetry}
            />
          ) : loadState === 'empty' ? (
            <LoadMessage
              testId="gem-calculator-empty"
              message="No calculators for this criterion."
            />
          ) : (
            credit.calculators.map((calculator) => {
              const localPercentage =
                calculator.kind === 'landscape-area'
                  ? percentageOf(calculator.id)
                  : percentageOf(calculator.percentageFromCalculatorId)
              const percentage =
                calculator.result.metricPercent !== undefined
                  ? (calculator.result.metricPercent ?? 0)
                  : localPercentage
              const locked = calculator.readOnly === true

              return (
                <CalculatorCard
                  key={calculator.id}
                  title={calculator.title}
                  howItWorks={calculator.howItWorks}
                >
                  <ResultPanel
                    config={calculator.result}
                    percentage={percentage}
                    testIdPrefix={calculator.id}
                  />
                  {calculator.kind === 'landscape-area' ? (
                    <div className="mt-2.5 grid grid-cols-3 gap-x-3 gap-y-2">
                      {calculator.fields.map((field) => (
                        <AttributedInput
                          key={field.id}
                          id={field.id}
                          label={field.label}
                          value={values.fields[field.id] ?? ''}
                          disabled={locked || field.disabled}
                          info={field.info}
                          attribution={field.attribution}
                          testId={`field-${field.id}`}
                          onChange={(value) => setField(field.id, value)}
                        />
                      ))}
                    </div>
                  ) : (
                    <FixturesTable
                      columns={calculator.columns}
                      rows={calculator.rows}
                      values={values.rows}
                      onTitleChange={setRowTitle}
                      onCellChange={setRowCell}
                    />
                  )}
                </CalculatorCard>
              )
            })
          )}
        </div>
        <CalculatorFooter
          onReset={() => setValues(startingValues)}
          onDismiss={() => {
            if (onDismiss) {
              onDismiss()
              return
            }
            setDismissed(true)
          }}
          onSave={() => onSave?.({ creditId: credit.id, values })}
          saveDisabled={loadState !== 'ready'}
          resetDisabled={loadState !== 'ready'}
        />
      </div>
    </div>
  )
}

function CalculatorSkeletons() {
  return (
    <div className="space-y-2.5" data-testid="gem-calculator-loading">
      <div className="h-12 animate-pulse rounded-[8px] bg-neutral-100" />
      <div className="h-40 animate-pulse rounded-[12px] bg-neutral-100" />
      <div className="h-40 animate-pulse rounded-[12px] bg-neutral-100" />
    </div>
  )
}

function LoadMessage({
  testId,
  message,
  actionLabel,
  onAction,
}: {
  testId: string
  message: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <div className="px-3 py-10 text-center" data-testid={testId}>
      <p className="text-[13px] text-neutral-500">{message}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          className="mt-3 text-[13px] font-medium text-neutral-800 underline"
          onClick={onAction}
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  )
}
