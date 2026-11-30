import type {
  AttemptState,
  CriteriaNode,
  CriteriaRecord,
  CriteriaState,
  CriteriaSummary,
} from '@/features/scorecard/types'

const CRITERIA_STATE_ALIASES: Record<string, CriteriaState> = {
  ROOT: 'ROOT',
  BRANCH: 'BRANCH',
  NODE: 'NODE',
  SUB_ROOT: 'SUB_ROOT',
  SUBROOT: 'SUB_ROOT',
  SUB_NODE: 'SUB_NODE',
  SUBNODE: 'SUB_NODE',
  NDOE: 'NODE',
}

export function typologyKey(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_-]+/g, '')
}

export function normalizeCriteriaState(value: string | null | undefined): CriteriaState | null {
  if (!value?.trim()) return null
  const key = value.trim().toUpperCase().replace(/[\s-]+/g, '_')
  return CRITERIA_STATE_ALIASES[key] ?? null
}

function displayedCriteriaState(value: string | null): string | null {
  return normalizeCriteriaState(value) ?? (value?.trim() ? value.trim() : value)
}

export function typologyApplies(
  criteriaTypology: string | null,
  projectTypology: string | null,
): boolean {
  if (!criteriaTypology?.trim()) return true
  const parts = criteriaTypology
    .split(',')
    .map((part) => typologyKey(part))
    .filter(Boolean)
  if (parts.length === 0 || parts.includes('all')) return true
  if (!projectTypology?.trim()) return false
  return parts.includes(typologyKey(projectTypology))
}

export function applicableCriteria(
  rows: CriteriaRecord[],
  projectTypology: string | null,
): CriteriaRecord[] {
  const allIds = new Set(rows.map((row) => row.id))
  let kept = rows.filter((row) => typologyApplies(row.typology, projectTypology))
  let changed = true

  while (changed) {
    const keptIds = new Set(kept.map((row) => row.id))
    const next = kept.filter((row) => {
      if (row.parent_id === row.id) return true
      if (keptIds.has(row.parent_id)) return true
      return !allIds.has(row.parent_id)
    })
    changed = next.length !== kept.length
    kept = next
  }

  return kept
}

function asInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isInteger(parsed)) return parsed
  }
  return null
}

const COUNT_PAIR_KEYS = ['count', 'min', 'min_count', 'gte', 'selections', 'selected', 'n']
const POINT_PAIR_KEYS = ['points', 'point', 'pts', 'award', 'score']

function countPointsPair(obj: Record<string, unknown>): { count: number; points: number } | null {
  let count: number | null = null
  let points: number | null = null
  for (const key of COUNT_PAIR_KEYS) {
    const value = asInt(obj[key])
    if (value !== null) {
      count = value
      break
    }
  }
  for (const key of POINT_PAIR_KEYS) {
    const value = asInt(obj[key])
    if (value !== null) {
      points = value
      break
    }
  }
  if (count === null || points === null) return null
  return { count, points }
}

/**
 * Flattens catalog `rules` JSON into integer keys the scorer understands.
 * Live rows use `{ "3": 1 }`, `{ target_pt_1: 3 }` (count → points), or
 * `{ min_selections, max_selections }` (award parent max_points at min count).
 * Nested `{ count, points }` objects and arrays of those pairs are normalized
 * to the same `{ "3": 1 }` shape. `min_selections` / `max_selections` are kept
 * as named keys so scoring and validation can read them.
 */
export function normalizeCountRules(value: unknown): Record<string, number> | null {
  let source: unknown = value
  if (typeof source === 'string' && source.trim()) {
    try {
      source = JSON.parse(source) as unknown
    } catch {
      return null
    }
  }
  if (source == null) return null

  const parsed: Record<string, number> = {}
  const visit = (node: unknown, depth: number) => {
    if (node == null || depth > 4) return
    if (Array.isArray(node)) {
      for (const item of node) visit(item, depth + 1)
      return
    }
    if (typeof node !== 'object') return
    const obj = node as Record<string, unknown>
    const pair = countPointsPair(obj)
    if (pair) parsed[String(pair.count)] = pair.points
    for (const [key, raw] of Object.entries(obj)) {
      const integer = asInt(raw)
      if (integer !== null) {
        if (COUNT_PAIR_KEYS.includes(key) || POINT_PAIR_KEYS.includes(key)) continue
        parsed[key] = integer
      } else visit(raw, depth + 1)
    }
  }
  visit(source, 0)
  return Object.keys(parsed).length > 0 ? parsed : null
}

