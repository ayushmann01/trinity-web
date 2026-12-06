import { useEffect } from 'react'
import { GemCalculatorPanel } from '@/features/gem-calculator/components/GemCalculatorPanel'
import type { GemCalculatorSavePayload, GemCredit } from '@/features/gem-calculator/types'

type GemCalculatorModalProps = {
  credit: GemCredit
  onClose: () => void
  onSave?: (payload: GemCalculatorSavePayload) => void
}

/** Full-screen GEM Calculator. Dismiss and Save both close it. Reset stays inside the panel. */
export function GemCalculatorModal({ credit, onClose, onSave }: GemCalculatorModalProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[80] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={credit.title}
      data-testid="gem-calculator-modal"
    >
      <GemCalculatorPanel
        credit={credit}
        onDismiss={onClose}
        onSave={(payload) => {
          onSave?.(payload)
          onClose()
        }}
      />
    </div>
  )
}
