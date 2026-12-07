import type {
  CalculatorCreditDto,
  CalculatorPreviewDto,
  CalculatorResultDto,
  CalculatorStatusDto,
  CalculatorVariableDto,
} from '@/features/gem-calculator/api/types'

const profileUpdatedAt = '2026-09-12T06:30:00Z'
const computedAt = '2026-12-06T10:00:00Z'

const landscapeBands = [
  {
    id: 'b1',
    label: '>=10%',
    caption: '1 pt',
    points: 1,
    essential: false,
    match: { minInclusive: 10 },
    criteria_data_id: 15503,
  },
  {
    id: 'b2',
    label: '>=15%',
    caption: '2 pts',
    points: 2,
    essential: false,
    match: { minInclusive: 15 },
    criteria_data_id: 15504,
  },
]

function numberVar(
  over: Partial<CalculatorVariableDto> & Pick<CalculatorVariableDto, 'var_key' | 'title'>,
): CalculatorVariableDto {
  return {
    data_type: 'number',
    unit: 'm2',
    options: null,
    is_repeating: false,
    source: 'USER',
    editable: true,
    info: null,
    value: null,
    updated_by: null,
    updated_at: null,
    ...over,
  }
}

const siteArea: CalculatorVariableDto = numberVar({
  var_key: 'site_area_m2',
  title: 'Site area',
  source: 'PROFILE',
  editable: false,
  info: 'Comes from the project profile',
  value: 5000,
  updated_by: { name: 'Abdus Samad' },
  updated_at: profileUpdatedAt,
})

const landscapeArea: CalculatorVariableDto = numberVar({
  var_key: 'landscape_natural_m2',
  title: 'Landscape area on natural ground',
  source: 'USER',
  editable: true,
  value: 450,
  updated_by: { name: 'Abdus Samad' },
  updated_at: profileUpdatedAt,
})

const projectType: CalculatorVariableDto = {
  var_key: 'project_type',
  title: 'Project type',
  data_type: 'text',
  unit: null,
  options: null,
  is_repeating: false,
  source: 'PROFILE',
  editable: false,
  info: 'Comes from the project profile',
  value: 'RESIDENTIAL',
  updated_by: { name: 'Abdus Samad' },
  updated_at: profileUpdatedAt,
}

const landscapeOkResult: CalculatorResultDto = {
  status: 'OK',
  metric: { key: 'landscape_pct', value: 9, unit: 'pct' },
  outputs: { landscape_pct: 0.09 },
  points: 0,
  essential_met: null,
  active_band_id: null,
  missing_inputs: [],
  message: null,
  computed_at: computedAt,
  input_hash: '9f2c',
  applied_state: null,
  applied_at: null,
  stale: false,
}

const landscapeCalculator = {
  calc_id: 'C-P06-01',
  title: 'Landscape area percentage',
  how_it_works: 'landscape_pct = landscape_natural_m2 / site_area_m2',
  layout: 'fields' as const,
  depends_on: [] as string[],
  variables: [landscapeArea, siteArea, projectType],
  bands: landscapeBands,
}

const landscapeCriterion = {
  id: 15502,
  code: 'P6',
  title: 'Landscape area',
  max_points: 2,
  attempt_state: 'NO' as const,
  description:
    'Plant native / adaptive / drought-tolerant species to reduce landscape water demand. Potted plants cannot be considered. The plant list must be approved by the landscape architect or project architect.',
}

/** GET before any compute — `result` is null (not started). */
export const landscapeCalculatorCredit: CalculatorCreditDto = {
  criterion: landscapeCriterion,
  calculators: [{ ...landscapeCalculator, result: null }],
}

/** Same criterion after a stored result exists. */
export const landscapeCalculatorCreditComputed: CalculatorCreditDto = {
  criterion: landscapeCriterion,
  calculators: [{ ...landscapeCalculator, result: landscapeOkResult }],
}

/** Stored result with points so Apply YES/MAYBE is available. */
export const landscapeCalculatorCreditReady: CalculatorCreditDto = {
  criterion: landscapeCriterion,
  calculators: [
    {
      ...landscapeCalculator,
      result: {
        ...landscapeOkResult,
        points: 1,
        metric: { key: 'landscape_pct', value: 10, unit: 'pct' },
        outputs: { landscape_pct: 0.1 },
        active_band_id: 'b1',
      },
    },
  ],
}

