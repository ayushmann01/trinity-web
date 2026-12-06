import type { ProjectCriteriaResponse } from '@/features/scorecard/types'
import type {
  AttemptApplyState,
  BenchmarkMatch,
  CalculatorResultStatus,
  InputSource,
} from '@/features/gem-calculator/types'

/** Matches trinity `ft/calc-load-status-api` (PR #18). */
export type CalculatorUpdatedBy = { name: string } | null

export type CalculatorCriterionDto = {
  id: number
  code: string | null
  title: string | null
  max_points: number
  attempt_state: 'YES' | 'NO' | 'MAYBE'
  description: string | null
}

export type CalculatorVariableDto = {
  var_key: string
  title: string
  data_type: string
  unit: string | null
  options: string[] | null
  is_repeating: boolean
  source: InputSource | null
  editable: boolean
  info: string | null
  value: unknown
  updated_by: CalculatorUpdatedBy
  updated_at: string | null
}

export type CalculatorBandDto = {
  id: string
  label: string
  caption: string
  points: number
  essential: boolean
  match: BenchmarkMatch
  criteria_data_id?: number | null
}

export type CalculatorMetricDto = {
  key: string
  value: number | null
  unit: string | null
}

export type CalculatorResultDto = {
  status: CalculatorResultStatus
  metric: CalculatorMetricDto | null
  outputs: Record<string, unknown>
  points: number
  essential_met: boolean | null
  active_band_id: string | null
  missing_inputs: string[]
  message: string | null
  computed_at: string | null
  input_hash: string | null
  applied_state: AttemptApplyState | null
  applied_at: string | null
  stale: boolean
}

export type CalculatorRowDto = {
  row_index: number
  title: string
  values: Record<string, unknown>
}

export type CalculatorLayout = 'fields' | 'table'

export type CalculatorDto = {
  calc_id: string
  title: string
  how_it_works: string | null
  layout: CalculatorLayout
  depends_on: string[]
  variables: CalculatorVariableDto[]
  rows?: CalculatorRowDto[]
  bands: CalculatorBandDto[]
  result: CalculatorResultDto | null
}

export type CalculatorCreditDto = {
  criterion: CalculatorCriterionDto
  calculators: CalculatorDto[]
}

/**
 * PUT /calculator/inputs and POST /preview — trinity PRs #19 / #20.
 * Empty `value` (`null` or `""`) deletes that input row. Profile-backed keys 400.
 */
export type CalculatorJsonValue = string | number | boolean | null

export type CalculatorInputValue = {
  var_key: string
  row_index: number
  /** Typed JSON on write; `null` or `""` deletes. Backend schema is `unknown`. */
  value: unknown
  unit?: string | null
}

export type CalculatorRemoveRow = {
  var_key: string
  row_index: number
}

export type CalculatorRowTitle = {
  calc_id: string
  row_index: number
  title: string
}

export type CalculatorInputsPayload = {
  values: CalculatorInputValue[]
  remove_rows?: CalculatorRemoveRow[]
  row_titles?: CalculatorRowTitle[]
}

export type CalculatorPreviewResultDto = CalculatorResultDto & {
  calc_id: string
}

export type CalculatorPreviewDto = {
  results: CalculatorPreviewResultDto[]
}

export type CalculatorApplyRequest = {
  calc_id: string
  attempt_state: AttemptApplyState
  input_hash: string
}

/** POST /calculator/apply — trinity PR #20. 404 / 409 `Result is stale` / 422. */
export type CalculatorApplyDto = {
  scorecard: ProjectCriteriaResponse
  result: CalculatorResultDto
}

export type CalculatorStatusDto = {
  criteria_id: number
  calc_id: string
  status: CalculatorResultStatus | null
  points: number | null
  max_points: number
  applied_state: AttemptApplyState | null
  stale: boolean
  computed_at: string | null
}

export type GetCalculatorArgs = {
  projectId: string
  criteriaId: number
}

export type CalculatorWriteArgs = GetCalculatorArgs & {
  payload: CalculatorInputsPayload
}

export type ApplyCalculatorArgs = GetCalculatorArgs & CalculatorApplyRequest
