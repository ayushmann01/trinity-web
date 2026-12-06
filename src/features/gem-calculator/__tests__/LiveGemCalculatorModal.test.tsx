import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LiveGemCalculatorModal } from '@/features/gem-calculator/components/LiveGemCalculatorModal'
import { landscapeCalculatorCreditComputed } from '@/features/gem-calculator/mock/calculatorApiFixture'
import { renderWithStore } from '@/test/utils'

const queryState = vi.hoisted(() => ({
  data: undefined as unknown,
  isLoading: false,
  isError: false,
  isFetching: false,
  isUninitialized: false,
  refetch: vi.fn(),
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
  }
})

const header = {
  code: 'P6',
  title: 'Landscape area',
  pointsLabel: '2 pts',
  description: 'Plant native species',
}

describe('LiveGemCalculatorModal', () => {
  it('loads GET calculator data into the dialog', () => {
    queryState.data = landscapeCalculatorCreditComputed
    queryState.isLoading = false
    queryState.isError = false
    queryState.isFetching = false
    queryState.isUninitialized = false

    renderWithStore(
      <LiveGemCalculatorModal
        open
        projectId="proj-1"
        criteriaId={15502}
        header={header}
        onClose={() => undefined}
      />,
    )

    expect(screen.getByRole('dialog', { name: 'Landscape area' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Landscape area percentage' })).toBeInTheDocument()
    expect(screen.getByTestId('C-P06-01-percentage')).toHaveTextContent('9%')
    expect(screen.getByTestId('field-site_area_m2')).toBeDisabled()
  })

  it('retries after a load error', async () => {
    const user = userEvent.setup()
    queryState.data = undefined
    queryState.isLoading = false
    queryState.isError = true
    queryState.isFetching = false
    queryState.isUninitialized = false
    queryState.refetch.mockClear()

    renderWithStore(
      <LiveGemCalculatorModal
        open
        projectId="proj-1"
        criteriaId={15502}
        header={header}
        onClose={() => undefined}
      />,
    )

    expect(screen.getByTestId('gem-calculator-error')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(queryState.refetch).toHaveBeenCalledOnce()
  })
})
