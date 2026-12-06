import { toast } from 'sonner'
import { GemCalculatorPanel } from '@/features/gem-calculator/components/GemCalculatorPanel'
import {
  gemCalculatorScreenTitle,
  gemLandscapeWaterCredit,
} from '@/features/gem-calculator/mock/gemCalculatorMock'
import type { GemCalculatorSavePayload } from '@/features/gem-calculator/types'

/**
 * Preview entry for the GEM Calculator.
 * Save confirms locally — there is no calculator API yet. The payload is the
 * seam a later endpoint should accept.
 */
export function GemCalculatorPage() {
  const onSave = (_payload: GemCalculatorSavePayload) => {
    toast.success('Calculator saved locally')
  }

  return (
    <GemCalculatorPanel
      credit={gemLandscapeWaterCredit}
      screenTitle={gemCalculatorScreenTitle}
      onSave={onSave}
    />
  )
}