/** GET for C-P23-03 LPD — repeating variables become table columns. Titles fall back to SP_01. */
export const fixturesCalculatorCredit: CalculatorCreditDto = {
  criterion: {
    id: 17248,
    code: 'P23',
    title: 'Lighting power density',
    max_points: 4,
    attempt_state: 'NO',
    description: 'Reduce lighting power density against the applicable baseline.',
  },
  calculators: [
    {
      calc_id: 'C-P23-03',
      title: 'Lighting power density',
      how_it_works: 'LPD = sum(fixture_watts * fixture_qty) / sum(space_area_m2)',
      layout: 'table',
      depends_on: [],
      variables: [
        numberVar({
          var_key: 'space_area_m2',
          title: 'Space Area',
          is_repeating: true,
          info: 'Floor area of the space.',
        }),
        numberVar({
          var_key: 'fixture_watts',
          title: 'Watt per Fixture',
          unit: 'W',
          is_repeating: true,
          info: 'Rated wattage of one fixture.',
        }),
        numberVar({
          var_key: 'fixture_qty',
          title: 'No. of fixtures',
          data_type: 'integer',
          unit: null,
          is_repeating: true,
          info: 'How many fixtures are in the space.',
        }),
      ],
      rows: [
        {
          row_index: 0,
          title: 'SP_01',
          values: { space_area_m2: 120, fixture_watts: 18, fixture_qty: 24 },
        },
        {
          row_index: 1,
          title: 'SP_02',
          values: { space_area_m2: 80, fixture_watts: null, fixture_qty: null },
        },
      ],
      bands: [
        {
          id: 'b1',
          label: '>=10%',
          caption: '1 pt',
          points: 1,
          essential: false,
          match: { minInclusive: 10 },
          criteria_data_id: 17249,
        },
      ],
      result: {
        status: 'MISSING_INPUTS',
        metric: null,
        outputs: {},
        points: 0,
        essential_met: null,
        active_band_id: null,
        missing_inputs: ['fixture_watts', 'fixture_qty'],
        message: 'Missing inputs: fixture_watts, fixture_qty',
        computed_at: computedAt,
        input_hash: 'lpd1',
        applied_state: null,
        applied_at: null,
        stale: false,
      },
    },
  ],
}

/** P9 chain in dependency order. Downstream shows a missing-inputs notice when upstream is incomplete. */
export const chainedCalculatorCredit: CalculatorCreditDto = {
  criterion: {
    id: 15800,
    code: 'P9',
    title: 'Rainwater harvesting',
    max_points: 6,
    attempt_state: 'NO',
    description: 'Harvest and reuse rainwater on site.',
  },
  calculators: [
    {
      calc_id: 'C-P09-02',
      title: 'Catchment runoff',
      how_it_works: 'runoff = catchment_area_m2 * rainfall_m * runoff_coeff',
      layout: 'fields',
      depends_on: [],
      variables: [
        numberVar({
          var_key: 'catchment_area_m2',
          title: 'Catchment area',
          value: 200,
        }),
      ],
      bands: [],
      result: {
        status: 'OK',
        metric: { key: 'runoff_m3', value: 12, unit: 'm3' },
        outputs: { runoff_m3: 12 },
        points: 0,
        essential_met: null,
        active_band_id: null,
        missing_inputs: [],
        message: null,
        computed_at: computedAt,
        input_hash: 'p902',
        applied_state: null,
        applied_at: null,
        stale: false,
      },
    },
    {
      calc_id: 'C-P09-03',
      title: 'Rainwater reuse share',
      how_it_works: 'rwh_pct = rwh_storage_capacity_m3 / [C-P09-02]',
      layout: 'fields',
      depends_on: ['C-P09-02'],
      variables: [
        numberVar({
          var_key: 'rwh_storage_capacity_m3',
          title: 'Storage capacity',
          unit: 'm3',
          value: null,
        }),
      ],
      bands: [
        {
          id: 'b1',
          label: '>60%',
          caption: '2 pts',
          points: 2,
          essential: false,
          match: { minExclusive: 60 },
          criteria_data_id: 15804,
        },
      ],
      result: {
        status: 'MISSING_INPUTS',
        metric: null,
        outputs: {},
        points: 0,
        essential_met: null,
        active_band_id: null,
        missing_inputs: ['rwh_storage_capacity_m3', 'C-P09-02'],
        message: 'Missing inputs: rwh_storage_capacity_m3, C-P09-02',
        computed_at: computedAt,
        input_hash: null,
        applied_state: null,
        applied_at: null,
        stale: false,
      },
    },
  ],
}