function integerRules(rules: CriteriaRecord['rules']): Record<string, number> | null {
  return normalizeCountRules(rules)
}

function selectionLimit(
  rules: CriteriaRecord['rules'] | unknown,
  key: 'max_selections' | 'min_selections',
): number | undefined {
  const normalized = normalizeCountRules(rules)
  const value = asInt(normalized?.[key])
  if (value !== null && value >= 0) return value
  return undefined
}

type CountThreshold = { count: number; points: number }

export function countThresholds(
  rules: CriteriaRecord['rules'] | unknown,
  parentMaxPoints = 0,
): CountThreshold[] {
  const normalized = normalizeCountRules(rules)
  const byCount = new Map<number, number>()
  if (normalized) {
    for (const [key, value] of Object.entries(normalized)) {
      if (!Number.isInteger(value)) continue
      const targetPoints = /^(?:target_pt_|pt_|points_)(\d+)$/.exec(key)
      if (targetPoints) {
        const count = value
        const points = Number(targetPoints[1])
        byCount.set(count, Math.max(byCount.get(count) ?? 0, points))
        continue
      }
      if (/^\d+$/.test(key)) {
        const count = Number(key)
        byCount.set(count, Math.max(byCount.get(count) ?? 0, value))
      }
    }
  }
  // Live P12: `{ min_selections: 3, max_selections: 4 }` — award parent max
  // once the selected-child count meets min. Only used when no explicit
  // count→points tiers are present so `{ "4": 2, "6": 3 }` is unchanged.
  if (byCount.size === 0) {
    const minSelections = selectionLimit(normalized ?? rules, 'min_selections')
    if (minSelections !== undefined && minSelections > 0 && parentMaxPoints > 0) {
      byCount.set(minSelections, parentMaxPoints)
    }
  }
  return [...byCount.entries()].map(([count, points]) => ({ count, points }))
}

function pointsForSelectionCount(row: CriteriaRecord, selectedCount: number): number {
  const maxSelections = selectionLimit(row.rules, 'max_selections')
  const count =
    maxSelections !== undefined ? Math.min(selectedCount, maxSelections) : selectedCount
  let awarded = 0
  for (const threshold of countThresholds(row.rules, row.max_points)) {
    if (count >= threshold.count) awarded = Math.max(awarded, threshold.points)
  }
  return row.max_points > 0 ? Math.min(row.max_points, awarded) : awarded
}

export function isCountBasedParent(
  row: Pick<CriteriaRecord, 'criteria_state' | 'rules'> & {
    children?: unknown[]
    max_points?: number
  },
  childCount = row.children?.length ?? 0,
): boolean {
  if (childCount <= 0) return false
  const state = normalizeCriteriaState(row.criteria_state)
  if (state === 'BRANCH') return false
  if (state === 'SUB_ROOT') return true
  if (selectionLimit(row.rules, 'min_selections') !== undefined) return true
  return countThresholds(row.rules, row.max_points ?? 0).length > 0
}

export function criteriaLabel(row: Pick<CriteriaRecord, 'id' | 'criteria_id' | 'title' | 'description'>): string {
  if (row.criteria_id && row.title) return `${row.criteria_id} ${row.title}`
  if (row.title) return row.title
  if (row.criteria_id) return row.criteria_id
  const description = row.description?.trim()
  if (!description) return `criteria ${row.id}`
  return description.length > 80 ? `${description.slice(0, 77)}...` : description
}

function compareByNumericId(left: Pick<CriteriaRecord, 'id'>, right: Pick<CriteriaRecord, 'id'>): number {
  return left.id - right.id
}

export function childMap(rows: CriteriaRecord[]): Map<number, CriteriaRecord[]> {
  const children = new Map<number, CriteriaRecord[]>()
  for (const row of rows) {
    if (row.parent_id === row.id) continue
    const list = children.get(row.parent_id) ?? []
    list.push(row)
    children.set(row.parent_id, list)
  }
  for (const list of children.values()) list.sort(compareByNumericId)
  return children
}

