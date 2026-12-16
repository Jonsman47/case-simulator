// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Rarity, WearCondition } from '../data/models'
import { AcquisitionReveal } from './AcquisitionReveal'
import { craftPremium } from '../stickers/economy'
import { formatCurrency } from '../utils/format'

const acquisition = {
  id: 'trade-reveal-1',
  createdAt: 1,
  source: 'trade-up' as const,
  item: {
    id: 'output', weapon: 'AK-47', finish: 'Result', rarity: Rarity.Classified,
    baseValue: 100, caseIds: ['case'], image: '/output.png', instanceId: 'result-instance',
    wear: WearCondition.MinimalWear, floatValue: .12, marketValue: 85, isLocked: false,
    isFavorited: false, discoveredAt: 1, paintSeed: 661, statTrak: true,
  },
}

describe('AcquisitionReveal', () => {
  afterEach(()=>{cleanup();vi.useRealTimers()})
  it('shows acquired stickers and separates their contribution from the pattern premium', () => {
    const item = {
      ...acquisition.item,
      appliedStickers: [{ stickerId: 'sticker-60', side: 'front' as const, x: .5, y: .35, rotation: 5 }],
      pattern: { name: 'Rare pattern', family: 'patterned' as const, tier: 'rare' as const, referenceConfidence: 'estimated' as const, premiumMultiplier: 2 },
    }
    render(<AcquisitionReveal acquisition={{ ...acquisition, source: 'market-buy', item }} onClaim={() => undefined} />)
    expect(screen.getByAltText(/iBUYPOWER/)).toBeInTheDocument()
    expect(screen.getByText('+$42.50 (2.00x)')).toBeInTheDocument()
    expect(screen.getByText('+' + formatCurrency(craftPremium(item)))).toBeInTheDocument()
    expect(screen.getAllByText(formatCurrency(item.marketValue + craftPremium(item)))).toHaveLength(2)
  })

  it('uses a skippable saved-result sequence for Trade-Ups', () => {
    const claim = vi.fn()
    render(<AcquisitionReveal acquisition={acquisition} onClaim={claim} tradeUpResult={{ inputValue: 100, outputValue: 85, profit: -15 }} />)
    expect(screen.getByText('Contract sealed')).toBeVisible()
    expect(screen.getByText('Exchanging skins')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Skip reveal' }))
    expect(screen.getByText('Contract Result')).toBeVisible()
    expect(screen.getByText('StatTrak™')).toBeVisible()
    expect(screen.getByText('-$15.00')).toBeVisible()
    expect(claim).not.toHaveBeenCalled()
  })

  it('combines the exact five inputs, reveals a gold result and claims once',()=>{
    vi.useFakeTimers()
    const claim=vi.fn()
    const inputs=Array.from({length:5},(_,i)=>({...acquisition.item,instanceId:'in-'+i,image:'/input-'+i+'.png'}))
    const result={...acquisition,item:{...acquisition.item,rarity:Rarity.SpecialItem}}
    render(<AcquisitionReveal acquisition={result} inputs={inputs} onClaim={claim}/>)
    const dialog=screen.getByRole('dialog',{name:'Trade-Up reveal'})
    expect(dialog).toHaveAttribute('data-tier','4')
    expect([...dialog.querySelectorAll('.exchange-stack img')].map(img=>img.getAttribute('src'))).toEqual(inputs.map(i=>i.image))
    expect(screen.getByRole('button',{name:'Skip reveal'})).toHaveFocus()
    act(()=>{vi.advanceTimersByTime(1800)})
    expect(dialog).toHaveAttribute('data-phase','result')
    expect(claim).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button',{name:'Claim'}))
    fireEvent.keyDown(document,{key:'Escape'})
    expect(claim).toHaveBeenCalledExactlyOnceWith(acquisition.id)
  })

  it('reveals immediately when reduced motion is enabled', () => {
    render(<AcquisitionReveal acquisition={acquisition} onClaim={() => undefined} reducedMotion />)
    expect(screen.getByText('Contract Result')).toBeVisible()
    expect(screen.queryByText('Contract sealed')).not.toBeInTheDocument()
  })
})
