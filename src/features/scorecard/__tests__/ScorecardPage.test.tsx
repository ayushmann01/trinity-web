import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithStore } from '@/test/utils'
import { ScorecardPage } from '@/features/scorecard/pages/ScorecardPage'
import { buildScorecard } from '@/features/scorecard/lib/criteriaTree'
import { GRIHA_DESIGN_RECORDS } from '@/features/scorecard/data/grihaDesignCatalog'
import { landscapeCalculatorCreditComputed } from '@/features/gem-calculator/mock/calculatorApiFixture'
import type { CriteriaNode, ProjectCriteriaResponse } from '@/features/scorecard/types'
import type { Certification, Project } from '@/features/projects/types'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const saveCalculatorMock = vi.hoisted(() => vi.fn())
const previewCalculatorMock = vi.hoisted(() => vi.fn())
const createProjectMock = vi.hoisted(() => vi.fn())

const queryState = vi.hoisted(() => ({
  project: undefined as Project | undefined,
  criteria: undefined as ProjectCriteriaResponse | undefined,
  certifications: [] as Certification[],
  calculator: undefined as unknown,
}))

vi.mock('@/features/projects/api/projectsApi', () => ({
  useListCertificationsQuery: () => ({
    data: queryState.certifications,
    isLoading: false,
    isError: false,
  }),
  useGetCertificationQuery: () => ({ data: undefined, isLoading: false, isError: false }),
  useGetProjectQuery: (_id: string, opts?: { skip?: boolean }) => ({
    data: opts?.skip ? undefined : queryState.project,
    isLoading: false,
    isError: false,
  }),
  useCreateProjectMutation: () => [createProjectMock, { isLoading: false }],
  useUpdateProjectMutation: () => [vi.fn(), { isLoading: false }],
}))

vi.mock('@/features/gem-calculator/api/gemCalculatorApi', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/gem-calculator/api/gemCalculatorApi')>()
  return {
    ...actual,
    useGetCalculatorStatusQuery: () => ({ data: [], isLoading: false, isError: false }),
    useGetCalculatorQuery: () => ({
      data: queryState.calculator,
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
  useGetCriteriaCatalogQuery: (_args: unknown, opts?: { skip?: boolean }) => ({
    data: opts?.skip ? undefined : queryState.criteria,
    isLoading: false,
    isError: false,
  }),
  useGetProjectCriteriaQuery: (_args: unknown, opts?: { skip?: boolean }) => ({
    data: opts?.skip ? undefined : queryState.criteria,
    isLoading: false,
    isError: false,
  }),
  useSaveProjectCriteriaMutation: () => [
    vi.fn(() => ({ unwrap: () => Promise.resolve({ criteria: [] }) })),
    { isLoading: false },
  ],
}))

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
          benchmarks: [{ targetId: 'C1_T4', targetTitle: 'GRIHA 4 Star', minPts: 71, maxPts: 85 }],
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
      attempted_ids: [],
      maybe_ids: [],
    },
    6200,
  )
}

function renderScorecardRoute() {
  return renderWithStore(
    <Routes>
      <Route path="/app/projects/:projectId/scorecard" element={<ScorecardPage />} />
    </Routes>,
    { route: '/app/projects/proj-1/scorecard' },
  )
}

describe('project scorecard route', () => {
  beforeEach(() => {
    queryState.project = {
      id: 'proj-1',
      name: 'Harbor Campus',
      certificationId: 'griha',
      certificationVersionId: 'v2019',
      certificationTitle: 'GRIHA',
      targetId: 'C1_T4',
    }
    queryState.criteria = grihaPayload()
    queryState.certifications = [grihaCatalog]
    queryState.calculator = landscapeCalculatorCreditComputed
    createProjectMock.mockClear()
    saveCalculatorMock.mockReset()
    previewCalculatorMock.mockReset()
    saveCalculatorMock.mockReturnValue({
      unwrap: () => Promise.resolve(landscapeCalculatorCreditComputed),
    })
    previewCalculatorMock.mockReturnValue({
      unwrap: () => Promise.resolve({ results: [] }),
    })
  })

  it('opens the live calculator for the route project id', async () => {
    const user = userEvent.setup()
    renderScorecardRoute()

    expect(await screen.findByTestId('project-scorecard-page')).toBeInTheDocument()
    expect(screen.getByTestId('scorecard-step')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /back to project/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /next: timeline/i })).not.toBeInTheDocument()

    await user.click(screen.getByTestId('calculator-6200'))
    const dialog = await screen.findByTestId('gem-calculator-modal')
    expect(dialog).toHaveAttribute('data-calculator-mode', 'live')
    expect(createProjectMock).not.toHaveBeenCalled()

    await user.click(screen.getByTestId('gem-save'))
    await waitFor(() => expect(saveCalculatorMock).toHaveBeenCalledOnce())
    expect(saveCalculatorMock.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ projectId: 'proj-1', criteriaId: 6200 }),
    )
  })
})
