import { forwardRef, useCallback, useRef, useState, type ReactNode } from 'react'
import { Calculator, Paperclip } from 'lucide-react'
import { toast } from 'sonner'
import { AttemptToggle, ScoreBoxes } from '@/features/scorecard/components/AttemptToggle'
import { GemCalculatorModal } from '@/features/gem-calculator/components/GemCalculatorModal'
import { LiveGemCalculatorModal } from '@/features/gem-calculator/components/LiveGemCalculatorModal'
import { creditFromCalculatorIds } from '@/features/gem-calculator/mock/calculatorCatalog'
import type { CalculatorBadge } from '@/features/gem-calculator/lib/calculatorBadge'
import type { GemCalculatorSavePayload, GemCredit } from '@/features/gem-calculator/types'
import type { CriteriaNode, ProjectCriteriaResponse } from '@/features/scorecard/types'
import {
  aimText,
  calculatorIdsOf,
  checklistInstruction,
  chipCode,
  displayCode,
  displayTitle,
  hasCalculatorData,
  hasCriterionReferences,
  isChecklistParent,
  pointsLabel,
  referenceItems,
} from '@/features/scorecard/lib/formatCriteria'
import {
  isAlternativeBranch,
  isCountBasedParent,
  normalizeCriteriaState,
} from '@/features/scorecard/lib/criteriaTree'
import { cn } from '@/shared/lib/utils'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { Textarea } from '@/shared/ui/textarea'

export type ScorecardCalculatorMode = 'live' | 'mock'

type ScorecardTreeProps = {
  criteria: CriteriaNode[]
  notes: Record<string, string>
  expandedNotes: Set<number>
  onToggle: (id: number, clicked: 'YES' | 'MAYBE') => void
  onNoteChange: (id: number, note: string) => void
  onToggleNote: (id: number) => void
  isInactive: (node: CriteriaNode) => boolean
  selectedId: number | null
  projectId?: string
  /** Preview routes pass `mock`. The real app always uses `live` — never inferred from a missing project id. */
  calculatorMode?: ScorecardCalculatorMode
  onEnsureProject?: () => Promise<string | null>
  onCalculatorSave?: (payload: GemCalculatorSavePayload) => void
  onCalculatorApplied?: (scorecard: ProjectCriteriaResponse) => void
  calculatorBadges?: Record<number, CalculatorBadge>
}

/** Right panel: the selected top-level criterion and its descendants only. */
export function selectedRootCriteria(
  criteria: CriteriaNode[],
  selectedId: number | null,
): CriteriaNode[] {
  if (criteria.length === 0) return []
  const match = selectedId == null ? undefined : criteria.find((node) => node.id === selectedId)
  return [match ?? criteria[0]!]
}

export function ScorecardTree(props: ScorecardTreeProps) {
  const visible = selectedRootCriteria(props.criteria, props.selectedId)
  return (
    <div className="space-y-3" data-testid="scorecard-tree">
      {visible.map((node) => (
        <CriterionSection key={node.id} node={node} depth={0} {...props} />
      ))}
    </div>
  )
}

function criterionToggle(node: CriteriaNode): 'none' | 'interactive' | 'derived' {
  if (isAlternativeBranch(node)) return 'interactive'
  if (node.children.length === 0 && (node.selectable || node.mandatory)) return 'interactive'
  if (normalizeCriteriaState(node.criteria_state) === 'BRANCH' && node.children.length > 0) {
    return 'derived'
  }
  return 'none'
}

