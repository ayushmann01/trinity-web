import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderNewProjectPage } from '@/test/utils'
import { emptyProjectProfile } from '@/features/projects/schemas/projectProfile'
import { emptyProjectCertification } from '@/features/projects/schemas/projectCertification'
import { emptyProjectTimeline } from '@/features/projects/schemas/projectTimeline'
import { buildScorecard } from '@/features/scorecard/lib/criteriaTree'
import { GRIHA_DESIGN_RECORDS } from '@/features/scorecard/data/grihaDesignCatalog'
import { landscapeCalculatorCreditComputed } from '@/features/gem-calculator/mock/calculatorApiFixture'
import type { CriteriaNode, ProjectCriteriaResponse } from '@/features/scorecard/types'
import type { CriteriaCatalogQueryArgs } from '@/features/scorecard/lib/mapCriteriaCatalog'
import type { Certification } from '@/features/projects/types'

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

const createProjectMock = vi.hoisted(() => vi.fn())
const createProjectImpl = vi.hoisted(() => ({
  current: (_body: unknown) =>
    Promise.resolve({ id: 'draft-1', name: 'Harbor Campus', certificationId: 'griha' }),
}))
const saveCalculatorMock = vi.hoisted(() => vi.fn())
const previewCalculatorMock = vi.hoisted(() => vi.fn())

const queryState = vi.hoisted(() => ({
  catalog: {
    isLoading: false,
    isError: false,
    payload: undefined as ProjectCriteriaResponse | undefined,
    lastArgs: undefined as CriteriaCatalogQueryArgs | undefined,
    skip: false,
  },
}))

const calculatorQuery = vi.hoisted(() => ({
  data: undefined as unknown,
}))

const queryStateCertifications = vi.hoisted(() => ({
  current: [] as Certification[],
}))

vi.mock('@/features/projects/api/projectsApi', () => ({
  useListCertificationsQuery: () => ({
    data: queryStateCertifications.current,
    isLoading: false,
    isError: false,
  }),
  useGetCertificationQuery: () => ({ data: undefined, isLoading: false, isError: false }),
  useGetProjectQuery: () => ({ data: undefined, isLoading: false, isError: false }),
  useCreateProjectMutation: () => [
    (body: unknown) => {
      createProjectMock(body)
      return { unwrap: () => createProjectImpl.current(body) }
    },
    { isLoading: false },
  ],
  useUpdateProjectMutation: () => [
    vi.fn(() => ({
      unwrap: () => Promise.resolve({ id: 'draft-1', name: 'Harbor Campus', certificationId: 'griha' }),
    })),
    { isLoading: false },
  ],
}))

vi.mock('@/features/stakeholders/api/stakeholdersApi', () => ({
  useListStakeholderBucketsQuery: () => ({ data: undefined, isLoading: false, isError: false }),
  useListStakeholderRolesQuery: () => ({ data: undefined, isLoading: false, isError: false }),
  useListStakeholdersQuery: () => ({ data: [], isLoading: false, isError: false }),
  useCreateStakeholderMutation: () => [vi.fn(), { isLoading: false }],
}))

vi.mock('@/features/gem-calculator/api/gemCalculatorApi', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/gem-calculator/api/gemCalculatorApi')>()
  return {
    ...actual,
    useGetCalculatorStatusQuery: () => ({ data: [], isLoading: false, isError: false }),
    useGetCalculatorQuery: () => ({
      data: calculatorQuery.data,
      isLoading: false,
      isError: false,
      isFetching: false,
      isUninitialized: false,
      refetch: vi.fn(),
    }),
    useSaveCalculatorInputsMutation: () => [saveCalculatorMock, { isLoading: false }],
    usePreviewCalculatorMutation: () => [previewCalculatorMock, { isLoading: false }],
    useApplyCalculatorMutation: () => [vi.fn(), { isLoading: false }],
  }
})

vi.mock('@/features/scorecard/api/scorecardApi', () => ({
  useGetCriteriaCatalogQuery: (args: CriteriaCatalogQueryArgs, opts?: { skip?: boolean }) => {
    queryState.catalog.lastArgs = args
    queryState.catalog.skip = Boolean(opts?.skip)
    if (opts?.skip) return { data: undefined, isLoading: false, isError: false }
    return {
      data: queryState.catalog.payload,
      isLoading: queryState.catalog.isLoading,
      isError: queryState.catalog.isError,
    }
  },
  useGetProjectCriteriaQuery: (_args: unknown, opts?: { skip?: boolean }) => ({
    data: opts?.skip ? undefined : queryState.catalog.payload,
    isLoading: false,
    isError: false,
  }),
  useSaveProjectCriteriaMutation: () => [
    vi.fn(() => ({ unwrap: () => Promise.resolve({ criteria: [] }) })),
    { isLoading: false },
  ],
}))

const grihaBenchmarks = [
  { targetId: 'C1_T1', targetTitle: 'GRIHA 1 Star', minPts: 25, maxPts: 40 },
  { targetId: 'C1_T4', targetTitle: 'GRIHA 4 Star', minPts: 71, maxPts: 85 },
]

const grihaCatalog: Certification = {
  id: 'griha',
  name: 'GRIHA',
  shortName: 'GRIHA',
  typologies: [],
  versions: [
    {
      id: 'v2019',
      name: 'v.2019',
      categories: [
        {
          id: 'new-buildings',
          name: 'New Buildings',
          certificationDataId: 1,
          benchmarks: grihaBenchmarks,
        },
      ],
    },
  ],
}

