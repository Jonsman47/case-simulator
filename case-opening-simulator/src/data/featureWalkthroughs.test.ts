import { describe, expect, it } from 'vitest'
import { getWalkthrough } from './featureWalkthroughs'

describe('feature introductions', () => {
  it('opens a real walkthrough for every introduced destination', () => {
    for (const path of ['/collection-book', '/quests', '/market', '/cswear', '/trade-ups', '/business', '/prestige']) {
      const guide = getWalkthrough(path)
      expect(guide?.steps.length, path).toBeGreaterThan(0)
      expect(guide?.steps.every((step) => step.target.length > 0), path).toBe(true)
    }
  })
})
