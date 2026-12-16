import { getPrimaryNavigationItems, type NavigationItem } from './navigation'
import type { GameState } from './gameState'
import { getFeatureProgress } from '../progression/featureUnlocks'

const featurePaths: Record<string, string> = { '/collection-book': 'collection-book', '/quests': 'quests', '/market': 'market', '/cswear': 'cswear', '/trade-ups': 'trade-ups', '/business': 'business', '/prestige': 'prestige' }
export function lockedFeature(state: GameState, path: string) {
  const id = featurePaths[path]
  return id ? getFeatureProgress(state).find((feature) => feature.id === id && !feature.unlocked) : undefined
}

export function visibleNavigation(state: GameState,isAdminUser=false) {
  const all=getPrimaryNavigationItems(isAdminUser)
  if(!state.ui.onboarding.guided || state.ui.onboarding.isReviewing) return all
  const count=state.statistics.casesOpened
  function visible(item:NavigationItem) {
    if(lockedFeature(state,item.path)) return false
    if(['/market','/cswear','/career','/progress','/stickers','/rewards'].includes(item.path)) return count>=5
    if(['/trophy-room','/auto-sell','/events'].includes(item.path)) return count>=10
    return item.path!=='/quests' || count>=3
  }
  return all.filter(visible).map(i=>({...i,items:i.items?.filter(visible)}))
}