export function isAlternativeBranch(
  row: Pick<CriteriaRecord, 'criteria_state' | 'criteria_status'>,
): boolean {
  return (
    normalizeCriteriaState(row.criteria_state) === 'BRANCH' && row.criteria_status === 'ALTERNATIVE'
  )
}

export function isSelectableOption(
  row: Pick<CriteriaRecord, 'criteria_state' | 'criteria_status'>,
): boolean {
  if (row.criteria_status === 'MANDATORY') return false
  const state = normalizeCriteriaState(row.criteria_state)
  return state === 'NODE' || state === 'SUB_NODE'
}

function isExclusiveCaseChild(row: CriteriaRecord): boolean {
  return row.criteria_status !== 'MANDATORY' && !isSelectableOption(row)
}

export function isSelectable(row: CriteriaRecord, children: Map<number, CriteriaRecord[]>): boolean {
  if (row.id === row.parent_id) return false
  if (row.criteria_status === 'MANDATORY') return false
  if (isAlternativeBranch(row)) return true
  if (normalizeCriteriaState(row.criteria_state) === 'BRANCH') return false
  return (children.get(row.id)?.length ?? 0) === 0
}

export function isMandatoryLeaf(row: CriteriaRecord, children: Map<number, CriteriaRecord[]>): boolean {
  return row.criteria_status === 'MANDATORY' && (children.get(row.id)?.length ?? 0) === 0
}

export function collectSubtreeIds(
  rootId: number,
  children: Map<number, CriteriaRecord[]>,
): Set<number> {
  const ids = new Set<number>()
  const visit = (id: number) => {
    ids.add(id)
    for (const kid of children.get(id) ?? []) visit(kid.id)
  }
  visit(rootId)
  return ids
}

function subtreeHasAttempt(
  row: CriteriaRecord,
  children: Map<number, CriteriaRecord[]>,
  attempted: Set<number>,
): boolean {
  if (attempted.has(row.id)) return true
  for (const kid of children.get(row.id) ?? []) {
    if (subtreeHasAttempt(kid, children, attempted)) return true
  }
  return false
}

function branchIsChosen(
  parent: CriteriaRecord,
  children: Map<number, CriteriaRecord[]>,
  yes: Set<number>,
  maybe: Set<number>,
): boolean {
  if (isAlternativeBranch(parent) && (yes.has(parent.id) || maybe.has(parent.id))) return true
  const userAttempts = new Set<number>([...yes, ...maybe])
  for (const kid of children.get(parent.id) ?? []) {
    if (kid.criteria_status === 'MANDATORY') continue
    if (subtreeHasAttempt(kid, children, userAttempts)) return true
  }
  return false
}

function branchAllowsChild(
  parent: CriteriaRecord,
  current: CriteriaRecord,
  children: Map<number, CriteriaRecord[]>,
  yes: Set<number>,
  maybe: Set<number>,
): boolean {
  if (current.criteria_status === 'MANDATORY') {
    return branchIsChosen(parent, children, yes, maybe)
  }
  if (isSelectableOption(current)) return true
  if (!isExclusiveCaseChild(current)) return true
  const userAttempts = new Set<number>([...yes, ...maybe])
  const active = (children.get(parent.id) ?? []).filter(
    (kid) => isExclusiveCaseChild(kid) && subtreeHasAttempt(kid, children, userAttempts),
  )
  if (active.length === 0) return false
  return active.length === 1 && active[0]?.id === current.id
}