export const landscapePreviewResponse: CalculatorPreviewDto = {
  results: [
    {
      calc_id: 'C-P06-01',
      status: 'OK',
      metric: { key: 'landscape_pct', value: 18, unit: 'pct' },
      outputs: { landscape_pct: 0.18 },
      points: 2,
      essential_met: null,
      active_band_id: 'b2',
      missing_inputs: [],
      message: null,
      computed_at: computedAt,
      input_hash: 'prev',
      applied_state: null,
      applied_at: null,
      stale: false,
    },
  ],
}

export const calculatorStatusList: CalculatorStatusDto[] = [
  {
    criteria_id: 15502,
    calc_id: 'C-P06-01',
    status: 'OK',
    points: 1,
    max_points: 2,
    applied_state: 'YES',
    stale: false,
    computed_at: computedAt,
  },
  {
    criteria_id: 17248,
    calc_id: 'C-P23-03',
    status: 'MISSING_INPUTS',
    points: 0,
    max_points: 4,
    applied_state: null,
    stale: false,
    computed_at: computedAt,
  },
  {
    criteria_id: 17402,
    calc_id: 'C-P25-01',
    status: null,
    points: null,
    max_points: 5,
    applied_state: null,
    stale: false,
    computed_at: null,
  },
]

/** GET for a new project: profile filled, user landscape empty, never computed. */
export const landscapeCalculatorCreditEmpty: CalculatorCreditDto = {
  criterion: landscapeCriterion,
  calculators: [
    {
      ...landscapeCalculator,
      variables: [
        numberVar({
          var_key: 'landscape_natural_m2',
          title: 'Landscape area on natural ground',
          source: 'USER',
          editable: true,
          value: null,
        }),
        siteArea,
        projectType,
      ],
      result: null,
    },
  ],
}

const rainfallErrorResult: CalculatorResultDto = {
  status: 'ERROR',
  metric: null,
  outputs: {},
  points: 0,
  essential_met: null,
  active_band_id: null,
  missing_inputs: [],
  message: 'No TypeScript module registered for C-P09-01',
  computed_at: null,
  input_hash: null,
  applied_state: null,
  applied_at: null,
  stale: false,
}

/** First-open P9 GET: long table headers, empty rows, missing-module ERROR, raw-key field. */
export const p9EmptyCalculatorCredit: CalculatorCreditDto = {
  criterion: {
    id: 15802,
    code: 'P9',
    title: 'Rainwater harvesting',
    max_points: 6,
    attempt_state: 'NO',
    description: 'Harvest and reuse rainwater on site.',
  },
  calculators: [
    {
      calc_id: 'C-P09-01',
      title: 'Average rainfall',
      how_it_works: 'avg_one_day_rainfall_mm = AVERAGE(rainfall_mm_year / rainy_days_year)',
      layout: 'table',
      depends_on: [],
      variables: [
        numberVar({
          var_key: 'rainfall_mm_year',
          title: 'Annual rainfall for each of last four consecutive years (or sum of monthly values)',
          unit: 'mm',
          is_repeating: true,
        }),
        numberVar({
          var_key: 'rainy_days_year',
          title: 'Number of rainy days for each of those four years (any rainfall counts)',
          unit: 'days',
          data_type: 'integer',
          is_repeating: true,
        }),
      ],
      rows: [],
      bands: [],
      result: rainfallErrorResult,
    },
    {
      calc_id: 'C-P09-02',
      title: 'Runoff volume',
      how_it_works: 'runoff_m3 = SUMPRODUCT(surface_area_m2, runoff_coeff) * [C-P09-01] / 1000',
      layout: 'fields',
      depends_on: ['C-P09-01'],
      variables: [
        numberVar({
          var_key: 'surface_area_m2',
          title: 'surface_area_m2',
          unit: 'm2',
        }),
        numberVar({
          var_key: 'runoff_coeff',
          title: 'Runoff coefficient for each surface type (NBC Part 9)',
          unit: 'ratio',
        }),
      ],
      bands: [],
      result: { ...rainfallErrorResult, message: 'No TypeScript module registered for C-P09-02' },
    },
  ],
}

export const calculatorCreditsById: Record<string, CalculatorCreditDto> = {
  'C-P06-01': landscapeCalculatorCredit,
  'C-P23-03': fixturesCalculatorCredit,
  'C-P09-02': chainedCalculatorCredit,
  'C-P09-01': p9EmptyCalculatorCredit,
}
