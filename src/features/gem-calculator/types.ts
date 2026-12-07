/**
 * Shapes for the GEM Calculator screen.
 *
 * These mirror the fields a future calculator payload would carry
 * (credit header, benchmark rules, attributed inputs, fixture rows).
 * The UI reads them from the mock module today; swapping in an API
 * response of the same types should not require a component rewrite.
 */

export type InputSource = 'PROFILE' | 'USER' | 'IMPORT'

export type CalculatorDataType =
  | 'number'
  | 'integer'
  | 'boolean'
  | 'text'
  | 'select'
  | 'multi_select'
  | 'date'
  | 'table'

export type CalculatorResultStatus = 'OK' | 'MISSING_INPUTS' | 'NOT_APPLICABLE' | 'ERROR'

export type AttemptApplyState = 'YES' | 'MAYBE'

export type FieldAttribution = {
  /** Person who last set the value. */
  name: string
  /** Short display date, e.g. "12 Sep". */
  dateLabel: string
}

/** Server result for one calc. Optional on mock credits that still compute locally. */
export type LiveCalculatorResult = {
  status: CalculatorResultStatus
  metricPercent: number | null
  points: number | null
  activeBandId: string | null
  missingInputs: string[]
  message: string | null
  inputHash: string | null
  appliedState: AttemptApplyState | null
  appliedAt: string | null
  stale: boolean
  computedAt: string | null
}

export type BenchmarkMatch = {
  minInclusive?: number
  minExclusive?: number
  maxInclusive?: number
  maxExclusive?: number
}

export type BenchmarkChip = {
  id: string
  /** Threshold text, e.g. ">=10%" or "10% - 20%". */
  label: string
  /** Points caption, e.g. "1 pt", "1pt", "2 pts", "Mandatory". */
  caption: string
  /** Used to pick a single highlighted chip. Mandatory tiers use 0. */
  points: number
  match: BenchmarkMatch
}

export type CalculatorNotice = {
  tone: 'warning' | 'muted'
  message: string
}

export type CalculatorField = {
  id: string
  label: string
  value: string
  disabled?: boolean
  /** Tooltip / popover copy for the info icon. Omitted when there is no icon. */
  info?: string
  attribution?: FieldAttribution
  /**
   * siteArea is the percentage denominator.
   * landscapeArea values are summed as the numerator.
   * other fields are collected but do not affect the percentage.
   */
  role: 'siteArea' | 'landscapeArea' | 'other'
  dataType?: string
  unit?: string | null
  options?: string[] | null
  source?: InputSource | null
}

export type ResultPanelConfig = {
  label: string
  /** When set, shown under the percentage. `{percentage}` is replaced with the live figure. */
  helperTemplate?: string
  benchmarkTitle: string
  benchmarks: BenchmarkChip[]
  notice?: CalculatorNotice
  /** Compact layout: no helper, chips align to the end, notice spans the panel. */
  compact?: boolean
  /** Server metric in percent. When set, the panel should not recompute locally. */
  metricPercent?: number | null
  /** Server band. When set, chip highlight uses this instead of matching locally. */
  activeBandId?: string | null
  /** Shown when the displayed result is a preview of unsaved values. */
  statusLabel?: string
}

export type FixtureColumn = {
  id: string
  label: string
  info?: string
  dataType?: string
  unit?: string | null
  options?: string[] | null
  source?: InputSource | null
}

export type FixtureCell = {
  value: string
  disabled?: boolean
  attribution?: FieldAttribution
}

export type FixtureRow = {
  id: string
  /** Display id such as SP_01. Not an input. */
  code: string
  title: string
  cells: Record<string, FixtureCell>
  rowIndex?: number
}

type CalculatorSectionMeta = {
  dependsOn?: string[]
  /** True for chained calcs whose values come from an upstream calc. */
  readOnly?: boolean
  liveResult?: LiveCalculatorResult | null
}

export type LandscapeAreaCalculator = CalculatorSectionMeta & {
  kind: 'landscape-area'
  id: string
  title: string
  howItWorks: string
  result: ResultPanelConfig
  fields: CalculatorField[]
}

export type FixturesCalculator = CalculatorSectionMeta & {
  kind: 'fixtures'
  id: string
  title: string
  howItWorks: string
  result: ResultPanelConfig
  /**
   * Landscape-area calculator whose live percentage this card displays.
   * Fixture rows are inputs for a later API; they do not feed the percentage.
   */
  percentageFromCalculatorId: string
  columns: FixtureColumn[]
  rows: FixtureRow[]
}

export type GemCalculatorSection = LandscapeAreaCalculator | FixturesCalculator

export type GemCredit = {
  id: string
  code: string
  title: string
  pointsLabel: string
  methodologyTitle: string
  methodologyBody: string
  calculators: GemCalculatorSection[]
}

export type FixtureRowValues = {
  title: string
  cells: Record<string, string>
}

/** Editable slice of a credit. This is the save payload the UI can hand off later. */
export type GemCalculatorValues = {
  fields: Record<string, string>
  rows: Record<string, FixtureRowValues>
}

export type RemovedCalculatorRow = {
  calcId: string
  rowIndex: number
}

export type GemCalculatorDraft = {
  values: GemCalculatorValues
  removedRows: RemovedCalculatorRow[]
  credit: GemCredit
  dirty: boolean
}

export type GemCalculatorSavePayload = {
  creditId: string
  values: GemCalculatorValues
  removedRows?: RemovedCalculatorRow[]
}
