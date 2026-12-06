import type {
  BenchmarkChip,
  FixturesCalculator,
  GemCredit,
  LandscapeAreaCalculator,
} from '@/features/gem-calculator/types'

/**
 * Static stand-in for the calculator payload.
 *
 * Replace `gemLandscapeWaterCredit` with an API response of type `GemCredit`
 * and keep `initialValues()` as the editor state. No endpoints are called here.
 *
 * Input figures are the ones drawn in the reference (site area 5000, landscape
 * areas 450). Percentage and the highlighted benchmark are derived, not stored.
 */

const landscapeBenchmarks: BenchmarkChip[] = [
  {
    id: 'band-10-20',
    label: '10% - 20%',
    caption: 'Mandatory',
    points: 0,
    match: { minInclusive: 10, maxInclusive: 20 },
  },
  {
    id: 'gte-10',
    label: '>=10%',
    caption: '1 pt',
    points: 1,
    match: { minInclusive: 10 },
  },
  {
    id: 'gte-15',
    label: '>=15%',
    caption: '2 pts',
    points: 2,
    match: { minInclusive: 15 },
  },
  {
    id: 'gt-10-a',
    label: '>10%',
    caption: '1pt',
    points: 1,
    match: { minExclusive: 10 },
  },
  {
    id: 'gt-10-b',
    label: '>10%',
    caption: '1pt',
    points: 1,
    match: { minExclusive: 10 },
  },
]

const rainwaterBenchmarks: BenchmarkChip[] = [
  {
    id: 'band-10-20',
    label: '10% - 20%',
    caption: '2 pts',
    points: 2,
    match: { minInclusive: 10, maxInclusive: 20 },
  },
  {
    id: 'gt-10-a',
    label: '>10%',
    caption: '1pt',
    points: 1,
    match: { minExclusive: 10 },
  },
  {
    id: 'gt-10-b',
    label: '>10%',
    caption: '1pt',
    points: 1,
    match: { minExclusive: 10 },
  },
]

const siteAttribution = { name: 'Abdus Samad', dateLabel: '12 Sep' }

const howLandscapeWorks =
  'Landscape area percentage is the sum of the landscape area inputs divided by total site area. The highlighted benchmark is the highest point tier that percentage meets.'

export function landscapeAreaCalculator(id: string): LandscapeAreaCalculator {
  return {
    kind: 'landscape-area',
    id,
    title: 'Landscape Area Calculator',
    howItWorks: howLandscapeWorks,
    result: {
      label: 'Landscape Area Percentage',
      helperTemplate: 'Your landscape area is {percentage} of the site area',
      benchmarkTitle: 'Benchmark (For Residential Category)',
      benchmarks: landscapeBenchmarks,
      notice: {
        tone: 'warning',
        message: 'Solar hot water savings are not deducted.',
      },
    },
    fields: [
      {
        id: `${id}-site`,
        label: 'Total Site Area',
        value: '5000',
        disabled: true,
        role: 'siteArea',
        info: 'Total site area comes from the project profile and cannot be edited in this calculator.',
        attribution: siteAttribution,
      },
      {
        id: `${id}-landscape-1`,
        label: 'Landscape Area',
        value: '450',
        role: 'landscapeArea',
      },
      {
        id: `${id}-landscape-2`,
        label: 'Landscape Area',
        value: '450',
        role: 'landscapeArea',
      },
      {
        id: `${id}-landscape-3`,
        label: 'Landscape Area',
        value: '450',
        role: 'landscapeArea',
      },
    ],
  }
}

export function rainwaterFixturesCalculator(
  id: string,
  percentageFromCalculatorId: string,
): FixturesCalculator {
  return {
    kind: 'fixtures',
    id,
    title: 'Rainwater Storage & Harvesting Calculator',
    howItWorks:
      'This card shows the same landscape area percentage as the first landscape calculator, scored against the rainwater benchmark tiers. Fixture rows are saved with the calculator and do not change the percentage.',
    percentageFromCalculatorId,
    result: {
      label: 'Landscape Area Percentage',
      benchmarkTitle: 'Benchmark (For Residential Category)',
      benchmarks: rainwaterBenchmarks,
      compact: true,
      notice: {
        tone: 'muted',
        message: 'Solar hot water savings are not deducted.',
      },
    },
    columns: [
      {
        id: 'spaceArea',
        label: 'Space Area',
        info: 'Floor area of the space.',
      },
      {
        id: 'wattPerFixture',
        label: 'Watt per Fixture',
        info: 'Rated wattage of one fixture.',
      },
      {
        id: 'fixtureCount',
        label: 'No. of fixtures',
        info: 'How many fixtures are in the space.',
      },
    ],
    rows: [
      {
        id: 'sp-01',
        code: 'SP_01',
        title: 'Room1',
        cells: {
          spaceArea: { value: '500', disabled: true, attribution: siteAttribution },
          wattPerFixture: { value: '' },
          fixtureCount: { value: '' },
        },
      },
      {
        id: 'sp-02',
        code: 'SP_02',
        title: 'Room2',
        cells: {
          spaceArea: { value: '' },
          wattPerFixture: { value: '' },
          fixtureCount: { value: '' },
        },
      },
      {
        id: 'sp-03',
        code: 'SP_03',
        title: 'Room3',
        cells: {
          spaceArea: { value: '500', disabled: true },
          wattPerFixture: { value: '' },
          fixtureCount: { value: '' },
        },
      },
    ],
  }
}

export const gemLandscapeWaterCredit: GemCredit = {
  id: 'gem-p6-landscape-water',
  code: 'P6',
  title: 'Landscape Area Water Consumption',
  pointsLabel: '2 pts',
  methodologyTitle: 'Calculations & methodology',
  methodologyBody:
    'Plant native / adaptive / drought-tolerant species to reduce landscape water demand. Potted plants cannot be considered. The plant list must be approved by the landscape architect or project architect.',
  calculators: [
    landscapeAreaCalculator('landscape-1'),
    landscapeAreaCalculator('landscape-2'),
    rainwaterFixturesCalculator('rainwater', 'landscape-1'),
  ],
}

export const gemCalculatorScreenTitle = 'GEM Calculator'
