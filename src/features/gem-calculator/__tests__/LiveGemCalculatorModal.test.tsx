import { describe, expect, it, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LiveGemCalculatorModal } from '@/features/gem-calculator/components/LiveGemCalculatorModal'
import {
  landscapeCalculatorCreditComputed,
  landscapeCalculatorCreditReady,
  landscapePreviewResponse,
} from '@/features/gem-calculator/mock/calculatorApiFixture'
import { renderWithStore } from '@/test/utils'

const queryState = vi.hoisted(() => ({
  data: undefined as unknown,
  isLoading: false,
  isError: false,
  isFetching: false,
  isUninitialized: false,
  refetch: vi.fn(),
}))

const mutations = vi.hoisted(() => ({
  save: vi.fn(),
  preview: vi.fn(),
  apply: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock('@/features/gem-calculator/api/gemCalculatorApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/gem-calculator/api/gemCalculatorApi')>()
  return {
    ...actual,
    useGetCalculatorQuery: () => ({
      data: queryState.data,
      isLoading: queryState.isLoading,
      isError: queryState.isError,
      isFetching: queryState.isFetching,
      isUninitialized: queryState.isUninitialized,
      refetch: queryState.refetch,
    }),
    useSaveCalculatorInputsMutation: () => [mutations.save, { isLoading: false }],
    usePreviewCalculatorMutation: () => [mutations.preview, { isLoading: false }],
    useApplyCalculatorMutation: () => [mutations.apply, { isLoading: false }],
  }
})

const header = {
  code: 'P6',
  title: 'Landscape area',
  pointsLabel: '2 pts',
  description: 'Plant native species',
}

function renderLive() {
  return renderWithStore(
    <LiveGemCalculatorModal
      open
      projectId="proj-1"
      criteriaId={15502}
      header={header}
      onClose={() => undefined}
    />,
  )
}

describe('LiveGemCalculatorModal', () => {
  beforeEach(() => {
    queryState.data = landscapeCalculatorCreditComputed
    queryState.isLoading = false
    queryState.isError = false
    queryState.isFetching = false
    queryState.isUninitialized = false
    queryState.refetch.mockClear()
    mutations.save.mockReset()
    mutations.preview.mockReset()
    mutations.apply.mockReset()
    mutations.save.mockReturnValue({
      unwrap: () => Promise.resolve(landscapeCalculatorCreditComputed),
    })
    mutations.preview.mockReturnValue({
      unwrap: () => Promise.resolve(landscapePreviewResponse),
    })
    mutations.apply.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          scorecard: { attempted_ids: [15503], maybe_ids: [], criteria: [] },
          result: landscapeCalculatorCreditReady.calculators[0]!.result,
        }),
    })
  })

  it('loads GET calculator data into the dialog', () => {
    renderLive()

    expect(screen.getByRole('dialog', { name: 'Landscape area' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Landscape area percentage' })).toBeInTheDocument()
    expect(screen.getByTestId('C-P06-01-percentage')).toHaveTextContent('9%')
    expect(screen.getByTestId('field-site_area_m2')).toBeDisabled()
  })

  it('retries after a load error', async () => {
    const user = userEvent.setup()
    queryState.data = undefined
    queryState.isError = true

    renderLive()

    expect(screen.getByTestId('gem-calculator-error')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(queryState.refetch).toHaveBeenCalledOnce()
  })

  it('saves with PUT and keeps the dialog open', async () => {
    const user = userEvent.setup()
    renderLive()

    await user.click(screen.getByTestId('gem-save'))
    await waitFor(() => expect(mutations.save).toHaveBeenCalledOnce())
    const arg = mutations.save.mock.calls[0]?.[0] as {
      projectId: string
      criteriaId: number
      payload: { values: Array<{ var_key: string; value: unknown }> }
    }
    expect(arg.projectId).toBe('proj-1')
    expect(arg.criteriaId).toBe(15502)
    expect(arg.payload.values.some((item) => item.var_key === 'site_area_m2')).toBe(false)
    expect(screen.getByRole('dialog', { name: 'Landscape area' })).toBeInTheDocument()
  })

  it('hides Apply when the saved result is 0 points', () => {
    renderLive()
    expect(screen.queryByTestId('gem-apply-yes')).not.toBeInTheDocument()
    expect(screen.queryByTestId('gem-apply-maybe')).not.toBeInTheDocument()
  })

  it('applies YES with calc_id and input_hash', async () => {
    const user = userEvent.setup()
    queryState.data = landscapeCalculatorCreditReady
    renderLive()

    expect(screen.getByTestId('gem-apply-yes')).toBeInTheDocument()
    await user.click(screen.getByTestId('gem-apply-yes'))
    await waitFor(() => expect(mutations.apply).toHaveBeenCalledOnce())
    expect(mutations.apply.mock.calls[0]?.[0]).toEqual({
      projectId: 'proj-1',
      criteriaId: 15502,
      calc_id: 'C-P06-01',
      attempt_state: 'YES',
      input_hash: '9f2c',
    })
  })

  it('asks to re-save when apply returns 409 Result is stale', async () => {
    const user = userEvent.setup()
    const { toast } = await import('sonner')
    queryState.data = landscapeCalculatorCreditReady
    mutations.apply.mockReturnValue({
      unwrap: () => Promise.reject({ status: 409, data: { message: 'Result is stale' } }),
    })
    renderLive()

    await user.click(screen.getByTestId('gem-apply-yes'))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Result is stale'))
    expect(queryState.refetch).toHaveBeenCalled()
  })
})
