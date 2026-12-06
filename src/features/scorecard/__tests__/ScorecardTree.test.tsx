import { describe, expect, it, vi } from 'vitest'
import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  ScorecardTree,
  SelectedCriterionHeader,
} from '@/features/scorecard/components/ScorecardTree'
import type { CriteriaNode } from '@/features/scorecard/types'

function node(overrides: Partial<CriteriaNode> & { id: number; title: string }): CriteriaNode {
  return {
    parent_id: overrides.parent_id ?? overrides.id,
    criteria_id: overrides.criteria_id ?? `P${overrides.id}`,
    description: null,
    section: null,
    max_points: 1,
    points_attempted: 0,
    points_maybe: 0,
    criteria_status: 'MAXIMUM',
    criteria_category: 'CRITERIA',
    criteria_state: 'ROOT',
    typology: 'ALL',
    footnotes: null,
    references: null,
    rules: null,
    mandatory: false,
    selectable: false,
    attempted: false,
    attempt_state: 'NO',
    pr_stakeholder_id: null,
    sc_stakeholder_id: null,
    tr_stakeholder_id: null,
    calculator_id: null,
    children: [],
    ...overrides,
  }
}

function renderPanel(
  root: CriteriaNode,
  options: {
    notes?: Record<string, string>
    expandedNotes?: Set<number>
    onNoteChange?: (id: number, note: string) => void
    onToggleNote?: (id: number) => void
    onCalculatorSave?: (payload: { creditId: string }) => void
    calculatorBadges?: Record<number, { kind: 'applied'; label: string }>
  } = {},
) {
  const notes = options.notes ?? {}
  const expandedNotes = options.expandedNotes ?? new Set<number>()
  const onNoteChange = options.onNoteChange ?? vi.fn()
  const onToggleNote = options.onToggleNote ?? vi.fn()
  return render(
    <>
      <SelectedCriterionHeader
        node={root}
        note={notes[String(root.id)] ?? ''}
        noteOpen={expandedNotes.has(root.id)}
        onNoteChange={(value) => onNoteChange(root.id, value)}
        onToggleNote={() => onToggleNote(root.id)}
        onCalculatorSave={options.onCalculatorSave}
        calculatorBadges={options.calculatorBadges}
        calculatorMode="mock"
      />
      <ScorecardTree
        criteria={[root]}
        notes={notes}
        expandedNotes={expandedNotes}
        onToggle={vi.fn()}
        onNoteChange={onNoteChange}
        onToggleNote={onToggleNote}
        isInactive={() => false}
        selectedId={root.id}
        onCalculatorSave={options.onCalculatorSave}
        calculatorBadges={options.calculatorBadges}
        calculatorMode="mock"
      />
    </>,
  )
}