export function selectionError(
  rows: CriteriaRecord[],
  attemptedIds: Iterable<number>,
  maybeIds: Iterable<number> = [],
): string | null {
  const applicable = new Map(rows.map((row) => [row.id, row]))
  const children = childMap(rows)
  const attempted = new Set(attemptedIds)
  const maybe = new Set<number>()
  for (const id of maybeIds) if (!attempted.has(id)) maybe.add(id)
  const userAttempts = new Set<number>([...attempted, ...maybe])

  for (const id of userAttempts) {
    const row = applicable.get(id)
    if (!row) return 'Criteria is not applicable to this project'
    if (!isSelectable(row, children)) return `${criteriaLabel(row)} cannot be selected`
  }

  for (const [parentId, kids] of children) {
    const parent = applicable.get(parentId)
    if (!parent) continue
    const alts = kids.filter((kid) => isAlternativeBranch(kid))
    if (alts.length > 1) {
      const activeAlts = alts.filter((kid) => subtreeHasAttempt(kid, children, userAttempts))
      if (activeAlts.length > 1) {
        return `Select only one option under ${criteriaLabel(parent)}`
      }
    }

    const selected = kids.filter((kid) => attempted.has(kid.id))
    const maxSelections = selectionLimit(parent.rules, 'max_selections')
    if (maxSelections !== undefined && selected.length > maxSelections) {
      return `Select at most ${maxSelections} options under ${criteriaLabel(parent)}`
    }
    if (
      parent.max_points > 0 &&
      normalizeCriteriaState(parent.criteria_state) !== 'BRANCH' &&
      !isCountBasedParent(parent, kids.length)
    ) {
      const selectedPoints = selected.reduce((sum, kid) => sum + kid.max_points, 0)
      if (selectedPoints > parent.max_points) {
        return `Selections under ${criteriaLabel(parent)} exceed its maximum of ${parent.max_points} points`
      }
    }
  }

  for (const parent of rows) {
    if (normalizeCriteriaState(parent.criteria_state) !== 'BRANCH') continue
    const kids = children.get(parent.id) ?? []
    const options = kids.filter((kid) => isSelectableOption(kid))
    const yesOptions = options.filter((kid) => subtreeHasAttempt(kid, children, attempted))
    const maybeOptions = options.filter((kid) => subtreeHasAttempt(kid, children, maybe))
    if (yesOptions.length > 1 || maybeOptions.length > 1) {
      return `Select only one option under ${criteriaLabel(parent)}`
    }
    const cases = kids.filter((kid) => isExclusiveCaseChild(kid))
    const activeCases = cases.filter((kid) => subtreeHasAttempt(kid, children, userAttempts))
    if (activeCases.length > 1) {
      return `Select only one option under ${criteriaLabel(parent)}`
    }
  }

  return null
}

function applyPointCap(
  row: CriteriaRecord,
  yesPts: number,
  maybePts: number,
): { yesPts: number; maybePts: number } {
  if (row.max_points > 0) {
    const cappedYes = Math.min(row.max_points, yesPts)
    const remaining = Math.max(0, row.max_points - cappedYes)
    return { yesPts: cappedYes, maybePts: Math.min(remaining, maybePts) }
  }
  return { yesPts, maybePts }
}

function countAttemptedLeaves(
  row: CriteriaRecord,
  children: Map<number, CriteriaRecord[]>,
  attempted: Set<number>,
): number {
  const kids = children.get(row.id) ?? []
  if (kids.length === 0) return attempted.has(row.id) ? 1 : 0
  let count = 0
  for (const kid of kids) count += countAttemptedLeaves(kid, children, attempted)
  return count
}

function countSelectedOptions(
  row: CriteriaRecord,
  children: Map<number, CriteriaRecord[]>,
  attempted: Set<number>,
): number {
  const kids = children.get(row.id) ?? []
  if (kids.length === 0) return 0
  const allLeaves = kids.every((kid) => (children.get(kid.id)?.length ?? 0) === 0)
  if (allLeaves) return kids.filter((kid) => attempted.has(kid.id)).length
  let count = 0
  for (const kid of kids) count += countAttemptedLeaves(kid, children, attempted)
  return count
}

function zeroCachedPoints(
  row: CriteriaRecord,
  children: Map<number, CriteriaRecord[]>,
  cache: Map<number, { yesPts: number; maybePts: number }>,
): void {
  cache.set(row.id, { yesPts: 0, maybePts: 0 })
  for (const kid of children.get(row.id) ?? []) {
    zeroCachedPoints(kid, children, cache)
  }
}

