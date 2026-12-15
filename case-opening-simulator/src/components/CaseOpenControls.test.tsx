/**
 * @vitest-environment jsdom
 */
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CaseStatus, type CaseDefinition } from '../data/models'
import { CaseOpenControls } from './CaseOpenControls'

const caseDef: CaseDefinition = {
  id: 'kilowatt_case',
  name: 'Kilowatt Case',
  cost: 2.65,
  status: CaseStatus.Unlocked,
  dropTable: [{ skinId: 'ak47_redline', weight: 1 }],
  image: '/assets/placeholder.png',
}

describe('CaseOpenControls', () => {
  afterEach(cleanup)
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  it('shows all compact quantities with the actual payment under each label', () => {
    const onOpen = vi.fn()

    render(<CaseOpenControls canOpen caseDef={caseDef} money={100} onOpen={onOpen} />)

    expect(screen.getByRole('button', { name: /^open 1$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^open 10$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^open 5$/i })).toHaveTextContent('$13.25 cash')
    expect(screen.queryByRole('button', { name: /open 100/i })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^open 10$/i }))

    expect(onOpen).toHaveBeenCalledWith(10, { skipAnimations: false })
  })

  it('separates the missing cash from the spending limit, even with credits', () => {
    render(<CaseOpenControls canOpen caseDef={caseDef} money={1} openingCredits={2} onOpen={vi.fn()} />)
    const two = screen.getByRole('button', { name: 'Open 2' })
    expect(two).toHaveAttribute('title', 'Short by $2.30')
    const one = screen.getByRole('button', { name: 'Open 1' })
    expect(one).toBeEnabled()
    fireEvent.change(screen.getByPlaceholderText('No limit'), { target: { value:'2' } })
    expect(one).toBeDisabled()
    expect(one).toHaveTextContent('Over spending limit')
  })

  it('keeps all earned five-case steps when max quantity increases', () => {
    const onOpen = vi.fn()

    render(<CaseOpenControls canOpen caseDef={caseDef} maxQuantity={30} money={500} onOpen={onOpen} />)

    expect(screen.getByRole('button', { name: /^open 15$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^open 20$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^open 25$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^open 30$/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /open 100/i })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^open 30$/i }))

    expect(onOpen).toHaveBeenCalledWith(30, { skipAnimations: false })
  })

  it('adds later batch buttons only after progression raises the max quantity', () => {
    const onOpen = vi.fn()

    render(<CaseOpenControls canOpen caseDef={caseDef} maxQuantity={100} money={1_000} onOpen={onOpen} />)

    expect(screen.getByRole('button', { name: /^open 40$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^open 100$/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^open 100$/i }))

    expect(onOpen).toHaveBeenCalledWith(100, { skipAnimations: false })
  })

  it('remembers the last opening quantity for a repeated case-opening loop', () => {
    const firstOpen = vi.fn()
    const firstRender = render(<CaseOpenControls canOpen caseDef={caseDef} money={100} onOpen={firstOpen} />)
    const firstControls = within(firstRender.container)

    fireEvent.click(firstControls.getByRole('button', { name: /^open 5$/i }))
    expect(firstControls.getByRole('button', { name: /^open 5$/i })).toHaveAttribute('aria-pressed', 'true')
    expect(firstControls.getByText('Repeat preference: Open 5')).toBeInTheDocument()

    firstRender.unmount()
    const secondRender = render(<CaseOpenControls canOpen caseDef={caseDef} money={100} onOpen={vi.fn()} />)
    const secondControls = within(secondRender.container)

    expect(secondControls.getByRole('button', { name: /^open 5$/i })).toHaveAttribute('aria-pressed', 'true')
    expect(secondControls.getByText('Repeat preference: Open 5')).toBeInTheDocument()
  })

  it('Quick Opening saves reveal preference and applies it to small batches at level 3', () => {
    const first = render(<CaseOpenControls canOpen caseDef={caseDef} money={100} onOpen={vi.fn()} quickOpeningLevel={2} />)
    fireEvent.click(within(first.container).getByRole('checkbox', { name: 'Skip Animations' }))
    expect(localStorage.getItem('cases:quick-opening-skip')).toBe('true')
    first.unmount()
    const onOpen = vi.fn()
    const second = render(<CaseOpenControls canOpen caseDef={caseDef} money={100} onOpen={onOpen} quickOpeningLevel={3} />)
    expect(within(second.container).getByRole('checkbox', { name: 'Skip Animations' })).toBeChecked()
    fireEvent.click(within(second.container).getByRole('button', { name: /^open 3$/i }))
    expect(onOpen).toHaveBeenCalledWith(3, { skipAnimations: true })
  })
})
