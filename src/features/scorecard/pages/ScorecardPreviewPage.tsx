import { useMemo } from 'react'
import { ProjectScorecardStep } from '@/features/projects/components/ProjectScorecardStep'
import { ProjectWizardShell } from '@/features/projects/components/ProjectWizardShell'
import { GRIHA_DESIGN_RECORDS } from '@/features/scorecard/data/grihaDesignCatalog'
import type { CriteriaNode, ProjectCriteriaResponse } from '@/features/scorecard/types'

/** Landscape Best Practices in the local GRIHA catalog. The catalog itself has no calculator ids yet. */
const LANDSCAPE_CRITERION_ID = 6700
/** Energy meters — preview stand-in for the C-P23-03 fixtures table. */
const ENERGY_METERS_CRITERION_ID = 6310

/**
 * Same scorecard step as the new-project wizard, with the local GRIHA catalog.
 * Calculator ids are attached here because `calc_definitions` is not in the catalog yet.
 * Open /preview/scorecard, then Calculator on Landscape Best Practices (C-P06-01)
 * or Energy meters (C-P23-03).
 */
export function ScorecardPreviewPage() {
  const criteria = useMemo<ProjectCriteriaResponse>(() => {
    const rows = GRIHA_DESIGN_RECORDS.map((row) =>
      row.id === LANDSCAPE_CRITERION_ID
        ? { ...row, calculator_id: ['C-P06-01'] }
        : row.id === ENERGY_METERS_CRITERION_ID
          ? { ...row, calculator_id: ['C-P23-03'] }
          : row,
    )
    return {
      certification: {
        certification_title: 'GRIHA',
        min_pts: 25,
        max_pts: 100,
      },
      criteria: rows as unknown as CriteriaNode[],
    }
  }, [])

  return (
    <ProjectWizardShell
      currentStep={3}
      onStepChange={() => {}}
      onSaveDraft={() => {}}
      onExit={() => {}}
      fillHeight
    >
      <ProjectScorecardStep
        onBack={() => {}}
        onNext={() => {}}
        onSaveDraft={() => {}}
        certificationName="GRIHA"
        criteriaOverride={criteria}
        initialCriterionId={LANDSCAPE_CRITERION_ID}
        calculatorMode="mock"
      />
    </ProjectWizardShell>
  )
}
