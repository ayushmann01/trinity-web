import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { toast } from 'sonner'
import {
  useApplyCalculatorMutation,
  useGetCalculatorQuery,
  usePreviewCalculatorMutation,
  useSaveCalculatorInputsMutation,
} from '@/features/gem-calculator/api/gemCalculatorApi'
import {
  calculatorErrorMessage,
  calculatorFieldErrors,
  isCalculatorNothingToApplyError,
  isCalculatorStaleError,
} from '@/features/gem-calculator/api/errors'
import type { CalculatorPreviewResultDto } from '@/features/gem-calculator/api/types'
import { GemCalculatorModal } from '@/features/gem-calculator/components/GemCalculatorModal'
import { applyTargetForCredit, canApplyCredit } from '@/features/gem-calculator/lib/applyTarget'
import {
  applyPreviewResults,
  mapCalculatorResponse,
} from '@/features/gem-calculator/lib/mapCalculatorResponse'
import { toInputPayload } from '@/features/gem-calculator/lib/toInputPayload'
import { placeholderCredit } from '@/features/gem-calculator/mock/calculatorCatalog'
import type { AttemptApplyState, GemCalculatorDraft, GemCalculatorSavePayload } from '@/features/gem-calculator/types'
import type { ProjectCriteriaResponse } from '@/features/scorecard/types'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog'

type LiveGemCalculatorModalProps = {
  open: boolean
  projectId: string
  criteriaId: number
  header: {
    code: string
    title: string
    pointsLabel: string
    description?: string | null
  }
  onClose: () => void
  onSave?: (payload: GemCalculatorSavePayload) => void
  onApplied?: (scorecard: ProjectCriteriaResponse) => void
  returnFocusRef?: RefObject<HTMLElement | null>
}

const PREVIEW_MS = 400

