import type {
  FixtureRow,
  FixturesCalculator,
  GemCalculatorValues,
  GemCredit,
  LandscapeAreaCalculator,
} from '@/features/gem-calculator/types'

export function initialValues(credit: GemCredit): GemCalculatorValues {
  const fields: Record<string, string> = {}
  const rows: GemCalculatorValues['rows'] = {}

  for (const calculator of credit.calculators) {
    if (calculator.kind === 'landscape-area') {
      for (const field of calculator.fields) fields[field.id] = field.value
    } else {
      for (const row of calculator.rows) {
        const cells: Record<string, string> = {}
        for (const column of calculator.columns) {
          cells[column.id] = row.cells[column.id]?.value ?? ''
        }
        rows[row.id] = { title: row.title, cells }
      }
    }
  }

  return { fields, rows }
}

export function landscapeCalculators(credit: GemCredit): LandscapeAreaCalculator[] {
  return credit.calculators.filter(
    (calculator): calculator is LandscapeAreaCalculator => calculator.kind === 'landscape-area',
  )
}

export function fixturesCalculators(credit: GemCredit): FixturesCalculator[] {
  return credit.calculators.filter(
    (calculator): calculator is FixturesCalculator => calculator.kind === 'fixtures',
  )
}

export function withLocalFixtureRows(
  credit: GemCredit,
  extraRows: Record<string, FixtureRow[]>,
  removedIds: ReadonlySet<string>,
): GemCredit {
  return {
    ...credit,
    calculators: credit.calculators.map((calculator) => {
      if (calculator.kind !== 'fixtures') return calculator
      return {
        ...calculator,
        rows: [
          ...calculator.rows.filter((row) => !removedIds.has(row.id)),
          ...(extraRows[calculator.id] ?? []),
        ],
      }
    }),
  }
}
