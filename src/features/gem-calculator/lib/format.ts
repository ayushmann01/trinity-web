/** Whole-number percent, matching the reference "12%" treatment. */
export function formatPercentage(percentage: number): string {
  if (!Number.isFinite(percentage)) return '0%'
  return `${Math.round(percentage)}%`
}

export function fillHelperTemplate(template: string, percentage: number): string {
  return template.replaceAll('{percentage}', formatPercentage(percentage))
}

const UNIT_LABELS: Record<string, string> = {
  m2: 'm²',
  m3: 'm³',
  pct: '%',
  sq_ft: 'sq ft',
  sq_m: 'm²',
  kld: 'kLD',
  kw: 'kW',
  kwh: 'kWh',
  w: 'W',
  mm: 'mm',
  days: 'days',
}

const KEY_UNIT_SUFFIXES = ['_m2', '_m3', '_kld', '_kw', '_pct', '_mm'] as const

export function formatUnitLabel(unit: string | null | undefined): string {
  if (unit == null) return ''
  const trimmed = unit.trim()
  if (!trimmed) return ''
  return UNIT_LABELS[trimmed] ?? trimmed.replace(/_/g, ' ')
}

export function isRawVarKey(value: string | null | undefined): boolean {
  if (!value) return true
  return /^[a-z][a-z0-9_]*$/.test(value.trim())
}

export function humanizeVarKey(key: string, unit?: string | null): string {
  let base = key
  for (const suffix of KEY_UNIT_SUFFIXES) {
    if (key.endsWith(suffix)) {
      base = key.slice(0, -suffix.length)
      break
    }
  }
  const label = base
    .split('_')
    .filter(Boolean)
    .map((part, index) =>
      index === 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part,
    )
    .join(' ')
  const unitLabel = formatUnitLabel(unit) || (key.endsWith('_m2') ? 'm²' : key.endsWith('_m3') ? 'm³' : '')
  if (unitLabel && !label.toLowerCase().includes(unitLabel.toLowerCase())) return `${label || key} (${unitLabel})`
  return label || key
}

export function displayVariableTitle(
  title: string | null | undefined,
  varKey: string,
  unit?: string | null,
): string {
  const trimmed = title?.trim() ?? ''
  if (!trimmed || trimmed === varKey || isRawVarKey(trimmed)) return humanizeVarKey(varKey, unit)
  return trimmed
}