export function LiveGemCalculatorModal({
  open,
  projectId,
  criteriaId,
  header,
  onClose,
  onSave,
  onApplied,
  returnFocusRef,
}: LiveGemCalculatorModalProps) {
  const { data, isLoading, isError, isFetching, isUninitialized, refetch } =
    useGetCalculatorQuery({ projectId, criteriaId }, { skip: !open })
  const [save, saveState] = useSaveCalculatorInputsMutation()
  const [preview] = usePreviewCalculatorMutation()
  const [apply, applyState] = useApplyCalculatorMutation()

  const [previewResults, setPreviewResults] = useState<CalculatorPreviewResultDto[] | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [dirty, setDirty] = useState(false)
  const [confirmDismiss, setConfirmDismiss] = useState(false)
  const [session, setSession] = useState(0)

  const draftRef = useRef<GemCalculatorDraft | null>(null)
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastPreviewKey = useRef('')

  const mapped = data ? mapCalculatorResponse(data) : null
  const displayed = useMemo(() => {
    if (!mapped) return null
    if (!previewResults) return mapped
    return applyPreviewResults(mapped, previewResults, dirty ? 'Not saved' : undefined)
  }, [mapped, previewResults, dirty])

  const credit =
    displayed ??
    mapped ??
    placeholderCredit({
      id: String(criteriaId),
      code: header.code,
      title: header.title,
      pointsLabel: header.pointsLabel,
      methodologyBody: header.description,
    })

  const waiting = open && (isUninitialized || isLoading || (isFetching && !data))
  const loadState = waiting
    ? 'loading'
    : isError
      ? 'error'
      : !mapped || mapped.calculators.length === 0
        ? 'empty'
        : 'ready'

  const clearPreviewTimer = () => {
    if (previewTimer.current) {
      clearTimeout(previewTimer.current)
      previewTimer.current = null
    }
  }

  const resetSession = () => {
    clearPreviewTimer()
    setPreviewResults(null)
    setFieldErrors({})
    setDirty(false)
    setConfirmDismiss(false)
    draftRef.current = null
    lastPreviewKey.current = ''
  }

  useEffect(() => () => clearPreviewTimer(), [])

  const runPreview = useCallback(
    async (draft: GemCalculatorDraft) => {
      try {
        const result = await preview({
          projectId,
          criteriaId,
          payload: toInputPayload(draft.credit, draft.values, draft.removedRows),
        }).unwrap()
        setPreviewResults(result.results)
      } catch (error) {
        const fields = calculatorFieldErrors(error)
        if (Object.keys(fields).length) setFieldErrors(fields)
      }
    },
    [preview, projectId, criteriaId],
  )

  const onDraftChange = useCallback(
    (draft: GemCalculatorDraft) => {
      draftRef.current = draft
      setDirty(draft.dirty)
      const key = JSON.stringify({ values: draft.values, removedRows: draft.removedRows })
      if (key === lastPreviewKey.current) return
      lastPreviewKey.current = key
      if (!draft.dirty) return
      clearPreviewTimer()
      previewTimer.current = setTimeout(() => {
        void runPreview(draft)
      }, PREVIEW_MS)
    },
    [runPreview],
  )

  const requestClose = () => {
    if (dirty) {
      setConfirmDismiss(true)
      return
    }
    resetSession()
    onClose()
  }

  const handleSave = async (payload: GemCalculatorSavePayload) => {
    if (!mapped) return
    const draft = draftRef.current
    clearPreviewTimer()
    setFieldErrors({})
    try {
      await save({
        projectId,
        criteriaId,
        payload: toInputPayload(
          draft?.credit ?? mapped,
          payload.values,
          payload.removedRows ?? draft?.removedRows ?? [],
        ),
      }).unwrap()
      setDirty(false)
      setPreviewResults(null)
      setSession((value) => value + 1)
      toast.success('Calculator saved')
      onSave?.(payload)
    } catch (error) {
      const fields = calculatorFieldErrors(error)
      if (Object.keys(fields).length) {
        setFieldErrors(fields)
        return
      }
      toast.error(calculatorErrorMessage(error, 'Could not save calculator'))
    }
  }

  const handleApply = async (attemptState: AttemptApplyState) => {
    const source = displayed ?? mapped
    const target = applyTargetForCredit(source)
    const inputHash = target?.liveResult?.inputHash
    if (!target || !inputHash) return
    try {
      const result = await apply({
        projectId,
        criteriaId,
        calc_id: target.id,
        attempt_state: attemptState,
        input_hash: inputHash,
      }).unwrap()
      toast.success(`Applied as ${attemptState}`)
      onApplied?.(result.scorecard)
      setPreviewResults(null)
      setSession((value) => value + 1)
      void refetch()
    } catch (error) {
      if (isCalculatorStaleError(error)) {
        toast.error(calculatorErrorMessage(error, 'Result is stale'))
        setPreviewResults(null)
        setSession((value) => value + 1)
        void refetch()
        return
      }
      if (isCalculatorNothingToApplyError(error)) {
        toast.error(calculatorErrorMessage(error, 'Nothing to apply'))
        return
      }
      toast.error(calculatorErrorMessage(error, 'Could not apply calculator'))
    }
  }

  return (
    <>
      <GemCalculatorModal
        open={open}
        credit={credit}
        calculatorMode="live"
        loadState={open ? loadState : 'ready'}
        panelKey={`${criteriaId}-${session}-${mapped ? 'ready' : 'wait'}`}
        closeOnSave={false}
        allowRowEdits
        onRetry={() => {
          void refetch()
        }}
        onClose={onClose}
        onRequestClose={requestClose}
        onSave={(payload) => {
          void handleSave(payload)
        }}
        onDraftChange={onDraftChange}
        fieldErrors={fieldErrors}
        busy={saveState.isLoading}
        canApply={canApplyCredit(displayed ?? mapped, dirty)}
        applying={applyState.isLoading}
        onApplyYes={() => {
          void handleApply('YES')
        }}
        onApplyMaybe={() => {
          void handleApply('MAYBE')
        }}
        saveLabel={saveState.isLoading ? 'Saving…' : 'Save'}
        returnFocusRef={returnFocusRef}
      />
      <AlertDialog open={confirmDismiss} onOpenChange={setConfirmDismiss}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have edits that have not been saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                resetSession()
                onClose()
              }}
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
