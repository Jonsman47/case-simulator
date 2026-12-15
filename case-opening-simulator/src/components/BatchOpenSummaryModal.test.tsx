/** @vitest-environment jsdom */
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Rarity, WearCondition, type SkinInstance } from '../data/models'
import { BatchOpenSummaryModal } from './BatchOpenSummaryModal'

const makeItem = (instanceId: string): SkinInstance => ({
  id: 'same-skin', instanceId, weapon: 'AK-47', finish: 'Redline', rarity: Rarity.Classified,
  baseValue: 42, caseIds: ['starter_case'], image: '/assets/placeholder.png',
  wear: WearCondition.FieldTested, floatValue: 0.234, marketValue: 30,
  isLocked: false, isFavorited: false, discoveredAt: 1,
})

describe('case result selling', () => {
  afterEach(cleanup)
  it('shows committed total cost with the Opening Funds breakdown', () => {
    const item = makeItem('cost-example')
    render(<BatchOpenSummaryModal autoSoldItems={[]} caseName="Starter" items={[item]} inventory={[item]} transactions={[]} getSelectedItemsValue={() => 25} onSellSelected={vi.fn()} onToggleFavorite={vi.fn()} onToggleLock={vi.fn()} onClose={vi.fn()} openedCount={1} openingCost={26.5} openingFundsUsed={10.5} cashSpent={16} saleValue={0} skipAnimations />)
    expect(screen.getByText('Total Opening Cost')).toBeInTheDocument()
    expect(screen.getByText('Opening Funds Used')).toBeInTheDocument()
    expect(screen.getByText('Cash Spent')).toBeInTheDocument()
    expect(screen.getByText('$26.50')).toBeInTheDocument()
    expect(screen.getByText('$10.50')).toBeInTheDocument()
    expect(screen.getByText('$16.00')).toBeInTheDocument()
  })
  it('selects and sells one of two visually identical committed instances', () => {
    const first = makeItem('first-instance')
    const second = makeItem('second-instance')
    const onSellSelected = vi.fn()
    const props = {
      autoSoldItems: [], caseName: 'Starter', items: [first, second], inventory: [first, second],
      transactions: [], getSelectedItemsValue: (ids: string[]) => ids.length * 25,
      onSellSelected, onToggleFavorite: vi.fn(), onToggleLock: vi.fn(),
      onClose: vi.fn(), openedCount: 2, saleValue: 0, skipAnimations: true,
    }
    const view = render(<BatchOpenSummaryModal {...props} />)
    fireEvent.click(screen.getByRole('button', { name: /Select spares/ }))
    expect(screen.getByText('1 of 2 Selected')).toBeInTheDocument()
    expect(onSellSelected).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Clear Selection' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /case 1/i }))
    expect(screen.getByText('1 of 2 Selected')).toBeInTheDocument()
    expect(screen.getByText('Instant Sale Total: $25.00')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sell Selected' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sell items (1)' }))
    expect(onSellSelected).toHaveBeenCalledWith(['first-instance'], 25)

    view.rerender(<BatchOpenSummaryModal {...props} inventory={[second]} transactions={[{
      id: 'sale-1', type: 'instant-sale', item: first, price: 25, fairMarketValue: 30, createdAt: 2,
    }]} />)
    expect(screen.getByRole('status')).toHaveTextContent('Sold one item for $25.00.')
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
  })

  it('excludes locked and favorited items from default selection', () => {
    const first = makeItem('locked')
    first.isLocked = true
    const second = makeItem('favorite')
    second.isFavorited = true
    render(<BatchOpenSummaryModal autoSoldItems={[]} caseName="Starter" items={[first, second]} inventory={[first, second]} transactions={[]} getSelectedItemsValue={() => 0} onSellSelected={vi.fn()} onToggleFavorite={vi.fn()} onToggleLock={vi.fn()} onClose={vi.fn()} openedCount={2} saleValue={0} skipAnimations />)
    fireEvent.click(screen.getByRole('button', { name: 'Select All' }))
    expect(screen.getByText('0 of 2 Selected')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sell Selected' })).toBeDisabled()
  })
})
