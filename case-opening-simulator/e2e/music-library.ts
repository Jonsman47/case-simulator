import { expect, type Page } from '@playwright/test'

// Local Vite can already have an opted-in library. The static release must
// work with a selected folder and must not silently play substitutes on CI.
export async function connectTestKits(page: Page) {
  const start=page.getByRole('button',{name:'Start quiz'})
  const choose=page.getByRole('button',{name:'Choose CS2 folder'})
  await expect(start.or(choose)).toBeVisible({timeout:15000})
  if (await choose.isVisible()) {
    await expect(start).toHaveCount(0)
    if (!process.env.CS2_GAME_DIR) return false
    await page.locator('.kit-connect input[type=file]').setInputFiles(process.env.CS2_GAME_DIR)
  }
  await expect(start).toBeEnabled({timeout:15000})
  return true
}