function attachCalculator(payload: ProjectCriteriaResponse, id: number): ProjectCriteriaResponse {
  const walk = (nodes: CriteriaNode[] = []): CriteriaNode[] =>
    nodes.map((node) => ({
      ...node,
      calculator_id: node.id === id ? ['C-P06-01'] : node.calculator_id,
      children: walk(node.children),
    }))
  return { ...payload, criteria: walk(payload.criteria) }
}

function grihaPayload(): ProjectCriteriaResponse {
  const scored = buildScorecard({
    rows: GRIHA_DESIGN_RECORDS,
    projectTypology: null,
    attemptedYesIds: [],
    maybeIds: [],
    targetMinPts: 25,
    targetMaxPts: 100,
  })
  return attachCalculator(
    {
      certification: {
        certification_id: 'C1',
        version_id: 'C1_V1',
        certification_title: 'GRIHA',
        min_pts: 25,
        max_pts: 100,
      },
      summary: scored.summary,
      criteria: scored.criteria,
    },
    6200,
  )
}

function renderWizardScorecard() {
  return renderNewProjectPage({
    preloadedState: {
      projectDraft: {
        currentStep: 3,
        profile: { ...emptyProjectProfile, name: 'Harbor Campus' },
        certification: {
          ...emptyProjectCertification,
          certificationId: 'griha',
          versionId: 'v2019',
          targetRatingId: 'C1_T4',
        },
        timeline: emptyProjectTimeline,
        project: { name: 'Harbor Campus' },
      },
    },
  })
}

describe('wizard calculator live save', () => {
  beforeEach(() => {
    queryState.catalog.isLoading = false
    queryState.catalog.isError = false
    queryState.catalog.payload = grihaPayload()
    queryState.catalog.lastArgs = undefined
    queryState.catalog.skip = false
    queryStateCertifications.current = [grihaCatalog]
    calculatorQuery.data = landscapeCalculatorCreditComputed
    createProjectMock.mockClear()
    createProjectImpl.current = () =>
      Promise.resolve({ id: 'draft-1', name: 'Harbor Campus', certificationId: 'griha' })
    saveCalculatorMock.mockReset()
    previewCalculatorMock.mockReset()
    saveCalculatorMock.mockReturnValue({
      unwrap: () => Promise.resolve(landscapeCalculatorCreditComputed),
    })
    previewCalculatorMock.mockReturnValue({
      unwrap: () => Promise.resolve({ results: [] }),
    })
  })

  it('saves the draft once, opens the live modal, and PUTs landscape_natural_m2', async () => {
    const user = userEvent.setup()
    const { toast } = await import('sonner')
    renderWizardScorecard()

    expect(screen.getByTestId('calculator-6200')).toBeInTheDocument()
    await user.click(screen.getByTestId('calculator-6200'))

    await waitFor(() => expect(createProjectMock).toHaveBeenCalledOnce())
    const dialog = await screen.findByTestId('gem-calculator-modal')
    expect(dialog).toHaveAttribute('data-calculator-mode', 'live')

    const area = screen.getByTestId('field-landscape_natural_m2')
    await user.clear(area)
    await user.type(area, '900')
    await user.click(screen.getByTestId('gem-save'))

    await waitFor(() => expect(saveCalculatorMock).toHaveBeenCalledOnce())
    const arg = saveCalculatorMock.mock.calls[0]?.[0] as {
      projectId: string
      payload: { values: Array<{ var_key: string; value: unknown }> }
    }
    expect(arg.projectId).toBe('draft-1')
    expect(arg.payload.values.some((item) => item.var_key === 'landscape_natural_m2')).toBe(true)
    expect(toast.success).not.toHaveBeenCalledWith('Calculator saved locally')
  })

  it('does not create a second draft when Calculator is clicked twice', async () => {
    const user = userEvent.setup()
    let release!: (project: { id: string; name: string; certificationId: string }) => void
    createProjectImpl.current = () =>
      new Promise((resolve) => {
        release = resolve
      })

    renderWizardScorecard()
    const button = screen.getByTestId('calculator-6200')
    await user.click(button)
    expect(await screen.findByTestId('calculator-6200')).toHaveTextContent('Saving…')
    expect(screen.getByTestId('calculator-6200')).toBeDisabled()
    expect(createProjectMock).toHaveBeenCalledOnce()

    release({ id: 'draft-1', name: 'Harbor Campus', certificationId: 'griha' })
    await waitFor(() =>
      expect(screen.getByTestId('gem-calculator-modal')).toHaveAttribute(
        'data-calculator-mode',
        'live',
      ),
    )
    expect(createProjectMock).toHaveBeenCalledOnce()
  })

  it('shows an error and does not open the mock modal when draft save fails', async () => {
    const user = userEvent.setup()
    const { toast } = await import('sonner')
    createProjectImpl.current = () => Promise.reject({ data: { message: 'Draft save failed' } })

    renderWizardScorecard()
    await user.click(screen.getByTestId('calculator-6200'))

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Draft save failed'))
    expect(screen.queryByTestId('gem-calculator-modal')).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(saveCalculatorMock).not.toHaveBeenCalled()
  })
})
