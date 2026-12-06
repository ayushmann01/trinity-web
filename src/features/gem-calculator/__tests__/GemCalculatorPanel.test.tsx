import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GemCalculatorPanel } from '@/features/gem-calculator/components/GemCalculatorPanel'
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
})
