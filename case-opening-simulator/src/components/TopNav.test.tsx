/**
 * @vitest-environment jsdom
 */
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { getPrimaryNavigationItems } from '../data/navigation'
import { TopNav } from './TopNav'

afterEach(() => {
  cleanup()
})

describe('TopNav', () => {
  it('closes a desktop dropdown on selection, outside click, and Escape', () => {
    render(<MemoryRouter initialEntries={['/cases']}><TopNav /></MemoryRouter>)
    const toggle = screen.getByRole('button', { name: 'Open Inventory menu' })
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(screen.getByRole('menuitem', { name: 'Inventory' }))
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    fireEvent.pointerDown(document.body)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })
  function RouteControl() {
    const navigate = useNavigate()
    return <button onClick={() => navigate('/quests?tab=hunts')} type="button">Change quest tab</button>
  }
  it('keeps Credits as the final right-aligned red navigation item and Work in normal tabs', () => {
    expect(getPrimaryNavigationItems()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          label: 'Work',
          path: '/work',
        }),
      ]),
    )
    expect(getPrimaryNavigationItems().at(-1)).toMatchObject({
      align: 'right',
      label: 'Credits',
      path: '/credits',
      tone: 'danger',
    })
    expect(getPrimaryNavigationItems().find((item) => item.label === 'Trading')?.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ label: 'Price Checker', path: '/market' }),
        expect.objectContaining({ label: 'CSWEAR', path: '/cswear' }),
      ]),
    )
  })

  it('exposes exactly four consolidated progression destinations', () => {
    const progression = getPrimaryNavigationItems().find((item) => item.label === 'Progression')
    expect(progression?.items?.map((item) => [item.label, item.path])).toEqual([
      ['Business', '/business'],
      ['Career & Upgrades', '/career'],
      ['Prestige', '/prestige'],
      ['Achievements & Stats', '/progress'],
    ])
    expect(progression?.items?.some((item) => item.path === '/automation')).toBe(false)
    expect(progression?.items?.some((item) => item.path === '/skill-tree')).toBe(false)
    expect(progression?.items?.some((item) => item.path === '/upgrades')).toBe(false)
  })

  it('opens a mobile navigation drawer and closes it after route selection', () => {
    render(
      <MemoryRouter initialEntries={['/inventory']}>
        <TopNav />
      </MemoryRouter>,
    )

    const menuButton = screen.getByRole('button', {
      name: 'Open navigation menu, current screen Inventory',
    })

    expect(menuButton).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(menuButton)

    expect(menuButton).toHaveAttribute('aria-expanded', 'true')

    const drawer = screen.getByRole('dialog', { name: 'Primary navigation' })

    fireEvent.click(within(drawer).getByRole('link', { name: 'Cases' }))

    expect(screen.queryByRole('dialog', { name: 'Primary navigation' })).not.toBeInTheDocument()
  })

  it('closes the drawer after a query navigation or Escape', () => {
    render(<MemoryRouter initialEntries={['/quests']}><TopNav /><RouteControl /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: /Open navigation menu/ }))
    expect(screen.getByRole('dialog', { name: 'Primary navigation' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Change quest tab' }))
    expect(screen.queryByRole('dialog', { name: 'Primary navigation' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Open navigation menu/ }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Primary navigation' })).not.toBeInTheDocument()
  })

  it('only shows the admin panel link for admin users', () => {
    render(
      <MemoryRouter initialEntries={['/market']}>
        <TopNav />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', {
      name: 'Open navigation menu, current screen Trading',
    }))

    expect(screen.queryByRole('link', { name: 'Admin Panel' })).not.toBeInTheDocument()

    cleanup()

    render(
      <MemoryRouter initialEntries={['/market']}>
        <TopNav isAdminUser />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', {
      name: 'Open navigation menu, current screen Trading',
    }))

    expect(screen.getAllByRole('link', { name: 'Admin Panel' }).length).toBeGreaterThan(0)
  })
})
