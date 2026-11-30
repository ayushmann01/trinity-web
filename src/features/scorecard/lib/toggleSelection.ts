import type { AttemptState, CriteriaRecord } from '@/features/scorecard/types'
import {
  childMap,
  collectSubtreeIds,
  isAlternativeBranch,
  isMandatoryLeaf,
  isSelectable,
  isSelectableOption,
  normalizeCriteriaState,
} from '@/features/scorecard/lib/criteriaTree'

function clearSubtree(
  rootId: number,
  children: Map<number, CriteriaRecord[]>,
  yes: Set<number>,
  maybe: Set<number>,
  states: Array<'yes' | 'maybe'> = ['yes', 'maybe'],
) {
  for (const id of collectSubtreeIds(rootId, children)) {
    if (states.includes('yes')) yes.delete(id)
    if (states.includes('maybe')) maybe.delete(id)
  }
}

export function toggleAttemptState(
  rows: CriteriaRecord[],
  attemptedIds: number[],
  maybeIds: number[],
  targetId: number,
  next: AttemptState,
): { attemptedIds: number[]; maybeIds: number[] } {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const children = childMap(rows)
  const row = byId.get(targetId)
  if (!row) return { attemptedIds: [...attemptedIds], maybeIds: [...maybeIds] }
  if (isMandatoryLeaf(row, children)) {
    return { attemptedIds: [...attemptedIds], maybeIds: [...maybeIds] }
  }
  if (next !== 'NO' && !isSelectable(row, children)) {
    return { attemptedIds: [...attemptedIds], maybeIds: [...maybeIds] }
  }

  const yes = new Set(attemptedIds)
  const maybe = new Set(maybeIds)
  yes.delete(targetId)
  maybe.delete(targetId)

  if (next === 'NO' && isAlternativeBranch(row)) {
    clearSubtree(row.id, children, yes, maybe)
    return { attemptedIds: [...yes], maybeIds: [...maybe] }
  }

  if (next === 'YES' || next === 'MAYBE') {
    let current = row
    while (current.parent_id !== current.id) {
      const parent = byId.get(current.parent_id)
      if (!parent) break
      const siblings = children.get(parent.id) ?? []

      if (isAlternativeBranch(current)) {
        for (const sibling of siblings) {
          if (sibling.id === current.id || !isAlternativeBranch(sibling)) continue
          clearSubtree(sibling.id, children, yes, maybe)
        }
      }

      if (normalizeCriteriaState(parent.criteria_state) === 'BRANCH') {
        for (const sibling of siblings) {
          if (sibling.id === current.id) continue
          if (sibling.criteria_status === 'MANDATORY') continue
          if (isSelectableOption(sibling)) {
            clearSubtree(sibling.id, children, yes, maybe, next === 'YES' ? ['yes'] : ['maybe'])
          } else {
            clearSubtree(sibling.id, children, yes, maybe)
          }
        }
      }

      if (isAlternativeBranch(parent)) {
        if (next === 'YES') {
          yes.add(parent.id)
          maybe.delete(parent.id)
        } else if (!yes.has(parent.id)) {
          maybe.add(parent.id)
        }
        const grandparent = byId.get(parent.parent_id)
        if (grandparent && grandparent.id !== parent.id) {
          for (const uncle of children.get(grandparent.id) ?? []) {
            if (uncle.id === parent.id || !isAlternativeBranch(uncle)) continue
            clearSubtree(uncle.id, children, yes, maybe)
          }
        }
      }

      current = parent
    }
    if (next === 'YES') yes.add(targetId)
    else maybe.add(targetId)
  }

  return { attemptedIds: [...yes], maybeIds: [...maybe] }
}

export function nextAttemptState(current: AttemptState, clicked: 'YES' | 'MAYBE'): AttemptState {
  return current === clicked ? 'NO' : clicked
}