function scoreNode(
  row: CriteriaRecord,
  children: Map<number, CriteriaRecord[]>,
  yes: Set<number>,
  maybe: Set<number>,
  cache: Map<number, { yesPts: number; maybePts: number }>,
): { yesPts: number; maybePts: number } {
  const cached = cache.get(row.id)
  if (cached) return cached

  const kids = children.get(row.id) ?? []
  const state = normalizeCriteriaState(row.criteria_state)
  let result: { yesPts: number; maybePts: number }

  if (kids.length === 0) {
    result = {
      yesPts: yes.has(row.id) ? row.max_points : 0,
      maybePts: !yes.has(row.id) && maybe.has(row.id) ? row.max_points : 0,
    }
  } else if (state === 'BRANCH') {
    const mandatoryKids = kids.filter((kid) => kid.criteria_status === 'MANDATORY')
    const optionKids = kids.filter((kid) => isSelectableOption(kid))
    const caseKids = kids.filter((kid) => isExclusiveCaseChild(kid))
    const userAttempts = new Set<number>([...yes, ...maybe])
    const scoredIds = new Set<number>()
    let yesPts = 0
    let maybePts = 0

    for (const kid of mandatoryKids) {
      const scored = scoreNode(kid, children, yes, maybe, cache)
      yesPts += scored.yesPts
      maybePts += scored.maybePts
      scoredIds.add(kid.id)
    }

    const activeCases = caseKids.filter((kid) => subtreeHasAttempt(kid, children, userAttempts))
    const chosenCase =
      activeCases.find((kid) => subtreeHasAttempt(kid, children, yes)) ?? activeCases[0] ?? null
    if (chosenCase) {
      const scored = scoreNode(chosenCase, children, yes, maybe, cache)
      yesPts += scored.yesPts
      maybePts += scored.maybePts
      scoredIds.add(chosenCase.id)
    }

    const yesOption = optionKids.find((kid) => subtreeHasAttempt(kid, children, yes)) ?? null
    const maybeOption =
      optionKids.find((kid) => subtreeHasAttempt(kid, children, maybe) && kid.id !== yesOption?.id) ??
      null
    let optionYes = 0
    if (yesOption) {
      const scored = scoreNode(yesOption, children, yes, maybe, cache)
      optionYes = scored.yesPts
      yesPts += scored.yesPts
      if (!maybeOption) maybePts += scored.maybePts
      scoredIds.add(yesOption.id)
    }
    if (maybeOption) {
      const scored = scoreNode(maybeOption, children, yes, maybe, cache)
      maybePts += Math.max(0, scored.yesPts + scored.maybePts - optionYes)
      scoredIds.add(maybeOption.id)
    }

    result = applyPointCap(row, yesPts, maybePts)
    for (const kid of kids) {
      if (!scoredIds.has(kid.id)) scoreNode(kid, children, yes, maybe, cache)
    }
  } else if (isCountBasedParent(row, kids.length)) {
    for (const kid of kids) {
      scoreNode(kid, children, yes, maybe, cache)
    }
    const yesCount = countSelectedOptions(row, children, yes)
    const maybeOnly = new Set<number>()
    for (const id of maybe) if (!yes.has(id)) maybeOnly.add(id)
    const maybeCount = countSelectedOptions(row, children, maybeOnly)
    const yesPts = pointsForSelectionCount(row, yesCount)
    const combined = pointsForSelectionCount(row, yesCount + maybeCount)
    result = applyPointCap(row, yesPts, Math.max(0, combined - yesPts))
    for (const kid of kids) zeroCachedPoints(kid, children, cache)
  } else {
    let sumYes = 0
    let sumMaybe = 0
    for (const kid of kids) {
      const childScore = scoreNode(kid, children, yes, maybe, cache)
      sumYes += childScore.yesPts
      sumMaybe += childScore.maybePts
    }
    result = applyPointCap(row, sumYes, sumMaybe)
  }

  cache.set(row.id, result)
  return result
}

function awardedYes(row: CriteriaRecord, children: Map<number, CriteriaRecord[]>, yes: Set<number>): number {
  return scoreNode(row, children, yes, new Set(), new Map()).yesPts
}