function CriterionSection({
  node,
  depth,
  ...props
}: ScorecardTreeProps & { node: CriteriaNode; depth: number }) {
  const checklist = isChecklistParent(node)
  const inactive = props.isInactive(node)
  const toggle = criterionToggle(node)
  const leafToggle = toggle !== 'none'

  return (
    <article
      id={`criterion-${node.id}`}
      data-testid={`criterion-${node.id}`}
      className={cn(inactive && 'opacity-60')}
    >
      {leafToggle ? (
        <CriterionHeader
          node={node}
          depth={depth}
          leafToggle={leafToggle}
          derived={toggle === 'derived'}
          inactive={inactive}
          onToggle={props.onToggle}
          hideTitle
        />
      ) : null}
      {depth === 0 ? null : (
        <ActionRow
          node={node}
          note={props.notes[String(node.id)] ?? ''}
          noteOpen={props.expandedNotes.has(node.id)}
          onNoteChange={(value) => props.onNoteChange(node.id, value)}
          onToggleNote={() => props.onToggleNote(node.id)}
          onCalculatorSave={props.onCalculatorSave}
          onCalculatorApplied={props.onCalculatorApplied}
          calculatorBadges={props.calculatorBadges}
          projectId={props.projectId}
          calculatorMode={props.calculatorMode}
          onEnsureProject={props.onEnsureProject}
        />
      )}
      {checklist ? (
        <ChecklistBox
          node={node}
          inactive={inactive}
          onToggle={props.onToggle}
          hideOptionPoints={isCountBasedParent(node)}
        />
      ) : node.children.length > 0 ? (
        <TreeBranch>
          {node.children.map((child) => (
            <TreeNode key={child.id}>
              <NestedCriterion
                {...props}
                node={child}
                depth={depth + 1}
                hidePointChips={isCountBasedParent(node)}
              />
            </TreeNode>
          ))}
        </TreeBranch>
      ) : null}
    </article>
  )
}

function NestedCriterion({
  node,
  depth,
  hidePointChips = false,
  ...props
}: ScorecardTreeProps & { node: CriteriaNode; depth: number; hidePointChips?: boolean }) {
  const checklist = isChecklistParent(node)
  const inactive = props.isInactive(node)
  const toggle = criterionToggle(node)
  const leafToggle = toggle !== 'none'

  return (
    <div
      id={`criterion-${node.id}`}
      data-testid={`criterion-${node.id}`}
      className={cn(inactive && 'opacity-50')}
    >
      <CriterionHeader
        node={node}
        depth={depth}
        leafToggle={leafToggle}
        derived={toggle === 'derived'}
        inactive={inactive}
        onToggle={props.onToggle}
        hidePointChips={hidePointChips}
      />
      <ActionRow
        node={node}
        note={props.notes[String(node.id)] ?? ''}
        noteOpen={props.expandedNotes.has(node.id)}
        onNoteChange={(value) => props.onNoteChange(node.id, value)}
        onToggleNote={() => props.onToggleNote(node.id)}
        onCalculatorSave={props.onCalculatorSave}
        onCalculatorApplied={props.onCalculatorApplied}
        calculatorBadges={props.calculatorBadges}
        projectId={props.projectId}
        calculatorMode={props.calculatorMode}
        onEnsureProject={props.onEnsureProject}
      />
      {checklist ? (
        <ChecklistBox
          node={node}
          inactive={inactive}
          onToggle={props.onToggle}
          hideOptionPoints={isCountBasedParent(node)}
        />
      ) : node.children.length > 0 ? (
        <TreeBranch>
          {node.children.map((child) => (
            <TreeNode key={child.id}>
              <NestedCriterion
                {...props}
                node={child}
                depth={depth + 1}
                hidePointChips={isCountBasedParent(node)}
              />
            </TreeNode>
          ))}
        </TreeBranch>
      ) : null}
    </div>
  )
}

function CriterionHeader({
  node,
  depth,
  leafToggle,
  derived = false,
  inactive,
  onToggle,
  hideTitle = false,
  hidePointChips = false,
}: {
  node: CriteriaNode
  depth: number
  leafToggle: boolean
  derived?: boolean
  inactive: boolean
  onToggle: (id: number, clicked: 'YES' | 'MAYBE') => void
  hideTitle?: boolean
  hidePointChips?: boolean
}) {
  return (
    <header className="flex items-start gap-2.5 py-2">
      {hideTitle ? null : (
        <CodeBadge code={chipCode(node.criteria_id) || displayCode(node.criteria_id, depth)} />
      )}
      {leafToggle ? (
        <AttemptToggle
          state={node.attempt_state}
          mandatory={node.mandatory}
          disabled={derived || (inactive && !node.selectable)}
          testId={derived ? `derived-toggle-${node.id}` : `attempt-toggle-${node.id}`}
          onChange={(clicked) => onToggle(node.id, clicked)}
        />
      ) : null}
      {hideTitle ? null : (
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[13px] font-medium leading-5 text-neutral-900">
              {displayTitle(node)}
            </h3>
            {node.mandatory ? <MandatoryPill /> : null}
          </div>
          {node.description ? (
            <p className="mt-1 whitespace-pre-line text-[12px] leading-5 text-neutral-500">
              {node.description}
            </p>
          ) : null}
        </div>
      )}
      {hideTitle || hidePointChips ? null : (
        <ScoreBoxes maybe={node.points_maybe} yes={node.points_attempted} max={node.max_points} />
      )}
    </header>
  )
}

