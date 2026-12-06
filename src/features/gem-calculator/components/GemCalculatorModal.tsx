import { type RefObject } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import {
  GemCalculatorPanel,
  type CalculatorLoadState,
} from '@/features/gem-calculator/components/GemCalculatorPanel'
import type {
  GemCalculatorDraft,
  GemCalculatorSavePayload,
  GemCredit,
} from '@/features/gem-calculator/types'
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from '@/shared/ui/dialog'

type GemCalculatorModalProps = {
  open: boolean
  credit: GemCredit
  onClose: () => void
  onSave?: (payload: GemCalculatorSavePayload) => void
  loadState?: CalculatorLoadState
  onRetry?: () => void
  /** Focus returns here when the dialog closes. */
  returnFocusRef?: RefObject<HTMLElement | null>
  closeOnSave?: boolean
  onRequestClose?: () => void
  onDraftChange?: (draft: GemCalculatorDraft) => void
  fieldErrors?: Record<string, string>
  busy?: boolean
  canApply?: boolean
  applying?: boolean
  onApplyYes?: () => void
  onApplyMaybe?: () => void
  saveLabel?: string
  allowRowEdits?: boolean
  panelKey?: string | number
  /** `live` marks the hosted API modal; preview pages keep the default mock. */
  calculatorMode?: 'live' | 'mock'
}

function isPortaledPopover(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest('[data-radix-popper-content-wrapper]'))
}

/**
 * Calculator as an overlay on the page that opened it.
 * Esc, backdrop click, Dismiss, and Save all close it unless `closeOnSave` is
 * false or `onRequestClose` holds the dialog open. Reset stays inside the panel.
 */
export function GemCalculatorModal({
  open,
  credit,
  onClose,
  onSave,
  loadState,
  onRetry,
  returnFocusRef,
  closeOnSave = true,
  onRequestClose,
  onDraftChange,
  fieldErrors,
  busy,
  canApply,
  applying,
  onApplyYes,
  onApplyMaybe,
  saveLabel,
  allowRowEdits,
  panelKey,
  calculatorMode = 'mock',
}: GemCalculatorModalProps) {
  const requestClose = onRequestClose ?? onClose

  return (
    <Dialog open={open} onOpenChange={(next) => !next && requestClose()}>
      <DialogPortal>
        <DialogOverlay data-testid="gem-calculator-overlay" />
        <DialogPrimitive.Content
          data-testid="gem-calculator-modal"
          data-calculator-mode={calculatorMode}
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[calc(100%-2rem)] max-w-[640px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white p-0 shadow-lg outline-none"
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            const content = event.currentTarget
            if (content instanceof HTMLElement) content.focus()
          }}
          onInteractOutside={(event) => {
            if (isPortaledPopover(event.target)) event.preventDefault()
          }}
          onPointerDownOutside={(event) => {
            if (isPortaledPopover(event.target)) event.preventDefault()
          }}
          onCloseAutoFocus={(event) => {
            const trigger = returnFocusRef?.current
            if (!trigger) return
            event.preventDefault()
            trigger.focus()
          }}
        >
          <DialogTitle className="sr-only">{credit.title}</DialogTitle>
          <GemCalculatorPanel
            key={panelKey}
            credit={credit}
            loadState={loadState}
            onRetry={onRetry}
            onDismiss={requestClose}
            onDraftChange={onDraftChange}
            fieldErrors={fieldErrors}
            busy={busy}
            canApply={canApply}
            applying={applying}
            onApplyYes={onApplyYes}
            onApplyMaybe={onApplyMaybe}
            saveLabel={saveLabel}
            allowRowEdits={allowRowEdits}
            onSave={(payload) => {
              onSave?.(payload)
              if (closeOnSave) onClose()
            }}
          />
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  )
}