function computePointsYesMaybe(
  rows: CriteriaRecord[],
  yes: Set<number>,
  maybe: Set<number>,
): { yesMap: Map<number, number>; maybeMap: Map<number, number> } {
  const children = childMap(rows)
  const cache = new Map<number, { yesPts: number; maybePts: number }>()
  const yesMap = new Map<number, number>()
  const maybeMap = new Map<number, number>()

  const ids = new Set(rows.map((r) => r.id))
  for (const row of rows) {
    if (row.parent_id === row.id || !ids.has(row.parent_id)) {
      scoreNode(row, children, yes, maybe, cache)
    }
  }
  for (const row of rows) {
    const scored = cache.get(row.id) ?? scoreNode(row, children, yes, maybe, cache)
    yesMap.set(row.id, scored.yesPts)
    maybeMap.set(row.id, scored.maybePts)
  }
  return { yesMap, maybeMap }
}

function deriveAttemptStateFromChildren(childrenStates: AttemptState[]): AttemptState {
  if (childrenStates.some((s) => s === 'YES')) return 'YES'
  if (childrenStates.some((s) => s === 'MAYBE')) return 'MAYBE'
  return 'NO'
}

function nodeAttemptState(
  row: CriteriaRecord,
  children: Map<number, CriteriaRecord[]>,
  yes: Set<number>,
  maybe: Set<number>,
  childStateCache: Map<number, AttemptState>,
): AttemptState {
  const kids = children.get(row.id) ?? []
  if (kids.length === 0) {
    if (yes.has(row.id)) return 'YES'
    if (maybe.has(row.id)) return 'MAYBE'
    return 'NO'
  }
  const childStates: AttemptState[] = []
  for (const kid of kids) {
    const cached = childStateCache.get(kid.id)
    if (cached) {
      childStates.push(cached)
    } else {
      const st = nodeAttemptState(kid, children, yes, maybe, childStateCache)
      childStateCache.set(kid.id, st)
      childStates.push(st)
    }
  }
  if (isAlternativeBranch(row)) {
    if (yes.has(row.id)) return 'YES'
    if (maybe.has(row.id)) return 'MAYBE'
  }
  return deriveAttemptStateFromChildren(childStates)
}

function toNode(
  row: CriteriaRecord,
  children: Map<number, CriteriaRecord[]>,
  yes: Set<number>,
  maybe: Set<number>,
  yesPts: Map<number, number>,
  maybePts: Map<number, number>,
  stateCache: Map<number, AttemptState>,
): CriteriaNode {
  const kidRows = children.get(row.id) ?? []
  const kids = kidRows.map((kid) => toNode(kid, children, yes, maybe, yesPts, maybePts, stateCache))
  const points = yesPts.get(row.id) ?? awardedYes(row, children, yes)
  const pointsMaybe = maybePts.get(row.id) ?? 0
  const attemptState = nodeAttemptState(row, children, yes, maybe, stateCache)
  return {
    id: row.id,
    parent_id: row.parent_id,
    criteria_id: row.criteria_id,
    title: row.title,
    description: row.description,
    section: row.section,
    max_points: row.max_points,
    points_attempted: points,
    points_maybe: pointsMaybe,
    criteria_status: row.criteria_status,
    criteria_category: row.criteria_category,
    criteria_state: displayedCriteriaState(row.criteria_state),
    typology: row.typology,
    footnotes: row.footnotes,
    references: row.references,
    rules: integerRules(row.rules),
    mandatory: row.criteria_status === 'MANDATORY',
    selectable: isSelectable(row, children),
    attempted: attemptState === 'YES',
    attempt_state: attemptState,
    pr_stakeholder_id: row.pr_stakeholder_id,
    sc_stakeholder_id: row.sc_stakeholder_id,
    tr_stakeholder_id: row.tr_stakeholder_id,
    certification_stage: row.certification_stage ?? null,
    calculator_id: row.calculator_id ?? null,
    children: kids,
  }
}

export function isPathAllowed(
  row: CriteriaRecord,
  rows: CriteriaRecord[],
  attemptedIds: Iterable<number>,
  maybeIds: Iterable<number> = [],
): boolean {
  const children = childMap(rows)
  const byId = new Map(rows.map((item) => [item.id, item]))
  const yes = new Set(attemptedIds)
  const maybe = new Set<number>()
  for (const id of maybeIds) if (!yes.has(id)) maybe.add(id)

  let current = row
  while (current.parent_id !== current.id) {
    const parent = byId.get(current.parent_id)
    if (!parent) return true
    if (normalizeCriteriaState(parent.criteria_state) === 'BRANCH') {
      if (!branchAllowsChild(parent, current, children, yes, maybe)) return false
    }
    current = parent
  }
  return true
}

