import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { GemCalculatorModal } from '@/features/gem-calculator/components/GemCalculatorModal'
import { mapCalculatorResponse } from '@/features/gem-calculator/lib/mapCalculatorResponse'
import {
  landscapeCalculatorCreditEmpty,
  p9EmptyCalculatorCredit,
} from '@/features/gem-calculator/mock/calculatorApiFixture'
import { gemLandscapeWaterCredit } from '@/features/gem-calculator/mock/gemCalculatorMock'
import type { GemCalculatorSavePayload, GemCredit } from '@/features/gem-calculator/types'

/**
 * Preview entry for the GEM Calculator.
 * `?credit=p6` and `?credit=p9` render the first-open live GET shape used for
 * visual checks. Save confirms locally.
 */
export function GemCalculatorPage() {
  const [params] = useSearchParams()
  const [open, setOpen] = useState(true)
  const creditKey = params.get('credit')

  const mapped = useMemo<GemCredit>(() => {
    if (creditKey === 'p9') return mapCalculatorResponse(p9EmptyCalculatorCredit) ?? gemLandscapeWaterCredit
    if (creditKey === 'p6') {
      return mapCalculatorResponse(landscapeCalculatorCreditEmpty) ?? gemLandscapeWaterCredit
    }
    return gemLandscapeWaterCredit
  }, [creditKey])

  const onSave = (_payload: GemCalculatorSavePayload) => {
    toast.success('Calculator saved locally')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-100 px-6">
      <div className="text-center">
        <p className="text-sm text-neutral-500">GEM Calculator preview</p>
        {open ? null : (
          <button
            type="button"
            className="mt-3 text-sm font-medium text-neutral-800 underline"
            onClick={() => setOpen(true)}
          >
            Show calculator
          </button>
        )}
      </div>
      <GemCalculatorModal
        open={open}
        credit={mapped}
        allowRowEdits={creditKey === 'p9' || creditKey === 'p6'}
        onClose={() => setOpen(false)}
        onSave={onSave}
      />
    </div>
  )
}
