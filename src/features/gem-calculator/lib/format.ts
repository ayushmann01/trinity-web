/** Whole-number percent, matching the reference "12%" treatment. */
export function formatPercentage(percentage: number): string {
  if (!Number.isFinite(percentage)) return '0%'
  return `${Math.round(percentage)}%`
}

export function fillHelperTemplate(template: string, percentage: number): string {
  return template.replaceAll('{percentage}', formatPercentage(percentage))
}
