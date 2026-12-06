import { useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useAppDispatch } from '@/shared/hooks/redux'
import { useGetProjectQuery } from '@/features/projects/api/projectsApi'
import { ProjectScorecardStep } from '@/features/projects/components/ProjectScorecardStep'
import { mapProjectResponseToDraft } from '@/features/projects/lib/mapProjectDraftApi'
import { apiErrorMessage } from '@/features/projects/lib/saveWizardDraft'
import { persistProjectDraft } from '@/features/projects/state/projectDraftSlice'
import {
  useGetProjectCriteriaQuery,
  useSaveProjectCriteriaMutation,
} from '@/features/scorecard/api/scorecardApi'

export function ScorecardPage() {
  const { projectId = '' } = useParams()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const hydratedId = useRef<string | null>(null)
  const [ready, setReady] = useState(false)
  const {
    data: project,
    isLoading: loadingProject,
    isError: projectError,
  } = useGetProjectQuery(projectId, { skip: !projectId })
  const { data: criteria, isLoading: loadingCriteria } = useGetProjectCriteriaQuery(
    { projectId },
    { skip: !projectId },
  )
  const [saveCriteria] = useSaveProjectCriteriaMutation()

  /* eslint-disable react-hooks/set-state-in-effect -- hydrate the wizard draft from this project */
  useLayoutEffect(() => {
    if (!projectId || !project) return
    if (loadingCriteria) return
    if (hydratedId.current === projectId) {
      setReady(true)
      return
    }
    const mapped = mapProjectResponseToDraft(project, {
      scorecard: {
        attemptedIds: criteria?.attempted_ids ?? [],
        maybeIds: criteria?.maybe_ids ?? [],
      },
    })
    dispatch(
      persistProjectDraft({
        profile: mapped.profile,
        certification: mapped.certification,
        scorecard: mapped.scorecard,
        project: { ...mapped.project, id: projectId },
      }),
    )
    hydratedId.current = projectId
    setReady(true)
  }, [criteria, dispatch, loadingCriteria, project, projectId])
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!projectId) {
    return (
      <p className="text-sm text-neutral-500" data-testid="project-scorecard-missing">
        Missing project.
      </p>
    )
  }

  if (loadingProject || loadingCriteria || !ready) {
    return (
      <div className="text-sm text-neutral-500" data-testid="project-scorecard-loading">
        Loading...
      </div>
    )
  }

  if (projectError || !project) {
    return (
      <p className="text-sm text-neutral-500" data-testid="project-scorecard-error">
        Could not load this scorecard.
      </p>
    )
  }

  return (
    <div className="flex min-h-[calc(100vh-7rem)] flex-col" data-testid="project-scorecard-page">
      <ProjectScorecardStep
        projectId={projectId}
        calculatorMode="live"
        layout="project"
        certificationName={project.certificationTitle}
        onBack={() => navigate(`/app/projects/${projectId}`)}
        onNext={() => navigate(`/app/projects/${projectId}`)}
        onSaveDraft={(scorecard) => {
          void (async () => {
            try {
              await saveCriteria({
                projectId,
                attemptedIds: scorecard.attemptedIds,
                maybeIds: scorecard.maybeIds,
              }).unwrap()
              toast.success('Scorecard saved')
            } catch (error) {
              toast.error(apiErrorMessage(error, 'Failed to save'))
            }
          })()
        }}
      />
    </div>
  )
}
