import type {
  CalculatorInputsPayload,
  CalculatorInputValue,
  CalculatorJsonValue,
  CalculatorRemoveRow,
  CalculatorRowTitle,
} from '@/features/gem-calculator/api/types'
import type {
  FixturesCalculator,
  GemCalculatorValues,
  GemCredit,
  LandscapeAreaCalculator,
  RemovedCalculatorRow,
} from '@/features/gem-calculator/types'

function parseInputValue(raw: string, dataType: string | undefined): CalculatorJsonValue {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (dataType === 'number') {
    const parsed = Number(trimmed)
    return Number.isFinite(parsed) ? parsed : trimmed
  }
  if (dataType === 'integer') {
    const parsed = Number.parseInt(trimmed, 10)
    return Number.isFinite(parsed) ? parsed : trimmed
  }
  if (dataType === 'boolean') {
    const lower = trimmed.toLowerCase()
    if (lower === 'true' || lower === 'yes') return true
    if (lower === 'false' || lower === 'no') return false
  }
  return trimmed
}

function pushValue(
  values: CalculatorInputValue[],
  varKey: string,
  rowIndex: number,
  raw: string,
  dataType: string | undefined,
  unit: string | null | undefined,
) {
  if (dataType === 'boolean' && !raw.trim()) return
  values.push({
    var_key: varKey,
    row_index: rowIndex,
    value: parseInputValue(raw, dataType),
    unit: unit ?? null,
  })
}

export type { RemovedCalculatorRow }

export function toInputPayload(
  credit: GemCredit,
  values: GemCalculatorValues,
  removedRows: RemovedCalculatorRow[] = [],
): CalculatorInputsPayload {
  const payloadValues: CalculatorInputValue[] = []
  const rowTitles: CalculatorRowTitle[] = []
  const seenKeys = new Set<string>()

  for (const calculator of credit.calculators) {
    if (calculator.readOnly) continue
    if (calculator.kind === 'landscape-area') {
      collectFieldValues(calculator, values, payloadValues, seenKeys)
    } else {
      collectTableValues(calculator, values, payloadValues, rowTitles, seenKeys)
    }
  }

  const removeRows = removeRowsFrom(credit, removedRows)
  return {
    values: payloadValues,
    remove_rows: removeRows.length > 0 ? removeRows : undefined,
    row_titles: rowTitles.length > 0 ? rowTitles : undefined,
  }
}

function collectFieldValues(
  calculator: LandscapeAreaCalculator,
  values: GemCalculatorValues,
  payloadValues: CalculatorInputValue[],
  seenKeys: Set<string>,
) {
  for (const field of calculator.fields) {
    if (field.disabled || field.source === 'PROFILE') continue
    const key = `${field.id}:0`
    if (seenKeys.has(key)) continue
    seenKeys.add(key)
    pushValue(
      payloadValues,
      field.id,
      0,
      values.fields[field.id] ?? '',
      field.dataType,
      field.unit,
    )
  }
}

function collectTableValues(
  calculator: FixturesCalculator,
  values: GemCalculatorValues,
  payloadValues: CalculatorInputValue[],
  rowTitles: CalculatorRowTitle[],
  seenKeys: Set<string>,
) {
  for (const row of calculator.rows) {
    const rowIndex = row.rowIndex ?? 0
    const rowValues = values.rows[row.id]
    rowTitles.push({
      calc_id: calculator.id,
      row_index: rowIndex,
      title: rowValues?.title ?? row.title,
    })
    for (const column of calculator.columns) {
      const spec = row.cells[column.id]
      if (spec?.disabled || column.source === 'PROFILE') continue
      const key = `${column.id}:${rowIndex}`
      if (seenKeys.has(key)) continue
      seenKeys.add(key)
      pushValue(
        payloadValues,
        column.id,
        rowIndex,
        rowValues?.cells[column.id] ?? spec?.value ?? '',
        column.dataType,
        column.unit,
      )
    }
  }
}

function removeRowsFrom(
  credit: GemCredit,
  removedRows: RemovedCalculatorRow[],
): CalculatorRemoveRow[] {
  if (removedRows.length === 0) return []
  const columnsByCalc = new Map<string, string[]>()
  for (const calculator of credit.calculators) {
    if (calculator.kind !== 'fixtures') continue
    columnsByCalc.set(
      calculator.id,
      calculator.columns.filter((column) => column.source !== 'PROFILE').map((column) => column.id),
    )
  }
  const out: CalculatorRemoveRow[] = []
  for (const removed of removedRows) {
    const varKeys = columnsByCalc.get(removed.calcId) ?? []
    for (const varKey of varKeys) {
      out.push({ var_key: varKey, row_index: removed.rowIndex })
    }
  }
  return out
}
