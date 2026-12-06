import {
  landscapeAreaCalculator,
  rainwaterFixturesCalculator,
} from '@/features/gem-calculator/mock/gemCalculatorMock'
import type {
  GemCalculatorSection,
  GemCredit,
  LandscapeAreaCalculator,
} from '@/features/gem-calculator/types'

/**
 * Stand-in for `calc_definitions` / `calc_variables`.
 *
 * `criteria_data.calculator_id` is a text array. Each id becomes one calculator
 * card. Known ids reuse the P6 landscape and rainwater mocks. Anything else
 * still opens a generic card titled with the id, so the scorecard button always
 * has somewhere to go. Swap this map for the calculator API later.
 */

const FALLBACK_METHODOLOGY =
  'Values shown here are mock calculator inputs until project calculator data is available.'

/** Legacy rows stored ids with underscores (`C_P03_01`). Definitions use hyphens. */
export function normalizeCalcId(id: string): string {
  return id.trim().replace(/_/g, '-')
}

const knownCalculators: Record<string, (id: string) => GemCalculatorSection> = {
  'C-P09-01': (id) => landscapeAreaCalculator(id),
  'C-P09-02': (id) => rainwaterFixturesCalculator(id, 'C-P09-01'),
}

function genericCalculator(id: string): LandscapeAreaCalculator {
  const base = landscapeAreaCalculator(id)
  return {
    ...base,
    title: id,
    howItWorks:
      'Mock calculator for this id. The percentage is measured area divided by total site area until a definition is available for this calculator.',
    fields: [
      base.fields[0]!,
      {
        id: `${id}-area`,
        label: 'Measured area',
        value: '450',
        role: 'landscapeArea',
      },
    ],
  }
}

export function sectionForCalcId(rawId: string): GemCalculatorSection {
  const id = normalizeCalcId(rawId) || rawId.trim() || 'calculator'
  const known = knownCalculators[id]
  if (known) return known(id)
  return genericCalculator(id)
}

/** One section per id. Underscore and hyphen forms of the same id collapse. */
export function calculatorsForIds(rawIds: string[]): GemCalculatorSection[] {
  const seen = new Set<string>()
  const sections: GemCalculatorSection[] = []
  for (const raw of rawIds) {
    const id = normalizeCalcId(raw)
    if (!id || seen.has(id)) continue
    seen.add(id)
    sections.push(sectionForCalcId(id))
  }

  const landscape = sections.find((section) => section.kind === 'landscape-area')
  if (!landscape) return sections

  return sections.map((section) => {
    if (section.kind !== 'fixtures') return section
    const sourceIsPresent = sections.some((item) => item.id === section.percentageFromCalculatorId)
    if (sourceIsPresent) return section
    return { ...section, percentageFromCalculatorId: landscape.id }
  })
}

export function creditFromCalculatorIds(input: {
  id: string
  code: string
  title: string
  pointsLabel: string
  methodologyBody?: string | null
  calculatorIds: string[]
}): GemCredit | null {
  const calculators = calculatorsForIds(input.calculatorIds)
  if (calculators.length === 0) return null
  const methodology = input.methodologyBody?.trim()
  return {
    id: input.id,
    code: input.code,
    title: input.title,
    pointsLabel: input.pointsLabel,
    methodologyTitle: 'Calculations & methodology',
    methodologyBody: methodology || FALLBACK_METHODOLOGY,
    calculators,
  }
}