export function buildScorecard(input: {
  rows: CriteriaRecord[]
  projectTypology: string | null
  attemptedYesIds: Iterable<number>
  maybeIds: Iterable<number>
  targetMinPts: number | null
  targetMaxPts: number | null
}): { criteria: CriteriaNode[]; summary: CriteriaSummary } {
  const applicable = applicableCriteria(input.rows, input.projectTypology)
  const children = childMap(applicable)
  const applicableIds = new Set(applicable.map((row) => row.id))
  const yes = new Set<number>()
  const maybe = new Set<number>()
  for (const id of input.attemptedYesIds) {
    if (applicableIds.has(id)) yes.add(id)
  }
  for (const id of input.maybeIds) {
    if (applicableIds.has(id) && !yes.has(id)) maybe.add(id)
  }
  const defaults = mandatoryDefaultAttempted(applicable, yes, maybe)
  for (const id of defaults) {
    yes.add(id)
    maybe.delete(id)
  }
  const { yesMap, maybeMap } = computePointsYesMaybe(applicable, yes, maybe)
  const stateCache = new Map<number, AttemptState>()

  const roots = applicable
    .filter((row) => row.parent_id === row.id || !applicableIds.has(row.parent_id))
    .sort(compareByNumericId)
  const criteria = roots.map((row) => toNode(row, children, yes, maybe, yesMap, maybeMap, stateCache))
  const pointsAttempted = criteria.reduce((sum, criterion) => sum + criterion.points_attempted, 0)
  const pointsMaybe = criteria.reduce((sum, criterion) => sum + criterion.points_maybe, 0)
  const pointsAvailable = criteria.reduce((sum, criterion) => sum + criterion.max_points, 0)
  const targetMin = input.targetMinPts

  return {
    criteria,
    summary: {
      points_attempted: pointsAttempted,
      points_maybe: pointsMaybe,
      points_available: pointsAvailable,
      target_min_pts: targetMin,
      target_max_pts: input.targetMaxPts,
      points_to_target: targetMin === null ? 0 : Math.max(0, targetMin - pointsAttempted),
    },
  }
}

export function mandatoryDefaultAttempted(
  rows: CriteriaRecord[],
  attemptedIds: Iterable<number> = [],
  maybeIds: Iterable<number> = [],
): Set<number> {
  const children = childMap(rows)
  const byId = new Map(rows.map((row) => [row.id, row]))
  const yes = new Set(attemptedIds)
  const maybe = new Set<number>()
  for (const id of maybeIds) if (!yes.has(id)) maybe.add(id)

  function pathAllowed(row: CriteriaRecord): boolean {
    let current = row
    while (current.parent_id !== current.id) {
      const parent = byId.get(current.parent_id)
      if (!parent) return true
      if (normalizeCriteriaState(parent.criteria_state) === 'BRANCH') {
        if (!branchAllowsChild(parent, current, children, yes, maybe)) return false
      }
      current = parent
    }
    return true
  }

  const defaults = new Set<number>()
  for (const row of rows) {
    const isLeaf = (children.get(row.id)?.length ?? 0) === 0
    if (row.criteria_status === 'MANDATORY' && isLeaf && pathAllowed(row)) defaults.add(row.id)
  }
  return defaults
}

export function effectiveAttemptSets(
  rows: CriteriaRecord[],
  attemptedYesIds: Iterable<number>,
  maybeIds: Iterable<number>,
): { yes: Set<number>; maybe: Set<number> } {
  const ids = new Set(rows.map((row) => row.id))
  const yes = new Set<number>()
  const maybe = new Set<number>()
  for (const id of attemptedYesIds) {
    if (ids.has(id)) yes.add(id)
  }
  for (const id of maybeIds) {
    if (ids.has(id) && !yes.has(id)) maybe.add(id)
  }
  for (const id of mandatoryDefaultAttempted(rows, yes, maybe)) {
    yes.add(id)
    maybe.delete(id)
  }
  return { yes, maybe }
}