describe('ScorecardTree detail actions', () => {
  it('shows Calculator only when calculator_id has a real id', () => {
    const withCalc = node({
      id: 1,
      title: 'Government Approved Plans',
      criteria_id: 'P1',
      calculator_id: ['C-P01-01'],
      children: [node({ id: 11, parent_id: 1, criteria_id: 'P1', title: 'Aim', mandatory: true })],
    })
    const { unmount } = renderPanel(withCalc)
    expect(screen.getByTestId('calculator-1')).toBeInTheDocument()
    unmount()

    renderPanel(
      node({
        id: 1,
        title: 'Government Approved Plans',
        criteria_id: 'P1',
        calculator_id: ['', ' '],
        children: [
          node({ id: 11, parent_id: 1, criteria_id: 'P1', title: 'Aim', mandatory: true }),
        ],
      }),
    )
    expect(screen.queryByTestId('calculator-1')).not.toBeInTheDocument()
  })

  it('shows calculator status badges from GET /calculators/status', () => {
    renderPanel(
      node({
        id: 1,
        title: 'Landscape area',
        criteria_id: 'P6',
        calculator_id: ['C-P06-01'],
        children: [node({ id: 11, parent_id: 1, criteria_id: 'P6', title: 'Aim' })],
      }),
      { calculatorBadges: { 1: { kind: 'applied', label: 'Applied' } } },
    )
    expect(screen.getByTestId('calculator-badge-1')).toHaveTextContent('Applied')
  })

  it('shows References only when references is a non-empty value', () => {
    const withRefs = node({
      id: 1,
      title: 'Government Approved Plans',
      criteria_id: 'P1',
      references: 'https://www.grihaindia.org',
      children: [
        node({
          id: 11,
          parent_id: 1,
          criteria_id: 'P1',
          title: 'Aim',
          mandatory: true,
          references: null,
        }),
      ],
    })
    const { unmount } = renderPanel(withRefs)
    expect(screen.getByTestId('references-1')).toBeInTheDocument()
    expect(screen.queryByTestId('references-11')).not.toBeInTheDocument()
    unmount()

    renderPanel(
      node({
        id: 1,
        title: 'Government Approved Plans',
        criteria_id: 'P1',
        references: '',
        children: [
          node({ id: 11, parent_id: 1, criteria_id: 'P1', title: 'Aim', mandatory: true }),
        ],
      }),
    )
    expect(screen.queryByTestId('references-1')).not.toBeInTheDocument()
  })

  it('keeps the panel title and does not repeat the selected criterion as a tree heading', () => {
    renderPanel(
      node({
        id: 1,
        title: 'Government Approved Plans',
        criteria_id: 'P1',
        mandatory: false,
        children: [
          node({
            id: 11,
            parent_id: 1,
            criteria_id: 'P1',
            title: 'Aim',
            mandatory: true,
            selectable: true,
          }),
        ],
      }),
    )

    const header = screen.getByTestId('selected-criterion-header')
    expect(header).toHaveTextContent('P1')
    expect(header).toHaveTextContent('Government Approved Plans')
    expect(within(header).queryByText(/mandatory/i)).not.toBeInTheDocument()

    expect(
      within(screen.getByTestId('scorecard-tree')).queryByRole('heading', {
        name: 'Government Approved Plans',
      }),
    ).not.toBeInTheDocument()
    expect(screen.getByTestId('criterion-11')).toHaveTextContent('Aim')
    expect(screen.getByTestId('criterion-11')).toHaveTextContent('Mandatory')
  })

  it('keeps root Show notes on the panel title row, not as a spacer above the first child', () => {
    renderPanel(
      node({
        id: 1,
        title: 'Irrigation Best Practices',
        criteria_id: 'P12',
        description: null,
        points_maybe: 0,
        points_attempted: 0,
        max_points: 3,
        children: [
          node({
            id: 11,
            parent_id: 1,
            criteria_id: 'P12 Aim',
            title: 'P12 Aim',
            description: 'Use irrigation best practices to reduce the landscape water demand.',
            points_maybe: 0,
            points_attempted: 0,
            max_points: 3,
          }),
        ],
      }),
    )

    const header = screen.getByTestId('selected-criterion-header')
    expect(header).not.toHaveClass('pb-4')
    expect(header).not.toHaveClass('mb-1')
    expect(within(header).queryByText(/Aim:/)).not.toBeInTheDocument()
    expect(within(header).getByTestId('notes-toggle-1')).toHaveTextContent('Show notes')
    expect(within(header).getByText('0 maybe')).toBeInTheDocument()
    expect(within(header).getByText('0 yes')).toBeInTheDocument()
    expect(within(header).getByText('3 target')).toBeInTheDocument()

    const tree = screen.getByTestId('scorecard-tree')
    expect(within(tree).queryByTestId('notes-toggle-1')).not.toBeInTheDocument()
    expect(within(tree).getAllByRole('heading')[0]).toHaveTextContent('P12 Aim')
    expect(screen.getByTestId('criterion-11')).toHaveTextContent(
      'Use irrigation best practices to reduce the landscape water demand.',
    )
    expect(
      within(screen.getByTestId('criterion-11')).getByTestId('notes-toggle-11'),
    ).toBeInTheDocument()
  })

  it('still shows root References and Calculator on the panel title when those exist', () => {
    renderPanel(
      node({
        id: 1,
        title: 'Government Approved Plans',
        criteria_id: 'P1',
        calculator_id: ['C-P01-01'],
        references: 'https://www.grihaindia.org',
        children: [
          node({ id: 11, parent_id: 1, criteria_id: 'P1', title: 'Aim', mandatory: true }),
        ],
      }),
    )

    const header = screen.getByTestId('selected-criterion-header')
    expect(within(header).getByTestId('references-1')).toBeInTheDocument()
    expect(within(header).getByTestId('calculator-1')).toBeInTheDocument()
    expect(within(header).getByTestId('notes-toggle-1')).toBeInTheDocument()
    expect(
      within(screen.getByTestId('scorecard-tree')).queryByTestId('references-1'),
    ).not.toBeInTheDocument()
    expect(
      within(screen.getByTestId('scorecard-tree')).queryByTestId('calculator-1'),
    ).not.toBeInTheDocument()
  })

  it('renders aim copy under the panel title only when the root has a description', () => {
    renderPanel(
      node({
        id: 1,
        title: 'Irrigation Best Practices',
        criteria_id: 'P12',
        description: 'Cut landscape water demand.',
        children: [node({ id: 11, parent_id: 1, criteria_id: 'P12', title: 'Aim' })],
      }),
    )

    expect(
      within(screen.getByTestId('selected-criterion-header')).getByText(
        /Aim: Cut landscape water demand/,
      ),
    ).toBeInTheDocument()
  })

  it('opens the selected root note from the panel title', async () => {
    const user = userEvent.setup()
    const onToggleNote = vi.fn()
    const root = node({
      id: 1,
      title: 'Irrigation Best Practices',
      criteria_id: 'P12',
      children: [node({ id: 11, parent_id: 1, criteria_id: 'P12', title: 'Aim' })],
    })
    const { rerender } = renderPanel(root, { onToggleNote })

    await user.click(screen.getByTestId('notes-toggle-1'))
    expect(onToggleNote).toHaveBeenCalledWith(1)

    rerender(
      <>
        <SelectedCriterionHeader
          node={root}
          note="Need a drip layout"
          noteOpen
          onNoteChange={vi.fn()}
          onToggleNote={() => onToggleNote(root.id)}
        />
        <ScorecardTree
          criteria={[root]}
          notes={{ '1': 'Need a drip layout' }}
          expandedNotes={new Set([1])}
          onToggle={vi.fn()}
          onNoteChange={vi.fn()}
          onToggleNote={onToggleNote}
          isInactive={() => false}
          selectedId={root.id}
        />
      </>,
    )

    expect(screen.getByTestId('note-1')).toHaveValue('Need a drip layout')
    expect(
      within(screen.getByTestId('selected-criterion-header')).getByTestId('note-1'),
    ).toBeInTheDocument()
  })

  it('hides maybe/yes/target chips on min_selections children even when the parent is NODE', () => {
    renderPanel(
      node({
        id: 16100,
        title: 'Irrigation Best Practices',
        criteria_id: 'P12',
        max_points: 1,
        children: [
          node({
            id: 16105,
            parent_id: 16100,
            title:
              'Use water efficient irrigation systems such as: (1 point for any three strategies)',
            criteria_id: 'P12',
            criteria_state: 'NODE',
            rules: { min_selections: 3, max_selections: 4 },
            max_points: 1,
            points_attempted: 1,
            points_maybe: 0,
            children: [
              node({
                id: 16106,
                parent_id: 16105,
                criteria_id: 'P12.1',
                title: 'Sprinklers',
                criteria_state: 'SUB_NODE',
                selectable: true,
                attempted: true,
                attempt_state: 'YES',
                points_attempted: 0,
                max_points: 1,
              }),
            ],
          }),
        ],
      }),
    )

    expect(
      within(screen.getByTestId('criterion-16105')).getByLabelText('0 maybe, 1 yes, 1 max'),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('criterion-16106')).queryByLabelText(/maybe.*yes.*max/),
    ).not.toBeInTheDocument()
  })

  it('hides maybe/yes/target chips on count-based selection children but keeps the parent chips', () => {
    renderPanel(
      node({
        id: 16100,
        title: 'Irrigation Best Practices',
        criteria_id: 'P12',
        max_points: 1,
        children: [
          node({
            id: 16105,
            parent_id: 16100,
            title:
              'Use water efficient irrigation systems such as: (1 point for any three strategies)',
            criteria_id: 'P12',
            criteria_state: 'SUB_ROOT',
            rules: { '3': 1 },
            max_points: 1,
            points_attempted: 1,
            points_maybe: 0,
            children: [
              node({
                id: 16106,
                parent_id: 16105,
                criteria_id: 'P12.1',
                title: 'Sprinklers',
                criteria_state: 'SUB_NODE',
                selectable: true,
                attempted: true,
                attempt_state: 'YES',
                points_attempted: 0,
                max_points: 1,
              }),
              node({
                id: 16107,
                parent_id: 16105,
                criteria_id: 'P12.2',
                title: 'Drip irrigation',
                criteria_state: 'SUB_NODE',
                selectable: true,
                attempted: true,
                attempt_state: 'YES',
                points_attempted: 0,
                max_points: 1,
              }),
            ],
          }),
        ],
      }),
    )

    expect(
      within(screen.getByTestId('criterion-16105')).getByLabelText('0 maybe, 1 yes, 1 max'),
    ).toBeInTheDocument()
    expect(screen.getByTestId('criterion-16106')).toHaveTextContent('Sprinklers')
    expect(
      within(screen.getByTestId('criterion-16106')).queryByLabelText(/maybe.*yes.*max/),
    ).not.toBeInTheDocument()
    expect(
      within(screen.getByTestId('criterion-16107')).queryByLabelText(/maybe.*yes.*max/),
    ).not.toBeInTheDocument()
  })

  it('shows an enabled toggle on ALTERNATIVE+BRANCH and a derived disabled toggle on a normal BRANCH', () => {
    renderPanel(
      node({
        id: 9,
        title: 'Rainwater Harvesting',
        criteria_id: 'P9',
        children: [
          node({
            id: 91,
            parent_id: 9,
            criteria_id: 'P-9.1',
            title: 'Case 1',
            criteria_state: 'BRANCH',
            criteria_status: 'ALTERNATIVE',
            selectable: true,
            attempt_state: 'YES',
            children: [
              node({
                id: 911,
                parent_id: 91,
                title: 'Minimum storage',
                criteria_state: 'NODE',
                mandatory: true,
                attempt_state: 'YES',
              }),
            ],
          }),
          node({
            id: 41,
            parent_id: 9,
            criteria_id: '4.1',
            title: 'Parking coverage',
            criteria_state: 'BRANCH',
            attempt_state: 'YES',
            children: [
              node({
                id: 42,
                parent_id: 41,
                title: '40%',
                criteria_state: 'NODE',
                selectable: true,
                attempt_state: 'YES',
              }),
            ],
          }),
          node({
            id: 99,
            parent_id: 9,
            title: 'Empty branch',
            criteria_state: 'BRANCH',
            selectable: false,
          }),
        ],
      }),
    )

    const caseToggle = screen.getByTestId('attempt-toggle-91')
    expect(caseToggle.querySelector('button[aria-label="Mark yes"]')).not.toBeDisabled()
    expect(
      screen.getByTestId('derived-toggle-41').querySelector('button[aria-label="Mark yes"]'),
    ).toBeDisabled()
    expect(screen.queryByTestId('attempt-toggle-99')).not.toBeInTheDocument()
    expect(screen.queryByTestId('derived-toggle-99')).not.toBeInTheDocument()
  })

  it('opens the GEM calculator for every calc id on the selected criterion', async () => {
    const user = userEvent.setup()
    const onCalculatorSave = vi.fn()
    renderPanel(
      node({
        id: 8,
        title: 'Landscape Best Practices',
        criteria_id: '8',
        description: 'Reduce irrigation demand.',
        max_points: 3,
        calculator_id: ['C-P06-01', 'C-P23-03'],
        children: [node({ id: 81, parent_id: 8, criteria_id: '8.1', title: 'Pavers' })],
      }),
      { onCalculatorSave },
    )

    await user.click(screen.getByTestId('calculator-8'))

    const dialog = screen.getByRole('dialog', { name: 'Landscape Best Practices' })
    expect(dialog).toHaveTextContent('8')
    expect(dialog).toHaveTextContent('3 pts')
    expect(dialog).toHaveTextContent('Reduce irrigation demand.')
    expect(
      within(dialog).getByRole('heading', { name: 'Landscape area percentage' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('heading', { name: 'Lighting power density' }),
    ).toBeInTheDocument()
    expect(within(dialog).getByTestId('field-site_area_m2')).toBeDisabled()
    expect(within(dialog).getByText('SP_01')).toBeInTheDocument()

    const area = within(dialog).getByTestId('field-landscape_natural_m2')
    await user.clear(area)
    await user.type(area, '100')
    expect(area).toHaveValue('100')
    await user.click(within(dialog).getByTestId('gem-reset'))
    expect(within(dialog).getByTestId('field-landscape_natural_m2')).toHaveValue('450')

    await user.click(within(dialog).getByTestId('gem-save'))
    expect(onCalculatorSave).toHaveBeenCalledWith(
      expect.objectContaining({ creditId: 'criterion-8' }),
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens a calculator from a child criterion and dismisses it', async () => {
    const user = userEvent.setup()
    renderPanel(
      node({
        id: 1,
        title: 'Site',
        criteria_id: 'P1',
        children: [
          node({
            id: 11,
            parent_id: 1,
            criteria_id: '1.1',
            title: 'Unknown calculator',
            max_points: 1,
            calculator_id: ['C_P03_99'],
          }),
        ],
      }),
    )

    expect(screen.queryByTestId('calculator-1')).not.toBeInTheDocument()
    await user.click(screen.getByTestId('calculator-11'))

    const dialog = screen.getByRole('dialog', { name: 'Unknown calculator' })
    expect(within(dialog).getByRole('heading', { name: 'C-P03-99' })).toBeInTheDocument()
    expect(dialog).toHaveTextContent('1 pt')

    await user.click(within(dialog).getByTestId('gem-dismiss'))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.getByTestId('calculator-11')).toHaveFocus()
    })
    expect(screen.queryByText('Calculator dismissed.')).not.toBeInTheDocument()
  })

  it('dims the scorecard behind the dialog and closes from the backdrop or Escape', async () => {
    const user = userEvent.setup()
    renderPanel(
      node({
        id: 8,
        title: 'Landscape Best Practices',
        criteria_id: '8',
        max_points: 3,
        calculator_id: ['C-P06-01'],
        children: [node({ id: 81, parent_id: 8, criteria_id: '8.1', title: 'Pavers' })],
      }),
    )

    const button = screen.getByTestId('calculator-8')
    await user.click(button)

    const dialog = screen.getByRole('dialog', { name: 'Landscape Best Practices' })
    expect(dialog).toHaveFocus()
    expect(dialog).toHaveClass('bg-white')
    expect(screen.getAllByRole('button', { name: /See how it works/ })[0]).not.toHaveFocus()
    expect(screen.getByTestId('scorecard-tree')).toBeInTheDocument()
    expect(screen.getByTestId('selected-criterion-header')).toBeInTheDocument()
    expect(screen.getByTestId('gem-calculator-overlay')).toHaveClass('bg-black/40')
    expect(dialog).toHaveClass('max-h-[90vh]')
    expect(screen.queryByRole('heading', { name: 'GEM Calculator' })).not.toBeInTheDocument()
    expect(screen.queryByText('GEM Calculator')).not.toBeInTheDocument()
    const body = screen.getByTestId('gem-calculator-body')
    expect(body).toHaveClass('overflow-y-auto')
    expect(body).not.toContainElement(screen.getByTestId('gem-save'))
    expect(document.body).toHaveAttribute('data-scroll-locked')

    screen.getByTestId('gem-save').focus()
    await user.tab()
    expect(button).not.toHaveFocus()
    expect(dialog).toContainElement(document.activeElement as HTMLElement)

    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(button).toHaveFocus()
    })
    expect(document.body).not.toHaveAttribute('data-scroll-locked')

    await user.click(button)
    await user.click(screen.getByTestId('gem-calculator-overlay'))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(button).toHaveFocus()
    })
  })
})
