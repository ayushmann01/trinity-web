import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GemCalculatorPanel } from '@/features/gem-calculator/components/GemCalculatorPanel'
import { mapCalculatorResponse } from '@/features/gem-calculator/lib/mapCalculatorResponse'
import {
  chainedCalculatorCredit,
  fixturesCalculatorCredit,
  landscapeCalculatorCreditComputed,
  landscapeCalculatorCreditEmpty,
  p9EmptyCalculatorCredit,
} from '@/features/gem-calculator/mock/calculatorApiFixture'
import { gemLandscapeWaterCredit } from '@/features/gem-calculator/mock/gemCalculatorMock'

function renderPanel(onSave = vi.fn()) {
  return render(<GemCalculatorPanel credit={gemLandscapeWaterCredit} onSave={onSave} />)
}

describe('GemCalculatorPanel', () => {
  it('renders the credit, both landscape cards, and the fixtures table from the mock', () => {
    renderPanel()

    expect(screen.queryByRole('heading', { name: 'GEM Calculator' })).not.toBeInTheDocument()
    expect(screen.queryByText('GEM Calculator')).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Landscape Area Water Consumption' }),
    ).toBeInTheDocument()
    expect(screen.getByText('P6')).toBeInTheDocument()
    expect(
      screen.getByText(/Plant native \/ adaptive \/ drought-tolerant species/),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { name: 'Landscape Area Calculator' })).toHaveLength(2)
    expect(
      screen.getByRole('heading', { name: 'Rainwater Storage & Harvesting Calculator' }),
    ).toBeInTheDocument()
    expect(screen.getByText('SP_01')).toBeInTheDocument()
    expect(screen.getByText('SP_03')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Room1')).toBeInTheDocument()
    expect(screen.getByTestId('field-landscape-1-site')).toBeDisabled()
    expect(screen.getByTestId('field-landscape-1-site')).toHaveValue('5000')
    expect(screen.getAllByText('Abdus Samad • 12 Sep').length).toBeGreaterThan(0)
  })

  it('recomputes the percentage and benchmark from landscape area / site area', async () => {
    const user = userEvent.setup()
    renderPanel()

    // 450 + 450 + 450 = 1350 / 5000 = 27, which meets >=15% · 2 pts
    expect(screen.getByTestId('landscape-1-percentage')).toHaveTextContent('27%')
    expect(screen.getByTestId('landscape-1-benchmark-gte-15')).toHaveAttribute(
      'data-active',
      'true',
    )
    expect(screen.getByTestId('landscape-1-benchmark-gte-10')).toHaveAttribute(
      'data-active',
      'false',
    )
    expect(screen.getByTestId('rainwater-percentage')).toHaveTextContent('27%')

    const firstLandscape = screen.getByTestId('field-landscape-1-landscape-1')
    await user.clear(firstLandscape)
    await user.type(firstLandscape, '150')

    // 150 + 450 + 450 = 1050 / 5000 = 21, still the 2 pt tier
    expect(screen.getByTestId('landscape-1-percentage')).toHaveTextContent('21%')
    expect(screen.getByTestId('rainwater-percentage')).toHaveTextContent('21%')
    // The second card keeps its own inputs.
    expect(screen.getByTestId('landscape-2-percentage')).toHaveTextContent('27%')

    await user.clear(firstLandscape)
    await user.type(firstLandscape, '0')
    await user.clear(screen.getByTestId('field-landscape-1-landscape-2'))
    await user.type(screen.getByTestId('field-landscape-1-landscape-2'), '300')
    await user.clear(screen.getByTestId('field-landscape-1-landscape-3'))
    await user.type(screen.getByTestId('field-landscape-1-landscape-3'), '300')

    // 0 + 300 + 300 = 600 / 5000 = 12 → >=10% · 1 pt, and rainwater's 10–20% · 2 pts
    expect(screen.getByTestId('landscape-1-percentage')).toHaveTextContent('12%')
    expect(screen.getByTestId('landscape-1-benchmark-gte-10')).toHaveAttribute(
      'data-active',
      'true',
    )
    expect(screen.getByTestId('landscape-1-benchmark-gte-15')).toHaveAttribute(
      'data-active',
      'false',
    )
    expect(screen.getByTestId('rainwater-benchmark-band-10-20')).toHaveAttribute(
      'data-active',
      'true',
    )
    expect(screen.getByText('Your landscape area is 12% of the site area')).toBeInTheDocument()
  })

  it('resets edits and reports the current values on save', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    renderPanel(onSave)

    const title = screen.getByTestId('fixture-sp-01-title')
    await user.clear(title)
    await user.type(title, 'Lobby')
    expect(title).toHaveValue('Lobby')

    await user.click(screen.getByTestId('gem-reset'))
    expect(screen.getByTestId('fixture-sp-01-title')).toHaveValue('Room1')
    expect(screen.getByTestId('landscape-1-percentage')).toHaveTextContent('27%')

    await user.click(screen.getByTestId('gem-save'))
    expect(screen.getByTestId('gem-calculator')).toBeInTheDocument()
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        creditId: 'gem-p6-landscape-water',
        values: expect.objectContaining({
          fields: expect.objectContaining({ 'landscape-1-site': '5000' }),
        }),
      }),
    )
  })

  it('closes through onDismiss instead of the standalone dismissed screen', async () => {
    const user = userEvent.setup()
    const onDismiss = vi.fn()
    render(<GemCalculatorPanel credit={gemLandscapeWaterCredit} onDismiss={onDismiss} />)

    await user.click(screen.getByTestId('gem-dismiss'))
    expect(onDismiss).toHaveBeenCalledOnce()
    expect(screen.queryByText('Calculator dismissed.')).not.toBeInTheDocument()
    expect(screen.getByTestId('gem-calculator')).toBeInTheDocument()
  })

  it('shows the server metric and keeps profile fields read-only', () => {
    const credit = mapCalculatorResponse(landscapeCalculatorCreditComputed)
    if (!credit) throw new Error('expected credit')
    render(<GemCalculatorPanel credit={credit} />)

    expect(screen.getByTestId('C-P06-01-percentage')).toHaveTextContent('9%')
    expect(screen.getByTestId('field-site_area_m2')).toBeDisabled()
    expect(screen.getByTestId('field-project_type')).toBeDisabled()
    expect(screen.getByTestId('field-landscape_natural_m2')).not.toBeDisabled()
  })

  it('hides missing-inputs banners and the 0% result until a metric exists', () => {
    const credit = mapCalculatorResponse(chainedCalculatorCredit)
    if (!credit) throw new Error('expected credit')
    render(<GemCalculatorPanel credit={credit} />)

    expect(screen.getByRole('heading', { name: 'Catchment runoff' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Rainwater reuse share' })).toBeInTheDocument()
    expect(screen.queryByText(/Missing inputs:/)).not.toBeInTheDocument()
    expect(screen.getByTestId('C-P09-03-result-placeholder')).toHaveTextContent(
      'Enter inputs to see the result',
    )
  })

  it('renders loading, error, and empty states', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const { rerender } = render(
      <GemCalculatorPanel credit={gemLandscapeWaterCredit} loadState="loading" />,
    )
    expect(screen.getByTestId('gem-calculator-loading')).toBeInTheDocument()
    expect(screen.getByTestId('gem-save')).toBeDisabled()

    rerender(
      <GemCalculatorPanel
        credit={gemLandscapeWaterCredit}
        loadState="error"
        onRetry={onRetry}
      />,
    )
    expect(screen.getByTestId('gem-calculator-error')).toHaveTextContent(
      'Could not load this calculator.',
    )
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledOnce()

    rerender(<GemCalculatorPanel credit={gemLandscapeWaterCredit} loadState="empty" />)
    expect(screen.getByTestId('gem-calculator-empty')).toHaveTextContent(
      'No calculators for this criterion.',
    )
  })

  it('adds and removes repeating rows when row edits are allowed', async () => {
    const user = userEvent.setup()
    const credit = mapCalculatorResponse(fixturesCalculatorCredit)
    if (!credit) throw new Error('expected credit')
    render(<GemCalculatorPanel credit={credit} allowRowEdits />)

    expect(screen.getByText('SP_01')).toBeInTheDocument()
    expect(screen.getByText('SP_02')).toBeInTheDocument()
    await user.click(screen.getByTestId('fixture-add-row'))
    expect(screen.getByText('SP_03')).toBeInTheDocument()
    await user.click(screen.getByTestId('fixture-C-P23-03-row-0-remove'))
    expect(screen.queryByText('SP_01')).not.toBeInTheDocument()
    expect(screen.getByText('SP_02')).toBeInTheDocument()
  })

  it('does not show Apply buttons unless canApply is set', () => {
    renderPanel()
    expect(screen.queryByTestId('gem-apply-yes')).not.toBeInTheDocument()
    expect(screen.getByTestId('gem-save')).toBeInTheDocument()
  })

  it('hides 0% on a never-computed landscape calc and shows the profile unit', () => {
    const credit = mapCalculatorResponse(landscapeCalculatorCreditEmpty)
    if (!credit) throw new Error('expected credit')
    render(<GemCalculatorPanel credit={credit} />)

    expect(screen.queryByTestId('C-P06-01-percentage')).not.toBeInTheDocument()
    expect(screen.getByTestId('C-P06-01-result-placeholder')).toHaveTextContent(
      'Enter inputs to see the result',
    )
    expect(screen.getByTestId('field-site_area_m2')).toHaveValue('5000')
    expect(screen.getAllByText('m²').length).toBeGreaterThan(0)
    expect(screen.queryByText('This value cannot be saved')).not.toBeInTheDocument()
  })

  it('wraps long P9 headers, leaves title empty, and notes a missing calc module', () => {
    const credit = mapCalculatorResponse(p9EmptyCalculatorCredit)
    if (!credit) throw new Error('expected credit')
    render(<GemCalculatorPanel credit={credit} allowRowEdits fieldErrors={{ surface_area_m2: 'This value cannot be saved' }} />)

    expect(
      screen.getByText(/Annual rainfall for each of last four consecutive years/),
    ).toBeInTheDocument()
    expect(screen.getByText(/Number of rainy days for each/)).toBeInTheDocument()
    expect(screen.getByText('SP_01')).toBeInTheDocument()
    expect(screen.getByTestId('fixture-C-P09-01-row-0-title')).toHaveValue('')
    expect(screen.getByTestId('fixture-C-P09-01-row-0-title')).toHaveAttribute(
      'placeholder',
      'Surface 1',
    )
    expect(screen.getByTestId('C-P09-01-result-placeholder')).toHaveTextContent(
      'Calculation not available yet',
    )
    expect(screen.getByTestId('C-P09-02-result-placeholder')).toHaveTextContent(
      'Calculation not available yet',
    )
    expect(screen.getByLabelText('Surface area (m²)')).toBeInTheDocument()
    expect(screen.queryByText('This value cannot be saved')).not.toBeInTheDocument()
    expect(screen.queryByTestId('C-P09-01-percentage')).not.toBeInTheDocument()
  })
})
