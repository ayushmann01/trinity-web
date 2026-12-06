import { type RefObject } from 'react'
import { useGetCalculatorQuery } from '@/features/gem-calculator/api/gemCalculatorApi'
import { GemCalculatorModal } from '@/features/gem-calculator/components/GemCalculatorModal'
import { placeholderCredit } from '@/features/gem-calculator/mock/calculatorCatalog'
import { mapCalculatorResponse } from '@/features/gem-calculator/lib/mapCalculatorResponse'
import type { GemCalculatorSavePayload } from '@/features/gem-calculator/types'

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
  returnFocusRef?: RefObject<HTMLElement | null>
}

export function LiveGemCalculatorModal({
  open,
  projectId,
  criteriaId,
  header,
  onClose,
  onSave,
  returnFocusRef,
}: LiveGemCalculatorModalProps) {
  const { data, isLoading, isError, isFetching, isUninitialized, refetch } =
    useGetCalculatorQuery({ projectId, criteriaId }, { skip: !open })
  const mapped = data ? mapCalculatorResponse(data) : null
  const credit =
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

  return (
    <GemCalculatorModal
      open={open}
      credit={credit}
      loadState={open ? loadState : 'ready'}
      onRetry={() => {
        void refetch()
      }}
      onClose={onClose}
      onSave={onSave}
      returnFocusRef={returnFocusRef}
    />
  )
}