function MandatoryPill() {
  return (
    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.06em] text-violet-600">
      Mandatory
    </span>
  )
}

function CodeBadge({ code }: { code: string }) {
  if (!code) return null
  return (
    <span className="mt-0.5 inline-flex h-[22px] min-w-[34px] shrink-0 items-center justify-center rounded-md bg-neutral-900 px-1.5 text-[10px] font-semibold text-white">
      {code}
    </span>
  )
}

const ActionLink = forwardRef<
  HTMLButtonElement,
  {
    children: ReactNode
    onClick?: () => void
    disabled?: boolean
    testId?: string
  }
>(function ActionLink({ children, onClick, disabled, testId }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className={cn(
        'inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-800',
        disabled && 'cursor-default opacity-70 hover:text-neutral-500',
      )}
    >
      {children}
    </button>
  )
})

function creditForCriterion(node: CriteriaNode): GemCredit | null {
  return creditFromCalculatorIds({
    id: `criterion-${node.id}`,
    code: displayCode(node.criteria_id) || String(node.id),
    title: displayTitle(node),
    pointsLabel: pointsLabel(node.max_points),
    methodologyBody: node.description,
    calculatorIds: calculatorIdsOf(node),
  })
}

function CriterionCalculatorButton({
  node,
  projectId,
  calculatorMode = 'live',
  onEnsureProject,
  onSave,
  onApplied,
  badge,
}: {
  node: CriteriaNode
  projectId?: string
  calculatorMode?: ScorecardCalculatorMode
  onEnsureProject?: () => Promise<string | null>
  onSave?: (payload: GemCalculatorSavePayload) => void
  onApplied?: (scorecard: ProjectCriteriaResponse) => void
  badge?: CalculatorBadge
}) {
  const [open, setOpen] = useState(false)
  const [opening, setOpening] = useState(false)
  const [ensuredId, setEnsuredId] = useState('')
  const openingRef = useRef(false)
  const close = useCallback(() => setOpen(false), [])
  const buttonRef = useRef<HTMLButtonElement>(null)
  const mock = calculatorMode === 'mock'
  const liveId = (projectId ?? ensuredId).trim()
  const credit = mock ? creditForCriterion(node) : null
  if (mock && !credit) return null

  const onSavePayload = (payload: GemCalculatorSavePayload) => {
    onSave?.(payload)
  }

  const handleOpen = async () => {
    if (mock) {
      setOpen(true)
      return
    }
    if (openingRef.current) return
    if (liveId) {
      setOpen(true)
      return
    }
    if (!onEnsureProject) {
      toast.error('Could not open calculator')
      return
    }
    openingRef.current = true
    setOpening(true)
    try {
      const id = (await onEnsureProject())?.trim() ?? ''
      if (id) {
        setEnsuredId(id)
        setOpen(true)
      }
    } catch {
      toast.error('Could not save draft')
    } finally {
      openingRef.current = false
      setOpening(false)
    }
  }

  return (
    <>
      <span className="inline-flex items-center gap-1.5">
        <ActionLink
          ref={buttonRef}
          testId={`calculator-${node.id}`}
          onClick={() => {
            void handleOpen()
          }}
          disabled={opening}
        >
          <Calculator className="h-3 w-3" />
          {opening ? 'Saving…' : 'Calculator'}
        </ActionLink>
        {badge ? (
          <span
            data-testid={`calculator-badge-${node.id}`}
            className="text-[10px] font-medium text-neutral-400"
          >
            {badge.label}
          </span>
        ) : null}
      </span>
      {mock && credit ? (
        <GemCalculatorModal
          open={open}
          credit={credit}
          calculatorMode="mock"
          returnFocusRef={buttonRef}
          onClose={close}
          onSave={onSavePayload}
        />
      ) : liveId ? (
        <LiveGemCalculatorModal
          open={open}
          projectId={liveId}
          criteriaId={node.id}
          header={{
            code: displayCode(node.criteria_id) || String(node.id),
            title: displayTitle(node),
            pointsLabel: pointsLabel(node.max_points),
            description: node.description,
          }}
          returnFocusRef={buttonRef}
          onClose={close}
          onSave={onSavePayload}
          onApplied={onApplied}
        />
      ) : null}
    </>
  )
}

