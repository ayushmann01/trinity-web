import {
  fixturesCalculatorCredit,
  landscapeCalculatorCreditComputed,
} from '@/features/gem-calculator/mock/calculatorApiFixture'
import { landscapeAreaCalculator } from '@/features/gem-calculator/mock/gemCalculatorMock'
import { mapCalculatorResponse } from '@/features/gem-calculator/lib/mapCalculatorResponse'
import type {
  GemCalculatorSection,
  GemCredit,
  LandscapeAreaCalculator,
} from '@/features/gem-calculator/types'

/**
 * Preview stand-in keyed by calc_id. Layout comes from the API fixtures:
 * C-P06-01 is landscape fields, C-P23-03 is the fixtures table.
 * Unknown ids still open a generic card so the scorecard button always has
 * somewhere to go. Live scorecard loads GET /calculator instead of this map.
 */

const FALLBACK_METHODOLOGY =
  'Values shown here are mock calculator inputs until project calculator data is available.'

/** Legacy rows stored ids with underscores (`C_P03_01`). Definitions use hyphens. */
export function normalizeCalcId(id: string): string {
  return id.trim().replace(/_/g, '-')
}

function sectionFromCredit(
  creditDto: Parameters<typeof mapCalculatorResponse>[0],
  calcId: string,
): GemCalculatorSection | null {
  const mapped = mapCalculatorResponse(creditDto)
  return mapped?.calculators.find((section) => section.id === calcId) ?? null
}

const knownCalculators: Record<string, () => GemCalculatorSection | null> = {
  'C-P06-01': () => sectionFromCredit(landscapeCalculatorCreditComputed, 'C-P06-01'),
  'C-P23-03': () => sectionFromCredit(fixturesCalculatorCredit, 'C-P23-03'),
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
  const known = knownCalculators[id]?.()
  if (known) return known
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
    if (sourceIsPresent || !section.percentageFromCalculatorId) return section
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

export function placeholderCredit(input: {
  id: string
  code: string
  title: string
  pointsLabel: string
  methodologyBody?: string | null
}): GemCredit {
  return {
    id: input.id,
    code: input.code,
    title: input.title,
    pointsLabel: input.pointsLabel,
    methodologyTitle: 'Calculations & methodology',
    methodologyBody: input.methodologyBody?.trim() || FALLBACK_METHODOLOGY,
    calculators: [],
  }
}
