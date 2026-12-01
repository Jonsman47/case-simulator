/** @vitest-environment jsdom */
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TradeUpPractice } from './TradeUpPractice'

describe('TradeUpPractice', () => {
  it('teaches a complete repeatable example without game actions', () => {
    render(<TradeUpPractice onClose={vi.fn()} />)
    expect(screen.getByTestId('trade-up-practice')).toHaveTextContent('Nothing you do here affects your real inventory or money')
    for (let index = 1; index <= 10; index++) fireEvent.click(screen.getByRole('button', { name: new RegExp(`Blue skin ${index}\\s*\\$1`) }))
    expect(screen.getByTestId('trade-up-practice')).toHaveTextContent('10/10 selected')
    for (let index = 0; index < 3; index++) fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    fireEvent.click(screen.getByRole('button', { name: 'Run Practice Trade-Up' }))
    expect(screen.getByRole('status')).toHaveTextContent('Your real items and balances are untouched')
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }))
    expect(screen.getByTestId('trade-up-practice')).toHaveTextContent('0/10 selected')
  })
})