function ActionLinks({
  node,
  noteOpen,
  onToggleNote,
  onCalculatorSave,
  onCalculatorApplied,
  calculatorBadges,
  projectId,
  calculatorMode,
  onEnsureProject,
  clusterNotes = false,
}: {
  node: CriteriaNode
  noteOpen: boolean
  onToggleNote: () => void
  onCalculatorSave?: (payload: GemCalculatorSavePayload) => void
  onCalculatorApplied?: (scorecard: ProjectCriteriaResponse) => void
  calculatorBadges?: Record<number, CalculatorBadge>
  projectId?: string
  calculatorMode?: ScorecardCalculatorMode
  onEnsureProject?: () => Promise<string | null>
  clusterNotes?: boolean
}) {
  const hasCalculator = hasCalculatorData(node)
  const refs = referenceItems(node.references)
  const hasRefs = hasCriterionReferences(node)

  const notes = (
    <ActionLink testId={`notes-toggle-${node.id}`} onClick={onToggleNote}>
      {noteOpen ? 'Hide note' : 'Show notes'}
    </ActionLink>
  )

  const tools = (
    <>
      {hasRefs ? (
        <Popover>
          <PopoverTrigger asChild>
            <ActionLink testId={`references-${node.id}`}>
              <Paperclip className="h-3 w-3" />
              References
            </ActionLink>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-3 text-[12px] text-neutral-700">
            {refs.map((href) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="block break-all text-blue-700 underline"
              >
                {href}
              </a>
            ))}
            {node.footnotes ? <p className="mt-2 whitespace-pre-line">{node.footnotes}</p> : null}
          </PopoverContent>
        </Popover>
      ) : null}
      {hasCalculator ? (
        <CriterionCalculatorButton
          node={node}
          projectId={projectId}
          calculatorMode={calculatorMode}
          onEnsureProject={onEnsureProject}
          onSave={onCalculatorSave}
          onApplied={onCalculatorApplied}
          badge={calculatorBadges?.[node.id]}
        />
      ) : null}
    </>
  )

  if (clusterNotes) {
    return (
      <div className="flex items-center gap-4">
        {tools}
        {notes}
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-4">{tools}</div>
      {notes}
    </div>
  )
}

function NoteEditor({
  node,
  note,
  onNoteChange,
}: {
  node: CriteriaNode
  note: string
  onNoteChange: (value: string) => void
}) {
  return (
    <Textarea
      className="mt-2 min-h-[72px] border-neutral-200 text-[12px] shadow-none"
      placeholder="Add a note for this criterion"
      value={note}
      onChange={(event) => onNoteChange(event.target.value)}
      data-testid={`note-${node.id}`}
    />
  )
}

function ActionRow({
  node,
  note,
  noteOpen,
  onNoteChange,
  onToggleNote,
  onCalculatorSave,
  onCalculatorApplied,
  calculatorBadges,
  projectId,
  calculatorMode,
  onEnsureProject,
}: {
  node: CriteriaNode
  note: string
  noteOpen: boolean
  onNoteChange: (value: string) => void
  onToggleNote: () => void
  onCalculatorSave?: (payload: GemCalculatorSavePayload) => void
  onCalculatorApplied?: (scorecard: ProjectCriteriaResponse) => void
  calculatorBadges?: Record<number, CalculatorBadge>
  projectId?: string
  calculatorMode?: ScorecardCalculatorMode
  onEnsureProject?: () => Promise<string | null>
}) {
  return (
    <div className="pb-2">
      <ActionLinks
        node={node}
        noteOpen={noteOpen}
        onToggleNote={onToggleNote}
        onCalculatorSave={onCalculatorSave}
        onCalculatorApplied={onCalculatorApplied}
        calculatorBadges={calculatorBadges}
        projectId={projectId}
        calculatorMode={calculatorMode}
        onEnsureProject={onEnsureProject}
      />
      {noteOpen ? <NoteEditor node={node} note={note} onNoteChange={onNoteChange} /> : null}
    </div>
  )
}

