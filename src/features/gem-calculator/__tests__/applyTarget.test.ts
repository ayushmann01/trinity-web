import { describe, expect, it } from 'vitest'
import { applyTargetForCredit, canApplyCredit } from '@/features/gem-calculator/lib/applyTarget'
import { mapCalculatorResponse } from '@/features/gem-calculator/lib/mapCalculatorResponse'
import {
  landscapeCalculatorCreditComputed,
  landscapeCalculatorCreditReady,
} from '@/features/gem-calculator/mock/calculatorApiFixture'

describe('applyTargetForCredit', () => {
  it('hides apply when the result is missing, 0 points, or the form is dirty', () => {
    const computed = mapCalculatorResponse(landscapeCalculatorCreditComputed)
    const ready = mapCalculatorResponse(landscapeCalculatorCreditReady)
    expect(applyTargetForCredit(computed)).toBeNull()
    expect(canApplyCredit(computed, false)).toBe(false)
    expect(canApplyCredit(ready, true)).toBe(false)
    expect(applyTargetForCredit(ready)?.id).toBe('C-P06-01')
    expect(canApplyCredit(ready, false)).toBe(true)
  })
})
