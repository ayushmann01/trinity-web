import { useState } from 'react'
import { toast } from 'sonner'
import { GemCalculatorModal } from '@/features/gem-calculator/components/GemCalculatorModal'
import { gemLandscapeWaterCredit } from '@/features/gem-calculator/mock/gemCalculatorMock'
import type { GemCalculatorSavePayload } from '@/features/gem-calculator/types'

/**
 * Preview entry for the GEM Calculator.
 * The dialog opens over a neutral page. Save confirms locally — there is no
 * calculator API yet. The payload is the seam a later endpoint should accept.
 */
export function GemCalculatorPage() {
  const [open, setOpen] = useState(true)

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
        credit={gemLandscapeWaterCredit}
        onClose={() => setOpen(false)}
        onSave={onSave}
      />
    </div>
  )
}
