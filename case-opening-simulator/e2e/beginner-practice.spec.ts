import { expect, test } from '@playwright/test'

const saveKey = 'case-opening-simulator:game-state'

test('Trade-Up guide is readable without a practice game', async ({page})=>{
  await page.setViewportSize({width:375,height:812})
  await page.goto('/help')
  await page.getByRole('button',{name:'Skip beginner tutorial'}).click()
  await page.getByRole('link',{name:'Trade-Up guide'}).click()
  await expect(page.getByTestId('help-article')).toContainText('All ten inputs are consumed')
  await page.goto('/trade-ups?practice=1')
  await expect(page.getByText('Feature locked',{exact:true})).toBeVisible()
})

test('a player who cannot afford a case sees Work and Inventory routes', async ({ page }) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.waitForFunction((key) => Boolean(JSON.parse(localStorage.getItem(key) ?? '{}').state), saveKey)
  const lowCashSave = await page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key) ?? '{}')
    save.state.money = 0
    save.state.dailyRewards.openingCredits = 0
    return JSON.stringify(save)
  }, saveKey)
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: saveKey, value: lowCashSave })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Cases', exact: true })).toBeVisible()
  const guidance = page.getByRole('region', { name: 'Running Low on Cash' })
  await expect(guidance).toContainText('You can earn more money through Work', { timeout: 15_000 })
  await expect(guidance.getByRole('link', { name: 'Earn Money' })).toHaveAttribute('href', '/work')
  await expect(guidance.getByRole('link', { name: 'View Inventory' })).toHaveAttribute('href', '/inventory')
})
