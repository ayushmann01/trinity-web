import { baseApi } from '@/shared/api/baseApi'
import { mapCriteriaCatalogResponse } from '@/features/scorecard/lib/mapCriteriaCatalog'
import type {
  ApplyCalculatorArgs,
  CalculatorApplyDto,
  CalculatorCreditDto,
  CalculatorPreviewDto,
  CalculatorStatusDto,
  CalculatorWriteArgs,
  GetCalculatorArgs,
} from '@/features/gem-calculator/api/types'

export function calculatorPath(projectId: string, criteriaId: number, suffix = '') {
  return `/projects/${projectId}/criteria/${criteriaId}/calculator${suffix}`
}

export function calculatorStatusPath(projectId: string) {
  return `/projects/${projectId}/calculators/status`
}

function asCredit(raw: unknown): CalculatorCreditDto {
  return raw as CalculatorCreditDto
}

function asPreview(raw: unknown): CalculatorPreviewDto {
  const payload = raw as CalculatorPreviewDto | CalculatorPreviewDto['results']
  if (Array.isArray(payload)) return { results: payload }
  return { results: payload?.results ?? [] }
}

function asApply(raw: unknown): CalculatorApplyDto {
  const payload = (raw ?? {}) as Partial<CalculatorApplyDto>
  return {
    scorecard: mapCriteriaCatalogResponse(payload.scorecard ?? raw),
    result: payload.result as CalculatorApplyDto['result'],
  }
}

function asStatusList(raw: unknown): CalculatorStatusDto[] {
  return Array.isArray(raw) ? (raw as CalculatorStatusDto[]) : []
}

export const gemCalculatorApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCalculator: build.query<CalculatorCreditDto, GetCalculatorArgs>({
      query: ({ projectId, criteriaId }) => ({ url: calculatorPath(projectId, criteriaId) }),
      transformResponse: asCredit,
      providesTags: (_res, _err, { projectId, criteriaId }) => [
        { type: 'Calculator', id: `${projectId}:${criteriaId}` },
        { type: 'Calculator', id: projectId },
      ],
    }),
    getCalculatorStatus: build.query<CalculatorStatusDto[], { projectId: string }>({
      query: ({ projectId }) => ({ url: calculatorStatusPath(projectId) }),
      transformResponse: asStatusList,
      providesTags: (_res, _err, { projectId }) => [{ type: 'CalculatorStatus', id: projectId }],
    }),
    saveCalculatorInputs: build.mutation<CalculatorCreditDto, CalculatorWriteArgs>({
      query: ({ projectId, criteriaId, payload }) => ({
        url: calculatorPath(projectId, criteriaId, '/inputs'),
        method: 'PUT',
        body: payload,
      }),
      transformResponse: asCredit,
      async onQueryStarted({ projectId, criteriaId }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          dispatch(
            gemCalculatorApi.util.updateQueryData(
              'getCalculator',
              { projectId, criteriaId },
              () => data,
            ),
          )
        } catch {
          // leave cache to the invalidation below
        }
      },
      invalidatesTags: (_res, _err, { projectId }) => [
        { type: 'Calculator', id: projectId },
        { type: 'CalculatorStatus', id: projectId },
      ],
    }),
    previewCalculator: build.mutation<CalculatorPreviewDto, CalculatorWriteArgs>({
      query: ({ projectId, criteriaId, payload }) => ({
        url: calculatorPath(projectId, criteriaId, '/preview'),
        method: 'POST',
        body: payload,
      }),
      transformResponse: asPreview,
    }),
    applyCalculator: build.mutation<CalculatorApplyDto, ApplyCalculatorArgs>({
      query: ({ projectId, criteriaId, calc_id, attempt_state, input_hash }) => ({
        url: calculatorPath(projectId, criteriaId, '/apply'),
        method: 'POST',
        body: { calc_id, attempt_state, input_hash },
      }),
      transformResponse: asApply,
      invalidatesTags: (_res, _err, { projectId, criteriaId }) => [
        { type: 'Scorecard', id: `${projectId}-criteria` },
        { type: 'Scorecard', id: projectId },
        { type: 'Calculator', id: `${projectId}:${criteriaId}` },
        { type: 'Calculator', id: projectId },
        { type: 'CalculatorStatus', id: projectId },
      ],
    }),
  }),
  overrideExisting: false,
})

export const {
  useGetCalculatorQuery,
  useGetCalculatorStatusQuery,
  useSaveCalculatorInputsMutation,
  usePreviewCalculatorMutation,
  useApplyCalculatorMutation,
} = gemCalculatorApi
