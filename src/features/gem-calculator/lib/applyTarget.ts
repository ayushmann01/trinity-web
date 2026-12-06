import type { GemCalculatorSection, GemCredit } from '@/features/gem-calculator/types'

export function applyTargetForCredit(
  credit: GemCredit | null | undefined,
): GemCalculatorSection | null {
  if (!credit) return null
  return (
    [...credit.calculators].reverse().find((calculator) => {
      const result = calculator.liveResult
      return result?.status === 'OK' && (result.points ?? 0) > 0 && Boolean(result.inputHash)
    }) ?? null
  )
}

export function canApplyCredit(credit: GemCredit | null | undefined, dirty: boolean): boolean {
  if (dirty) return false
  return applyTargetForCredit(credit) != null
}
