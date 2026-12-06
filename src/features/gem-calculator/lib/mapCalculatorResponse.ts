import type {
  CalculatorBandDto,
  CalculatorCreditDto,
  CalculatorDto,
  CalculatorPreviewResultDto,
  CalculatorResultDto,
  CalculatorVariableDto,
} from '@/features/gem-calculator/api/types'
import { displayVariableTitle } from '@/features/gem-calculator/lib/format'
import { pointsLabel } from '@/features/scorecard/lib/formatCriteria'
import type {
  BenchmarkChip,
  CalculatorField,
  CalculatorNotice,
  FixtureColumn,
  FixtureRow,
  GemCalculatorSection,
  GemCredit,
  LiveCalculatorResult,
  ResultPanelConfig,
} from '@/features/gem-calculator/types'

const PROFILE_INFO = 'Comes from the project profile'
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

/** Accepts the unwrapped DTO or a leftover `{ data }` envelope. */
export function unwrapCalculatorCredit(raw: unknown): CalculatorCreditDto | null {
  if (!isRecord(raw)) return null
  const payload = isRecord(raw.data) && isRecord((raw.data as { criterion?: unknown }).criterion)
    ? (raw.data as unknown as CalculatorCreditDto)
    : isRecord(raw.criterion)
      ? (raw as unknown as CalculatorCreditDto)
      : null
  if (!payload?.criterion || !Array.isArray(payload.calculators)) return null
  return payload
}

export function valueToInputString(value: unknown): string {
  if (value == null) return ''
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : ''
  if (typeof value === 'string') return value
  return ''
}

