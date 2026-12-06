import { useMemo, useState } from 'react'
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

type GemCalculatorPanelProps = {
  credit: GemCredit
  screenTitle?: string
  onDismiss?: () => void
  onSave?: (payload: GemCalculatorSavePayload) => void
}

export function GemCalculatorPanel({
  credit,
  screenTitle = 'GEM Calculator',
  onDismiss,
  onSave,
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
      <div className="flex min-h-screen items-center justify-center bg-[#444444] px-6 text-center">
        <div>
          <p className="text-sm text-[#d4d4d4]">Calculator dismissed.</p>
          <button
            type="button"
            className="mt-3 text-sm font-medium text-white underline"
            onClick={() => setDismissed(false)}
          >
            Show calculator
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#444444] px-1 pb-1" data-testid="gem-calculator">
      <div className="mx-auto flex min-h-screen w-full max-w-[640px] flex-col">
        <h1 className="px-1 pb-3 pt-4 text-[18px] font-medium tracking-tight text-[#a7a7a7]">
          {screenTitle}
        </h1>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[10px] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.18)]">
          <div className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
            <header className="flex items-baseline gap-2 px-0.5">
              <span className="text-[13px] font-bold text-[#0a0a0a]">{credit.code}</span>
              <h2 className="text-[13px] font-semibold text-[#0a0a0a]">{credit.title}</h2>
              <span className="text-[13px] font-normal text-[#9a9a9a]">• {credit.pointsLabel}</span>
            </header>

            <div className="rounded-[8px] bg-[#f2f5f9] px-2.5 py-2">
              <p className="text-[12px] font-semibold text-[#333333]">{credit.methodologyTitle}</p>
              <p className="mt-0.5 text-[11px] leading-[1.4] text-[#6b7280]">
                {credit.methodologyBody}
              </p>
            </div>

            {credit.calculators.map((calculator) => {
              const percentage =
                calculator.kind === 'landscape-area'
                  ? percentageOf(calculator.id)
                  : percentageOf(calculator.percentageFromCalculatorId)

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
                          disabled={field.disabled}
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
            })}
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
          />
        </div>
      </div>
    </div>
  )
}
