import type { CalculatorField, GemCalculatorValues } from '@/features/gem-calculator/types'

/** Parse a controlled input. Blank and non-numeric values contribute 0. */
export function parseArea(value: string | undefined): number {
  if (value == null) return 0
  const trimmed = value.trim()
  if (!trimmed) return 0
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : 0
}

/**
 * Landscape area percentage = landscape area / total site area, as a percent.
 * Returns 0 when the site area is missing or not positive.
 */
export function landscapeAreaPercentage(landscapeArea: number, totalSiteArea: number): number {
  if (!Number.isFinite(landscapeArea) || !Number.isFinite(totalSiteArea) || totalSiteArea <= 0) {
    return 0
  }
  return (landscapeArea / totalSiteArea) * 100
}

export function landscapeAreaTotal(fields: CalculatorField[], values: GemCalculatorValues): number {
  return fields
    .filter((field) => field.role === 'landscapeArea')
    .reduce((sum, field) => sum + parseArea(values.fields[field.id]), 0)
}

export function totalSiteArea(fields: CalculatorField[], values: GemCalculatorValues): number {
  const site = fields.find((field) => field.role === 'siteArea')
  if (!site) return 0
  return parseArea(values.fields[site.id])
}

export function percentageForFields(
  fields: CalculatorField[],
  values: GemCalculatorValues,
): number {
  return landscapeAreaPercentage(landscapeAreaTotal(fields, values), totalSiteArea(fields, values))
}