export function formatAttributionDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`
}

function attributionOf(variable: CalculatorVariableDto) {
  const name = variable.updated_by?.name?.trim()
  if (!name) return undefined
  const dateLabel = formatAttributionDate(variable.updated_at)
  if (!dateLabel) return { name, dateLabel: '' }
  return { name, dateLabel }
}

function metricLabel(key: string | undefined, fallback: string): string {
  if (!key) return fallback
  const withoutPct = key.replace(/_pct$/, '')
  const titled = withoutPct
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
  return key.endsWith('_pct') ? `${titled} Percentage` : titled || fallback
}

function metricPercent(result: CalculatorResultDto | null | undefined): number | null {
  const value = result?.metric?.value
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function noticeFromResult(result: CalculatorResultDto | null | undefined): CalculatorNotice | undefined {
  if (!result) return undefined
  if (result.stale) {
    return { tone: 'warning', message: 'Changed since applied' }
  }
  if (result.status === 'MISSING_INPUTS' || result.status === 'ERROR') return undefined
  const message = result.message?.trim()
  if (!message) return undefined
  return { tone: 'muted', message }
}

function mapLiveResult(
  result: CalculatorResultDto | null | undefined,
): LiveCalculatorResult | null {
  if (!result) return null
  return {
    status: result.status,
    metricPercent: metricPercent(result),
    points: result.points,
    activeBandId: result.active_band_id,
    missingInputs: result.missing_inputs ?? [],
    message: result.message,
    inputHash: result.input_hash,
    appliedState: result.applied_state,
    appliedAt: result.applied_at,
    stale: result.stale,
    computedAt: result.computed_at,
  }
}

function mapBands(bands: CalculatorBandDto[]): BenchmarkChip[] {
  return bands.map((band) => ({
    id: band.id,
    label: band.label,
    caption: band.caption,
    points: band.points,
    match: band.match ?? {},
  }))
}

function mapResultPanel(calculator: CalculatorDto): ResultPanelConfig {
  const result = calculator.result
  return {
    label: metricLabel(result?.metric?.key, calculator.title),
    benchmarkTitle: 'Benchmark',
    benchmarks: mapBands(calculator.bands ?? []),
    notice: noticeFromResult(result),
    compact: calculator.layout === 'table',
    metricPercent: metricPercent(result),
    activeBandId: result?.active_band_id ?? null,
  }
}

function fieldFromVariable(variable: CalculatorVariableDto): CalculatorField {
  const info = variable.info?.trim() || (variable.source === 'PROFILE' ? PROFILE_INFO : undefined)
  return {
    id: variable.var_key,
    label: displayVariableTitle(variable.title, variable.var_key, variable.unit),
    value: valueToInputString(variable.value),
    disabled: !variable.editable,
    info,
    attribution: attributionOf(variable),
    role: 'other',
    dataType: variable.data_type,
    unit: variable.unit,
    options: variable.options,
    source: variable.source,
  }
}

function columnFromVariable(variable: CalculatorVariableDto): FixtureColumn {
  return {
    id: variable.var_key,
    label: displayVariableTitle(variable.title, variable.var_key, variable.unit),
    info: variable.info?.trim() || undefined,
    dataType: variable.data_type,
    unit: variable.unit,
    options: variable.options,
    source: variable.source,
  }
}

export function fixtureRowCode(rowIndex: number): string {
  return `SP_${String(rowIndex + 1).padStart(2, '0')}`
}

export function fixtureRowId(calcId: string, rowIndex: number): string {
  return `${calcId}-row-${rowIndex}`
}

export function fixtureRowPlaceholder(rowIndex: number): string {
  return `Surface ${rowIndex + 1}`
}

export function mappedRowTitle(raw: string | null | undefined, code: string): string {
  const title = raw?.trim() ?? ''
  if (!title || title === code) return ''
  return title
}

export function emptyFixtureRow(
  calcId: string,
  columns: FixtureColumn[],
  rowIndex = 0,
): FixtureRow {
  return {
    id: fixtureRowId(calcId, rowIndex),
    code: fixtureRowCode(rowIndex),
    title: '',
    rowIndex,
    cells: Object.fromEntries(columns.map((column) => [column.id, { value: '' }])),
  }
}

function isComputedReadOnly(calculator: CalculatorDto): boolean {
  const variables = calculator.variables ?? []
  if (variables.length === 0) return (calculator.depends_on?.length ?? 0) > 0
  return variables.every((variable) => !variable.editable)
}

function mapFieldsCalculator(calculator: CalculatorDto): GemCalculatorSection {
  return {
    kind: 'landscape-area',
    id: calculator.calc_id,
    title: calculator.title,
    howItWorks: calculator.how_it_works ?? '',
    result: mapResultPanel(calculator),
    fields: calculator.variables.filter((variable) => !variable.is_repeating).map(fieldFromVariable),
    dependsOn: calculator.depends_on ?? [],
    readOnly: isComputedReadOnly(calculator),
    liveResult: mapLiveResult(calculator.result),
  }
}

function mapTableCalculator(calculator: CalculatorDto): GemCalculatorSection {
  const columns = calculator.variables
    .filter((variable) => variable.is_repeating)
    .map(columnFromVariable)
  const rows: FixtureRow[] = (calculator.rows ?? []).map((row) => {
    const cells: FixtureRow['cells'] = {}
    for (const column of columns) {
      const variable = calculator.variables.find((item) => item.var_key === column.id)
      cells[column.id] = {
        value: valueToInputString(row.values?.[column.id]),
        disabled: variable?.editable === false || variable?.source === 'PROFILE',
        attribution: variable ? attributionOf({ ...variable, value: row.values?.[column.id] ?? null }) : undefined,
      }
    }
    return {
      id: fixtureRowId(calculator.calc_id, row.row_index),
      code: fixtureRowCode(row.row_index),
      title: mappedRowTitle(row.title, fixtureRowCode(row.row_index)),
      rowIndex: row.row_index,
      cells,
    }
  })
  if (rows.length === 0 && columns.length > 0) rows.push(emptyFixtureRow(calculator.calc_id, columns))
  return {
    kind: 'fixtures',
    id: calculator.calc_id,
    title: calculator.title,
    howItWorks: calculator.how_it_works ?? '',
    result: mapResultPanel(calculator),
    percentageFromCalculatorId: calculator.depends_on?.[0] ?? '',
    columns,
    rows,
    dependsOn: calculator.depends_on ?? [],
    readOnly: isComputedReadOnly(calculator),
    liveResult: mapLiveResult(calculator.result),
  }
}

export function mapCalculatorDto(calculator: CalculatorDto): GemCalculatorSection {
  if (calculator.layout === 'table') return mapTableCalculator(calculator)
  return mapFieldsCalculator(calculator)
}

export function mapCalculatorResponse(raw: unknown): GemCredit | null {
  const payload = unwrapCalculatorCredit(raw)
  if (!payload) return null
  const { criterion, calculators } = payload
  return {
    id: String(criterion.id),
    code: criterion.code ?? '',
    title: criterion.title ?? '',
    pointsLabel: pointsLabel(criterion.max_points),
    methodologyTitle: 'Calculations & methodology',
    methodologyBody: criterion.description?.trim() || '',
    calculators: calculators.map(mapCalculatorDto),
  }
}

export function applyPreviewResults(
  credit: GemCredit,
  results: CalculatorPreviewResultDto[],
  statusLabel?: string,
): GemCredit {
  const byId = new Map(results.map((item) => [item.calc_id, item]))
  return {
    ...credit,
    calculators: credit.calculators.map((calculator) => {
      const preview = byId.get(calculator.id)
      if (!preview) return calculator
      const liveResult = mapLiveResult(preview)
      return {
        ...calculator,
        liveResult,
        result: {
          ...calculator.result,
          notice: noticeFromResult(preview),
          metricPercent: metricPercent(preview),
          activeBandId: preview.active_band_id,
          statusLabel,
        },
      }
    }),
  }
}