function ChecklistBox({
  node,
  inactive,
  onToggle,
  hideOptionPoints = false,
}: {
  node: CriteriaNode
  inactive: boolean
  onToggle: (id: number, clicked: 'YES' | 'MAYBE') => void
  hideOptionPoints?: boolean
}) {
  return (
    <div
      className="mb-1 rounded-lg border border-neutral-200 bg-neutral-50 p-2.5"
      data-testid={`checklist-${node.id}`}
    >
      <p className="mb-2 text-[11px] text-neutral-400">{checklistInstruction(node)}</p>
      <div className="space-y-1">
        {node.children.map((child) => {
          const yes = child.attempt_state === 'YES'
          const maybe = child.attempt_state === 'MAYBE'
          return (
            <div
              key={child.id}
              data-testid={`option-${child.id}`}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2',
                yes ? 'bg-blue-50/70' : maybe ? 'bg-orange-50/70' : 'bg-white',
                inactive && !child.selectable && 'opacity-50',
              )}
            >
              <AttemptToggle
                state={child.attempt_state}
                mandatory={child.mandatory}
                disabled={inactive && !child.selectable}
                onChange={(clicked) => onToggle(child.id, clicked)}
              />
              <p className="min-w-0 flex-1 text-[12px] text-neutral-800">{displayTitle(child)}</p>
              {hideOptionPoints ? null : (
                <span
                  className={cn(
                    'shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium',
                    yes
                      ? 'bg-blue-600 text-white'
                      : maybe
                        ? 'bg-orange-500 text-white'
                        : 'bg-neutral-100 text-neutral-500',
                  )}
                >
                  {pointsLabel(child.max_points || 1)}
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function TreeBranch({ children }: { children: ReactNode }) {
  return <ul className="relative ml-5 border-l border-neutral-200 pl-5 pb-2">{children}</ul>
}

function TreeNode({ children }: { children: ReactNode }) {
  return (
    <li className="relative pb-3 last:pb-0">
      <span className="absolute -left-5 top-5 h-px w-5 bg-neutral-200" />
      {children}
    </li>
  )
}

export function SelectedCriterionHeader({
  node,
  note,
  noteOpen,
  onNoteChange,
  onToggleNote,
  onCalculatorSave,
  onCalculatorApplied,
  calculatorBadges,
  projectId,
  calculatorMode,
  onEnsureProject,
}: {
  node: CriteriaNode
  note: string
  noteOpen: boolean
  onNoteChange: (value: string) => void
  onToggleNote: () => void
  onCalculatorSave?: (payload: GemCalculatorSavePayload) => void
  onCalculatorApplied?: (scorecard: ProjectCriteriaResponse) => void
  calculatorBadges?: Record<number, CalculatorBadge>
  projectId?: string
  calculatorMode?: ScorecardCalculatorMode
  onEnsureProject?: () => Promise<string | null>
}) {
  const code = chipCode(node.criteria_id) || displayCode(node.criteria_id, 0)
  const aim = aimText(node)
  return (
    <div data-testid="selected-criterion-header">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CodeBadge code={code} />
            <h2 className="text-[15px] font-semibold tracking-tight text-neutral-900">
              {displayTitle(node)}
            </h2>
            {node.mandatory ? <MandatoryPill /> : null}
          </div>
          {aim ? <p className="mt-1 text-[12px] leading-5 text-neutral-500">{aim}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <ActionLinks
            node={node}
            noteOpen={noteOpen}
            onToggleNote={onToggleNote}
            onCalculatorSave={onCalculatorSave}
            onCalculatorApplied={onCalculatorApplied}
            calculatorBadges={calculatorBadges}
            projectId={projectId}
            calculatorMode={calculatorMode}
            onEnsureProject={onEnsureProject}
            clusterNotes
          />
          <div className="flex items-center gap-1.5">
            <span className="rounded-md bg-orange-100 px-2 py-1 text-[11px] font-medium text-orange-600">
              {node.points_maybe} maybe
            </span>
            <span className="rounded-md bg-blue-100 px-2 py-1 text-[11px] font-medium text-blue-600">
              {node.points_attempted} yes
            </span>
            <span className="rounded-md bg-neutral-100 px-2 py-1 text-[11px] font-medium text-neutral-500">
              {node.max_points} target
            </span>
          </div>
        </div>
      </div>
      {noteOpen ? <NoteEditor node={node} note={note} onNoteChange={onNoteChange} /> : null}
    </div>
  )
}
