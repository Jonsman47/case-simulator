import { AssetImage } from './AssetImage'
import { LanguagePicker } from '../i18n/LanguagePicker'
import { confirmLanguage, translate } from '../i18n/language'
import './tutorial.css'
import { getCurrentItemMarketValue } from '../utils/inventory'
import { getInstantProceeds } from '../marketplace/sellingFees'
import { getWearLabel } from '../utils/itemLabels'
import { ArrowLeft, ArrowRight, Pause, Play, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { FeatureId, OnboardingStepId } from '../data/gameState'
import { TutorialDemo } from './TutorialDemo'
import { activityMenu, getWalkthrough, type DemoId } from '../data/featureWalkthroughs'
import { formatCurrency } from '../utils/format'
import { useGame } from '../hooks/useGame'

interface Step {
  id: OnboardingStepId
  title: string
  body: string
  mode: 'dialog' | 'spotlight' | 'wait'
  target?: string
  requiredRoute?: string
  destination?: string
  demo?: DemoId
  recovery: string
}

const steps: Step[] = [
  { id: 'welcome', title: 'Welcome to the Case Simulator', demo: 'welcome', body: 'Open a case to get one random skin, a collectible design you can keep or sell.', mode: 'dialog', recovery: '' },
  { id: 'cash', title: 'Your Money', body: 'Opening Funds pay first. The rest comes from your wallet.', mode: 'spotlight', target: 'wallet-balance', recovery: '' },
  { id: 'cases_nav', title: 'Open Your First Case', demo: 'cases', body: 'Choose Cases to browse for free.', mode: 'spotlight', target: 'desktop-nav-cases', destination: '/cases', recovery: '' },
  { id: 'select_starter_case', title: 'Check the Price', demo: 'select', body: 'Select the highlighted case. The price includes the key.', mode: 'spotlight', target: 'starter-case', requiredRoute: '/cases', recovery: 'If you’re low on cash, try a free job in Work.' },
  { id: 'open_case', title: 'Ready to Open?', demo: 'open', body: 'Open 1 spends the amount shown. Your drop may be worth less.', mode: 'spotlight', target: '[data-guide-target="open-one-button"]', requiredRoute: '/cases', recovery: 'Select an affordable case to see the opening buttons.' },
  { id: 'await_opening_result', title: 'Watch the result', body: 'The center line marks your drop. Skipping the spin keeps the same result.', mode: 'wait', recovery: '' },
  { id: 'understand_drop', title: 'Your First Skin', body: 'Color shows rarity. The estimated price can change.', mode: 'spotlight', target: 'opening-result', recovery: 'Your item is saved.' },
  { id: 'inventory_nav', title: 'Your Inventory', demo: 'inventory', body: 'Your drop is now in Inventory. Open it to see the condition and sale price of your copy.', mode: 'spotlight', target: 'desktop-nav-inventory', destination: '/inventory', recovery: '' },
  { id: 'inspect_item', title: 'Inspect Your Skin', demo: 'inspect', body: 'Select the skin you just opened. We’ll use your copy to explain wear, pattern and price.', mode: 'spotlight', target: 'acquired-item', requiredRoute: '/inventory', recovery: 'Clear your filters to see your drop.' },
  { id: 'selling_vs_cswear', title: 'Turn Skins Into Cash', demo: 'sell', body: 'Now that you know the estimate, select Sell Instantly to preview the payout. You can still cancel.', mode: 'spotlight', target: 'sell-instantly', requiredRoute: '/inventory', recovery: 'Open your skin to see its selling options.' },
  { id: 'quests', title: 'What would you like to try?', body: 'Choose a guided activity. You can try another here or return through Tutorial activities on Home or in Help.', mode: 'dialog', recovery: '' },
  { id: 'work', title: 'Need More Money?', demo: 'work', body: 'Play a free game in Work to earn cash.', mode: 'spotlight', target: 'desktop-nav-work', destination: '/work', recovery: '' },
  { id: 'finish_home', title: "You're Ready", body: 'Visit Home for ideas that match what you own.', mode: 'dialog', recovery: '' },
]

const inspectionLessons = [
  { target: 'inspection-name', title: 'Your Skin', body: 'First comes the weapon, then its skin design.' },
  { target: 'inspection-rarity', title: 'Rarity', body: 'Rarity tells you how uncommon a skin is.' },
  { target: 'inspection-float', title: 'Skin Condition', body: "Float is a wear score from 0 to 1. Lower means less wear. It never changes." },
  { target: 'inspection-pattern', title: 'Pattern', body: "The pattern number identifies the design variation. Some are worth more." },
  { target: 'inspection-value', title: 'What Is Your Skin Worth?', body: "Estimated value is a price guide. Sell Instantly pays 85%. CSWEAR charges a 1% base fee." },
] as const

function useSpotlight(target: string | undefined, active: boolean, identity = '', skipMotion = false) {
  const [measurement, setMeasurement] = useState<{ key: string; rect: DOMRect; viewport: string }>()
  const key = `${identity}:${target}`
  const [settled, setSettled] = useState('')
  useEffect(() => {
    if (!active || !target) return
    const timer = window.setTimeout(()=>setSettled(key), 550)
    return ()=>window.clearTimeout(timer)
  }, [active, target, key])
  useEffect(() => {
    if (!active || !target) return
    let frame = 0
    let trackingMotion = false
    let watched: Element | null = null
    let needsScroll = true
    let resizeObserver: ResizeObserver | undefined
    const measure = () => {
      const choices = [...document.querySelectorAll(target.startsWith('[') || target.startsWith('.') ? target : `[data-onboarding-target="${target}"]`)]
      // Routes and inventories can mount after the guide. Wait for a real
      // layout box, then scroll once without fighting the player's scrolling.
      if (needsScroll) {
        const first = choices.find(node => node.getClientRects().length > 0)
        if (first) {
          const box = first.getBoundingClientRect()
          const stacked = box.right + 380 > innerWidth && box.left < 380
          const tight = stacked && Math.max(box.top, innerHeight - box.bottom) < 340
          if (tight || box.top < 8 || box.bottom > innerHeight - 8) {
            first.scrollIntoView?.({ block: stacked ? 'end' : 'center', inline: 'nearest', behavior: skipMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
          }
          needsScroll = false
        }
      }
      const visible = (candidate: Element) => {
        const box = candidate.getBoundingClientRect()
        if (box.width <= 0 || box.height <= 0 || box.right <= 0 || box.bottom <= 0 || box.left >= innerWidth || box.top >= innerHeight) return false
        for (let node: Element | null = candidate; node; node = node.parentElement) {
          const style = getComputedStyle(node)
          if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0 || node.hasAttribute('inert')) return false
        }
        return true
      }
      const node = choices.find(visible) ?? null
      if (node !== watched) {
        resizeObserver?.disconnect()
        watched = node
        if (node) {
          if (typeof ResizeObserver !== 'undefined') { resizeObserver = new ResizeObserver(schedule); resizeObserver.observe(node) }
        }
      }
      const next = node?.getBoundingClientRect()
      const viewport = document.documentElement.clientWidth + 'x' + innerHeight
      setMeasurement((previous) => next ? previous?.key === key && previous.viewport === viewport && Math.abs(previous.rect.x - next.x) < 0.5 && Math.abs(previous.rect.y - next.y) < 0.5 && Math.abs(previous.rect.width - next.width) < 0.5 && Math.abs(previous.rect.height - next.height) < 0.5 ? previous : { key, rect: next, viewport } : previous?.key === key ? undefined : previous)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure() }) }
    const trackMotion = () => {
      frame = 0
      measure()
      if (trackingMotion) frame = requestAnimationFrame(trackMotion)
    }
    const onTransitionStart = (event: Event) => {
      if (!watched || !(event.target instanceof Element) || !(watched === event.target || watched.contains(event.target))) return
      trackingMotion = true
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(trackMotion)
    }
    const onTransitionEnd = () => { trackingMotion = false; schedule() }
    const mutation = new MutationObserver(schedule)
    mutation.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'inert'] })
    const resize = () => { needsScroll = true; schedule() }
    window.addEventListener('resize', resize)
    window.addEventListener('scroll', schedule, true)
    document.addEventListener('transitionrun', onTransitionStart, true)
    document.addEventListener('transitionend', onTransitionEnd, true)
    document.addEventListener('transitioncancel', onTransitionEnd, true)
    schedule()
    return () => { mutation.disconnect(); resizeObserver?.disconnect(); cancelAnimationFrame(frame); window.removeEventListener('resize', resize); window.removeEventListener('scroll', schedule, true); document.removeEventListener('transitionrun', onTransitionStart, true); document.removeEventListener('transitionend', onTransitionEnd, true); document.removeEventListener('transitioncancel', onTransitionEnd, true) }
  }, [active, target, key, skipMotion])
  const ready = measurement?.key === key
  const pending = active && !!target && !ready && settled !== key
  return {rect: active && ready ? measurement?.rect : undefined, pending}
}

function getPanelStyle(rect: DOMRect | undefined, guide: { height: number }): CSSProperties {
  const viewportWidth = document.documentElement.clientWidth
  const gap = 12
  const margin = 8
  const width = Math.min(360, viewportWidth - margin * 2)
  if (!rect) return { right: margin, bottom: margin, width: 'min(360px, calc(100% - 16px))' }

  const below = innerHeight - rect.bottom
  const above = rect.top
  const rightSpace = viewportWidth - rect.right - gap - margin
  const leftSpace = rect.left - gap - margin
  const sideSpace = Math.max(leftSpace, rightSpace)
  // Landscape phones can fit a narrower guide beside a tall card.
  if (sideSpace >= width || (sideSpace >= 230 && Math.max(above, below) < 280)) {
    const panelWidth = Math.min(sideSpace, width)
    const left = rightSpace >= leftSpace ? rect.right + gap : rect.left - gap - panelWidth
    const top = Math.max(margin, Math.min(innerHeight - guide.height - margin, rect.top))
    return { left, top, width: panelWidth }
  }

  // Anchor to the target edge, including while video metadata loads or the
  // caption wraps. A constrained panel scrolls inside the available space.
  const left = Math.max(margin, Math.min(viewportWidth - width - margin, rect.left))
  const maxHeight = Math.max(0, Math.max(above, below) - gap - margin)
  return below >= above
    ? { left, top: rect.bottom + gap, width, maxHeight }
    : { left, bottom: innerHeight - rect.top + gap, width, maxHeight }
}

function isOpeningDialogVisible() {
  return [...document.querySelectorAll('[data-ui-label="Case opening animation"]')].some((element) => {
    const rect = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && element.getAttribute('aria-hidden') !== 'true'
  })
}

// Keep a hint visible during its first visit. Navigating away counts as
// seeing it, and the guide remains available from Help and Settings.
function RouteHint({id, children}: {id:FeatureId; children:ReactNode}) {
  const {state,dispatch} = useGame()
  const presented = state.ui.featureUnlocks.presentedIds
  const [visible] = useState(()=>!presented?.includes(id))
  useEffect(()=>{
    if (visible && !presented?.includes(id)) {
      dispatch({type:'UPDATE_FEATURE_UNLOCK_STATE',featureUnlocks:{presentedIds:[...(presented ?? []),id]}})
    }
  },[dispatch,id,presented,visible])
  return visible ? children : null
}

export function OnboardingTutorial() {
  const { dispatch, state, updateOnboardingState, availableCases, updateSettings } = useGame()
  const location = useLocation()
  const navigate = useNavigate()
  const onboarding = state.ui.onboarding
  const index = Math.max(0, steps.findIndex((step) => step.id === onboarding.activeStepId))
  const step = steps[index]
  const open = (!onboarding.isDismissed || onboarding.isReviewing) && !onboarding.isPaused
  const [domRevision, setDomRevision] = useState(0)
  const [inspectionStage, setInspectionStage] = useState(0)
  const [guess, setGuess] = useState<number>()
  const [saleStage, setSaleStage] = useState<'offer' | 'review' | 'cancelled'>('offer')
  const [previewsPaused, setPreviewsPaused] = useState(false)
  const { animationSpeed, animationsEnabled, simplifiedAnimations } = state.settings
  const skipMotion = animationSpeed === 'skip' || !animationsEnabled || simplifiedAnimations
  const preview = (clip?: DemoId) => clip && <TutorialDemo key={clip} clip={clip}
    autoPlay={!skipMotion && !previewsPaused} onPauseChange={setPreviewsPaused}/>
  const guideRef = useRef<HTMLElement>(null)
  const walkthroughGuideRef = useRef<HTMLElement>(null)
  const [guideSize, setGuideSize] = useState({ height: 300 })
  const [walkthroughGuideSize, setWalkthroughGuideSize] = useState({ height: 240 })
  useEffect(() => {
    const node = guideRef.current
    if (!node || !open) return
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setGuideSize({ height: node.offsetHeight }))
    observer.observe(node)
    return () => observer.disconnect()
  }, [open, step.id, inspectionStage, saleStage])
  const [openingDialogOpen, setOpeningDialogOpen] = useState(isOpeningDialogVisible)
  useEffect(() => {
    if (!open) return
    const check = () => setOpeningDialogOpen(isOpeningDialogVisible())
    const observer = new MutationObserver(check)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'] })
    check()
    return () => observer.disconnect()
  }, [open])
  const itemDialogOpen = Boolean(document.querySelector('[data-onboarding-target="item-details"]'))
  const inspectionLesson = step.id === 'inspect_item' && inspectionStage > 0 ? inspectionLessons[inspectionStage - 1] : undefined
  const [mobile, setMobile] = useState(() => window.innerWidth < 1024)
  useEffect(() => {
    const resize = () => setMobile(window.innerWidth < 1024)
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const mobileLink = mobile && step.destination ? 'mobile-nav-' + step.destination.slice(1) : undefined
  const needsMenu = mobileLink && !document.querySelector('[data-onboarding-target="' + mobileLink + '"]')
  const target = needsMenu ? 'mobile-menu' : mobileLink ?? inspectionLesson?.target ??
    (step.id === 'selling_vs_cswear' && saleStage === 'review' ? '[data-testid="instant-sale-dialog"]' : step.target)
  const {rect:targetRect, pending:targetPending} = useSpotlight(target, open && step.mode === 'spotlight' && (!openingDialogOpen || step.id === 'understand_drop'), `${step.id}:${location.pathname}:${onboarding.openedItemId ?? ''}:${inspectionStage}:${saleStage}`, skipMotion)
  useEffect(() => {
    const guide = guideRef.current
    if (!guide || !open || step.mode === 'wait') return
    const previous = document.activeElement
    const focusables = () => {
      const selectorTarget = target?.startsWith('[') ? target : '[data-onboarding-target="'+target+'"]'
      const anchor = [...document.querySelectorAll<HTMLElement>(selectorTarget)].find(node=>node.getClientRects().length)
      const selector = 'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled)'
      const active = step.mode === 'spotlight' && anchor ? anchor.matches(selector) ? [anchor] : [...anchor.querySelectorAll<HTMLElement>(selector)] : []
      return [...active, ...guide.querySelectorAll<HTMLElement>(selector)].filter(el => el.getClientRects().length > 0)
    }
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || document.querySelector('dialog[open]')) return
      const list = focusables()
      if (!list.length) return
      const at = list.indexOf(document.activeElement as HTMLElement)
      e.preventDefault()
      e.stopPropagation()
      list[(at + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus()
    }
    guide.scrollTop = 0
    const primary = guide.querySelector<HTMLElement>('.lesson-main')
    const focus = primary ?? focusables()[0] ?? guide.querySelector<HTMLElement>('header button')
    focus?.focus({preventScroll:true})
    document.addEventListener('keydown', trap, true)
    return () => {
      document.removeEventListener('keydown', trap, true)
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({preventScroll:true})
    }
  }, [open, step, inspectionStage, saleStage, target])
  const [selectedCaseEvent, setSelectedCaseEvent] = useState(0)
  const selectedCaseBaseline = useRef(0)
  const [announced, setAnnounced] = useState<FeatureId[]>([])
  const activeUnlock = announced.find(id=>!state.ui.featureUnlocks.introducedIds.includes(id))
  const featureUnlocks = state.ui.featureUnlocks
  const newFeatures = useMemo(() => location.pathname === '/' ? featureUnlocks.unlockedIds.filter(id => !featureUnlocks.acknowledgedIds?.includes(id) && !featureUnlocks.presentedIds?.includes(id) && !featureUnlocks.introducedIds.includes(id)) : [], [featureUnlocks, location.pathname])
  const featureAtRoute = featureUnlocks.unlockedIds.find((id) => `/${id}` === location.pathname || (id === 'market' && location.pathname === '/market'))
  const walkthrough = getWalkthrough(location.pathname)
  const walkthroughParams = new URLSearchParams(location.search)
  const walkthroughOpen = !open && (!['/market','/cswear','/trade-ups','/quests','/business','/prestige','/collection-book'].includes(location.pathname) || Boolean(featureAtRoute)) && walkthroughParams.get('guide') === '1' && Boolean(walkthrough)
  const walkthroughIndex = Math.min(Math.max(Math.floor(Number(walkthroughParams.get('step')) || 0), 0), Math.max(0, (walkthrough?.steps.length ?? 1) - 1))
  const walkthroughStep = walkthrough?.steps[walkthroughIndex]
  const [walkthroughBlocked, setWalkthroughBlocked] = useState(false)
  useEffect(() => {
    if (!walkthroughOpen) return
    const check = () => setWalkthroughBlocked(Boolean(document.querySelector('[role="dialog"]:not([data-onboarding-target="item-details"]), .deal-chat, dialog[open]')))
    const observer = new MutationObserver(check)
    observer.observe(document.body, { childList: true, subtree: true })
    check()
    return () => observer.disconnect()
  }, [walkthroughOpen])
  // Advancing while the last page scroll is still moving can carry the next
  // target off screen. Settle the page before animating the spotlight itself.
  const {rect:walkthroughRect, pending:walkthroughPending} = useSpotlight(walkthroughStep?.target, walkthroughOpen && !walkthroughBlocked, location.pathname + ':' + walkthroughIndex, true)
  useEffect(() => {
    const node = walkthroughGuideRef.current
    if (!node || !walkthroughOpen) return
    node.scrollTop = 0
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setWalkthroughGuideSize({ height: node.offsetHeight }))
    observer.observe(node)
    return () => observer.disconnect()
  }, [walkthroughOpen, walkthroughIndex, walkthroughBlocked])
  // Respond to the player's own controls. Navigation only changes the guide.
  useEffect(() => {
    const step = walkthroughStep
    if (!walkthroughOpen || !step?.advanceOn) return
    let timer: number | undefined
    const advanceOnAction = (event: Event) => {
      if (!(event.target instanceof Element) || !event.target.closest(step.target)) return
      window.clearTimeout(timer)
      if (event.target instanceof HTMLInputElement && !event.target.value.trim()) return
      timer = window.setTimeout(() => {
        const params = new URLSearchParams(location.search)
        params.set('step', String(walkthroughIndex + 1))
        navigate({ pathname: location.pathname, search: params.toString() }, { replace: true })
      }, step.advanceOn === 'input' ? 500 : 100)
    }
    document.addEventListener(step.advanceOn, advanceOnAction, true)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener(step.advanceOn!, advanceOnAction, true)
    }
  }, [walkthroughOpen, walkthroughStep, walkthroughIndex, navigate, location.pathname, location.search])

  const closeWalkthrough = () => {
    if (walkthrough && featureUnlocks.unlockedIds.includes(walkthrough.id as FeatureId) && !featureUnlocks.introducedIds.includes(walkthrough.id as FeatureId)) dispatch({ type: 'UPDATE_FEATURE_UNLOCK_STATE', featureUnlocks: { introducedIds: [...featureUnlocks.introducedIds, walkthrough.id as FeatureId] } })
    walkthroughParams.delete('guide')
    walkthroughParams.delete('step')
    navigate({ pathname:location.pathname, search:walkthroughParams.toString() }, { replace: true })
  }
  const moveWalkthrough = (next: number) => {
    if (!walkthrough || next >= walkthrough.steps.length) { closeWalkthrough(); return }
    walkthroughParams.set('guide','1')
    walkthroughParams.set('step',String(Math.max(0,next)))
    navigate({pathname:location.pathname,search:walkthroughParams.toString()}, { replace: true })
  }

  const advance = useCallback((nextIndex: number, completed = true) => {
    const next = steps[Math.max(0, Math.min(steps.length - 1, nextIndex))]
    if (next.id === 'select_starter_case') selectedCaseBaseline.current = selectedCaseEvent
    updateOnboardingState({
      activeStepId: next.id,
      lastValidStepId: next.id,
      completedStepIds: completed ? Array.from(new Set([...onboarding.completedStepIds, step.id])) : onboarding.completedStepIds,
      caseOpenBaseline: step.id === 'welcome' ? state.statistics.casesOpened : onboarding.caseOpenBaseline,
      openedItemId: step.id === 'open_case' ? state.lastOpenedItems[0]?.instanceId : onboarding.openedItemId,
      isDismissed: false, isPaused: false, isReviewing: true,
    })
  }, [onboarding, selectedCaseEvent, state.lastOpenedItems, state.statistics.casesOpened, step.id, updateOnboardingState])

  const finish = useCallback(() => updateOnboardingState({ activeStepId: 'finish_home', lastValidStepId: 'finish_home', completedStepIds: steps.map((entry) => entry.id), isDismissed: true, isPaused: false, isReviewing: false }), [updateOnboardingState])

  useEffect(() => {
    const selected = () => setSelectedCaseEvent((value) => value + 1)
    window.addEventListener('tutorial:case-selected', selected)
    return () => window.removeEventListener('tutorial:case-selected', selected)
  }, [])

  useEffect(() => {
    if (activeUnlock && location.pathname !== '/') {
      const timer = window.setTimeout(()=>setAnnounced([]),0)
      return ()=>window.clearTimeout(timer)
    }
    if (open || walkthroughOpen || activeUnlock || !newFeatures.length || state.marketplace.pendingAcquisition || document.querySelector('[role="dialog"]')) return
    const timer = window.setTimeout(() => {
      setAnnounced(newFeatures)
      dispatch({ type: 'UPDATE_FEATURE_UNLOCK_STATE', featureUnlocks: { presentedIds: [...(featureUnlocks.presentedIds ?? []), ...newFeatures] } })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [activeUnlock, dispatch, featureUnlocks.presentedIds, location.pathname, newFeatures, open, walkthroughOpen, state.marketplace.pendingAcquisition])

  useEffect(() => {
    if (!open) return
    let frame = 0
    const mutation = new MutationObserver(() => {
      if (frame) return
      frame = requestAnimationFrame(() => { frame = 0; setDomRevision((value) => value + 1) })
    })
    mutation.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-reveal-complete', 'data-item-instance-id'] })
    return () => { mutation.disconnect(); cancelAnimationFrame(frame) }
  }, [open])

  useEffect(() => {
    if (!open) return
    if (step.id === 'cases_nav' && location.pathname === '/cases') advance(index + 1)
    else if (step.id === 'select_starter_case' && selectedCaseEvent > selectedCaseBaseline.current && location.pathname === '/cases') advance(index + 1)
    else if (step.id === 'open_case' && state.statistics.casesOpened > (onboarding.caseOpenBaseline ?? state.statistics.casesOpened)) advance(index + 1)
    else if (step.id === 'await_opening_result' && onboarding.openedItemId && document.querySelector(`[data-reveal-complete="${onboarding.openedItemId}"],[data-ui-label="Case opening batch summary"]`)) advance(index + 1)
    else if (step.id === 'inventory_nav' && location.pathname === '/inventory') advance(index + 1)
    else if (step.id === 'inspect_item' && inspectionStage === 0 && onboarding.openedItemId && document.querySelector(`[data-onboarding-target="item-details"][data-item-instance-id="${onboarding.openedItemId}"]`)) queueMicrotask(() => setInspectionStage(1))
    else if (step.id === 'selling_vs_cswear' && saleStage !== 'review' && document.querySelector('[data-onboarding-target="sale-confirmation"]')) queueMicrotask(() => setSaleStage('review'))
    else if (step.id === 'selling_vs_cswear' && saleStage === 'review' && onboarding.openedItemId && !state.inventory.some((item) => item.instanceId === onboarding.openedItemId)) advance(index + 1)
    else if (step.id === 'selling_vs_cswear' && saleStage === 'review' && !document.querySelector('[data-onboarding-target="sale-confirmation"]')) queueMicrotask(() => setSaleStage('cancelled'))
    else if (step.id === 'work' && location.pathname === '/work') advance(index + 1)
  }, [advance, domRevision, index, inspectionStage, location.pathname, onboarding.caseOpenBaseline, onboarding.openedItemId, open, saleStage, selectedCaseEvent, state.inventory, state.statistics.casesOpened, step.id])

  useEffect(() => {
    if (step.id !== 'inspect_item') queueMicrotask(() => setInspectionStage(0))
    if (step.id !== 'selling_vs_cswear') queueMicrotask(() => setSaleStage('offer'))
  }, [step.id])

  if (onboarding.isPaused && !onboarding.isDismissed) return <button className="fixed bottom-3 right-3 z-[80] inline-flex min-h-11 items-center gap-2 border border-rarity-special bg-cs-surface px-3 text-sm font-semibold text-rarity-special shadow-glow" onClick={() => updateOnboardingState({ isPaused: false, isReviewing: true })} type="button"><Play size={16} /> Resume tutorial</button>

  if (open) {
    const drop = state.inventory.find(item=>item.instanceId===onboarding.openedItemId) ?? state.lastOpenedItems.find(item=>item.instanceId===onboarding.openedItemId)
    const choice = step.id==='quests'
    const centered = step.mode === 'dialog'
    const held = state.inventory.some(item=>item.instanceId===onboarding.openedItemId)
    const starter = availableCases?.filter(c=>state.casesUnlocked.includes(c.id) || !c.caseLicenseCost).sort((a,b)=>a.cost-b.cost)[0]
    const cost = starter?.cost ?? 0
    const cash = Math.max(0,cost-state.dailyRewards.openingCredits)
    const estimate = drop ? getCurrentItemMarketValue(drop,state.marketValues) : 0
    const instant = getInstantProceeds(estimate)
    const needsRoute = step.requiredRoute && location.pathname !== step.requiredRoute
    const targetMissing = step.mode === 'spotlight' && !targetPending && !targetRect && !!step.recovery && !needsRoute
    const canContinueSaved = step.id === 'await_opening_result' && Boolean(onboarding.openedItemId && state.lastOpenedItems.some((item) => item.instanceId === onboarding.openedItemId)) && !openingDialogOpen
    const mobileDemo = step.demo === 'work' || step.demo === 'inventory' || step.demo === 'cases'
      ? `mobile-${step.demo}` as const : undefined
    const demo = needsRoute || inspectionLesson ? undefined
      : needsMenu ? 'menu' : mobileLink ? mobileDemo
      : step.id === 'selling_vs_cswear' && !itemDialogOpen ? 'inspect'
      : step.id === 'selling_vs_cswear' && saleStage === 'review' ? 'cancel'
      : step.demo
    const title = inspectionLesson?.title ?? step.title
    const body = inspectionLesson?.body ?? (step.id === 'selling_vs_cswear' && saleStage === 'review' ? "This is the cash you'll receive. Cancel keeps your skin. Confirm Sale is permanent."
      : step.id === 'selling_vs_cswear' && saleStage === 'cancelled' ? 'You cancelled the sale. Your skin is still in Inventory. Choose Keep My Skin to finish or preview the sale again.'
      : step.body)
    const displayTitle = step.id === 'selling_vs_cswear' && saleStage === 'review' ? 'Review Your Sale' : title
    const closeItem = () => document.querySelector<HTMLButtonElement>('[data-ui-label="Close item details"]')?.click()
    const cancelSale = () => [...document.querySelectorAll<HTMLButtonElement>('[data-testid="instant-sale-dialog"] button')].find(button => button.textContent?.trim() === translate('Cancel'))?.click()
    const keepSkin = () => {
      cancelSale()
      window.setTimeout(closeItem, 0)
      advance(index + 1)
    }
    const choose = (path: string) => {
      finish()
      navigate(getWalkthrough(path) ? path + '?guide=1' : path)
    }
    const next = () => {
      if (step.id==='welcome') confirmLanguage()
      if (step.id === 'understand_drop') {
        document.querySelector<HTMLButtonElement>('[data-ui-label="Case opening animation"] [data-ui-label="Skip opening animation"]')?.click()
        const closeResults = () => document.querySelector<HTMLButtonElement>('[data-ui-label="Case opening batch summary"] [data-ui-label="Close opening summary"]')?.click()
        const observer = new MutationObserver(() => {
          if (document.querySelector('[data-ui-label="Case opening batch summary"]')) { closeResults(); observer.disconnect() }
        })
        observer.observe(document.body, { childList: true, subtree: true })
        closeResults()
        window.setTimeout(() => observer.disconnect(), 15_000)
        if (!held) { advance(steps.findIndex(s=>s.id==='quests')); return }
      }
      if (step.id === 'inspect_item' && inspectionStage > 0) {
        if (inspectionStage < inspectionLessons.length) setInspectionStage(inspectionStage + 1)
        else advance(index + 1)
      } else if (step.id === 'finish_home') finish()
      else advance(index + 1)
    }
    const back = () => {
      if (step.id === 'inspect_item' && inspectionStage > 1) setInspectionStage(inspectionStage - 1)
      else if (step.id === 'inspect_item' && inspectionStage === 1) { closeItem(); setInspectionStage(0) }
      else if (step.id === 'selling_vs_cswear' && saleStage === 'review') cancelSale()
      else if (step.id==='selling_vs_cswear' && itemDialogOpen) { setInspectionStage(inspectionLessons.length); advance(index-1,false) }
      else if (step.id==='select_starter_case') advance(1,false)
      else advance(index - 1, false)
    }
    const showContinue = centered || step.id==='cash' || step.id==='understand_drop' || canContinueSaved ||
      (step.id==='inspect_item' && inspectionStage>0) || step.id==='quests'
    // The spin is part of opening a case, including when animations are skipped.
    const lastLesson = steps.findIndex(entry => entry.id === 'quests')
    const visibleSteps = (end: number) => steps.slice(0, end + 1).filter(s => s.mode !== 'wait').length
    const stepTotal = visibleSteps(lastLesson)
    const stepNumber = visibleSteps(Math.min(index, lastLesson))
    const chapter = index < 3 ? 'Learn the basics' : index < 7 ? 'Open a case' : index < 10 ? 'Explore your drop' : 'Your next move'
    return <>
      {centered ? <div className="fixed inset-0 z-[65] bg-black/75" /> : step.mode === 'wait' || (openingDialogOpen && step.id !== 'understand_drop') ? null : targetRect ? <div aria-hidden="true" className={`pointer-events-none fixed rounded border-[3px] border-white outline outline-2 outline-slate-950 ${itemDialogOpen ? 'shadow-[0_0_0_4px_#020617,0_0_0_7px_#22d3ee]' : 'shadow-[0_0_0_9999px_rgba(0,0,0,.68),0_0_20px_5px_#22d3ee]'} ${step.id === 'understand_drop' ? 'z-[100]' : itemDialogOpen ? 'z-[69]' : 'z-[65]'}`} data-testid="onboarding-spotlight" style={{ left: Math.max(2, targetRect.left - 6), top: Math.max(2, targetRect.top - 6), width: Math.min(innerWidth - targetRect.left + 4, targetRect.width + 12), height: Math.min(innerHeight - targetRect.top + 4, targetRect.height + 12) }} /> : null}
      <aside aria-label="Interactive beginner tutorial" role={centered?"dialog":"region"} aria-modal={centered || undefined} data-skip={skipMotion} data-sale-review={step.id === 'selling_vs_cswear' && saleStage === 'review'} className={`lesson fixed ${openingDialogOpen ? 'z-[110]' : 'z-[100]'} ${centered ? 'left-1/2 top-1/2 w-[min(28rem,calc(100vw-1rem))] -translate-x-1/2 -translate-y-1/2' : ''}`} data-testid="onboarding-tutorial" ref={guideRef} style={centered ? undefined : getPanelStyle(targetRect,guideSize)}>
        <div className="lesson-progress"><i style={{width:stepNumber*100/stepTotal+'%'}}/></div>
        <header><span>{chapter} · {stepNumber}/{stepTotal}</span>
          <button type="button" aria-label="Skip beginner tutorial" onClick={()=>{confirmLanguage();updateOnboardingState({isDismissed:true,isPaused:false,isReviewing:false})}}><X size={16}/> Skip</button>
        </header>
        <div key={step.id+':'+inspectionStage+':'+saleStage} className="lesson-page">
          {step.id==='welcome' && <div className="mb-3 space-y-2">
            <LanguagePicker/>
            <div className="flex flex-wrap gap-4 text-sm">
              <label><input type="checkbox" checked={state.settings.soundEnabled} onChange={e=>updateSettings({soundEnabled:e.target.checked})}/> Sound</label>
              <label><input type="checkbox" checked={state.settings.animationSpeed==='skip'} onChange={e=>updateSettings({animationSpeed:e.target.checked?'skip':'normal'})}/> Skip animations</label>
            </div>
          </div>}
          <h2 aria-live="polite">{displayTitle}</h2>
          {preview(demo)}
          <p>{needsMenu ? 'Open the navigation menu first.' : body}</p>
          {step.id==='cash' && starter && <div className="lesson-quote">
            <span>Wallet<b>{formatCurrency(state.money)}</b></span><ArrowRight size={14}/>
            <span>First case<b>−{formatCurrency(cash)}</b></span><ArrowRight size={14}/>
            <span>Before rewards<b>{formatCurrency(Math.max(0,state.money-cash))}</b></span>
          </div>}
          {inspectionLesson && <nav aria-label="Inspect this drop" className="kit-topics">
            {['Name','Rarity','Wear','Pattern','Price'].map((topic,i)=><button type="button" aria-pressed={i===inspectionStage-1} key={topic} onClick={()=>setInspectionStage(i+1)}>{topic}</button>)}
          </nav>}
          {drop && (step.id==='understand_drop' || inspectionLesson || (step.id==='selling_vs_cswear' && saleStage !== 'review')) && <div className="kit-find">
            <AssetImage alt="" src={drop.image}/>
            <div><strong>{drop.weapon} · {drop.finish}</strong>
              {inspectionLesson?.target==='inspection-float' ? <><p>Float {drop.floatValue.toFixed(4)} · {getWearLabel(drop.wear)}</p><div className="kit-wear"><i style={{left:drop.floatValue*100+'%'}}/></div></> :
                <p>Estimate {formatCurrency(estimate)}{(step.id==='understand_drop'||step.id==='selling_vs_cswear'||inspectionLesson?.target==='inspection-value') && <> · Sell now {formatCurrency(instant)}</>}</p>}
            </div>
          </div>}
          {step.id==='understand_drop' && <p className="lesson-earned">{held ? "✓ Saved to Inventory" : "Recorded in Collection Book"}</p>}
          {step.id==='understand_drop' && <div className="flex flex-wrap gap-2"><button onClick={()=>{ next(); choose('/stickers') }}>Try a design</button>{held && <button onClick={()=>{ next(); navigate('/inventory') }}>Keep or sell</button>}</div>}
          {inspectionLesson?.target==='inspection-float' && <div className="lesson-check">
            <p>Which copy shows less wear?</p>
            {[.04,.72].map(v=><button key={v} onClick={()=>setGuess(v)} aria-pressed={guess===v}>{v.toFixed(2)}</button>)}
            {guess!==undefined && <p role="status">{guess===.04?'Right! 0.04 is almost new.':'Lower means less wear. Try 0.04.'}</p>}
          </div>}
          {choice && <div className="lesson-choices">
            <button onClick={()=>choose('/cases')}>Collect another design <span>Compare costs and missing skins</span></button>
            <button onClick={()=>choose('/stickers')}>Try sticker capsules <span>Decorate an unlocked skin</span></button>
            <button onClick={()=>choose('/work')}>Earn cash in Work <span>Free minigames</span></button>
            <button disabled={!featureUnlocks.unlockedIds.includes('quests')} onClick={()=>choose('/quests')}>Explore quests <span>{featureUnlocks.unlockedIds.includes('quests') ? 'Pin a goal on Home' : 'Open one case to unlock'}</span></button>
          </div>}
          {targetMissing && <p className="text-cs-amber">{step.recovery}</p>}
          {step.id==='selling_vs_cswear' && !itemDialogOpen && <button onClick={()=>document.querySelector<HTMLElement>('[data-onboarding-target="acquired-item"] [data-testid="inventory-item-card"]')?.click()}>View My Skin</button>}
        </div>
        <footer>
          {index>0 && step.mode!=='wait' && !choice && step.id!=='understand_drop' && step.id!=='inventory_nav' && !(step.id==='inspect_item' && !inspectionStage) && <button aria-label="Previous tutorial step" onClick={back}><ArrowLeft size={14}/> Back</button>}
          <button onClick={()=>updateOnboardingState({isPaused:true,isReviewing:false})}><Pause size={13}/> Pause</button>
          {step.id==='selling_vs_cswear' && <button className="lesson-main" onClick={keepSkin}>Keep My Skin</button>}
          {targetMissing && !needsRoute && <button onClick={()=>advance(index+1)}>Skip Step</button>}
          {needsRoute || step.destination ? <button className="lesson-main" onClick={()=>navigate(step.requiredRoute ?? step.destination!)}>{(step.requiredRoute ?? step.destination) === "/work" ? "Go to Work" : (step.requiredRoute ?? step.destination) === "/inventory" ? "Go to Inventory" : "Go to Cases"}</button> : null}
          {inspectionLesson && inspectionStage<inspectionLessons.length && <button onClick={()=>advance(index+1)}>Keep or sell</button>}
          {showContinue && <button className="lesson-main" onClick={choice ? ()=>choose('/') : next}>
            {choice ? 'Go Home' : step.id==='finish_home' ? 'Finish' : inspectionLesson ? 'Next' : 'Continue'} <ArrowRight size={14}/>
          </button>}
        </footer>
      </aside>
    </>
  }

  if (walkthroughOpen && walkthrough && walkthroughStep) {
    if (walkthroughBlocked) return null
    return <>
      {walkthroughRect ? <div aria-hidden="true" className="pointer-events-none fixed z-[105] rounded border-[3px] border-white outline outline-2 outline-slate-950 shadow-[0_0_0_9999px_rgba(0,0,0,.56),0_0_20px_5px_#22d3ee]" data-testid="walkthrough-spotlight" style={{ left: Math.max(2, walkthroughRect.left - 6), top: Math.max(2, walkthroughRect.top - 6), width: walkthroughRect.width + 12, height: walkthroughRect.height + 12 }} /> : null}
      <aside aria-label={`${walkthrough.label} walkthrough`} data-skip={skipMotion} className="lesson-note fixed z-[110] box-border min-w-0 max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-1rem)] overflow-y-auto break-words border border-rarity-special bg-cs-surface p-3 shadow-glow" data-testid="feature-walkthrough" ref={walkthroughGuideRef} style={getPanelStyle(walkthroughRect, walkthroughGuideSize)}>
        <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase text-rarity-special">{walkthrough.label} · {walkthroughIndex + 1}/{walkthrough.steps.length}</p>
        <button className="min-h-8 text-xs text-rarity-industrial underline" onClick={()=>{updateOnboardingState(activityMenu);navigate('/',{replace:true})}}>All activities</button>
        </div>
        <div className="lesson-progress mt-1"><i style={{width:((walkthroughIndex+1)/walkthrough.steps.length*100)+'%'}}/></div>
        <div key={walkthroughIndex} className="lesson-page">
        <h2 aria-live="polite" className="mt-1 font-semibold text-cs-text">{walkthroughStep.title}</h2>
        {preview(walkthroughStep.demo)}
        <p className="mt-2 text-sm leading-5 text-cs-text">{walkthroughStep.body}</p></div>
        {!walkthroughRect && !walkthroughPending ? <div className="mt-2 text-xs text-cs-amber"><strong>Can't find this button?</strong><p>{walkthroughStep.recovery ?? 'Reopen the section or skip this step.'}</p></div> : null}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><button className="min-h-9 border border-cs-border px-2 text-xs text-cs-muted" onClick={closeWalkthrough} type="button">Skip guide</button><div className="flex flex-wrap gap-1">{!walkthroughRect && !walkthroughPending ? <><button className="min-h-9 border border-cs-border px-2 text-xs text-cs-text" onClick={() => { document.querySelector(walkthroughStep.target)?.scrollIntoView({ block: 'center' }); setDomRevision((value) => value + 1) }} type="button">Try Again</button><button className="min-h-9 border border-cs-border px-2 text-xs text-cs-text" onClick={() => moveWalkthrough(walkthroughIndex + 1)} type="button">Skip Step</button></> : null}<button className="min-h-9 border border-cs-border px-2 text-xs text-cs-muted disabled:opacity-40" disabled={walkthroughIndex === 0} onClick={() => moveWalkthrough(walkthroughIndex - 1)} type="button">Back</button><button className="min-h-9 border border-rarity-special bg-rarity-special/10 px-3 text-xs font-semibold text-rarity-special" onClick={() => moveWalkthrough(walkthroughIndex + 1)} type="button">{walkthroughIndex + 1 === walkthrough.steps.length ? 'Finish' : 'Next'}</button></div></div>
      </aside>
    </>
  }

  if (state.marketplace.pendingAcquisition || document.querySelector('[role="dialog"],dialog[open]')) return null
  const labels: Record<string, string> = { 'collection-book': 'Collection Book', quests: 'Quests', market: 'Market Price Checker', cswear: 'CSWEAR', 'trade-ups': 'Trade-Ups', business: 'Business', prestige: 'Prestige' }
  const paths: Record<string, string> = { 'collection-book': '/collection-book', quests: '/quests', market: '/market', cswear: '/cswear', 'trade-ups': '/trade-ups', business: '/business', prestige: '/prestige' }
  const unlockDescriptions: Record<string, string> = { 'collection-book': 'Your first skin discovery is recorded. Explore what you have found.', quests: 'You’ve started a goal. Star one to see it on Home. Rewards arrive automatically.', market: 'Compare values for your skins and stickers before selling.', cswear: 'Make offers on skins and stickers and list your own items for sale.', 'trade-ups': 'You have a matching set. Preview what you could get before you trade.', business: 'Career level 15 opens your first employee roles.', prestige: 'See how close you are to earning permanent bonuses.' }
  if (featureAtRoute && !featureUnlocks.acknowledgedIds?.includes(featureAtRoute) && !featureUnlocks.introducedIds.includes(featureAtRoute)) {
    const explanations: Record<string, string> = {
      'collection-book': 'Discovered skins stay recorded here even after you sell them.',
      quests: 'Star a goal to follow it on Home. Rewards arrive automatically.',
      market: 'Search for a design to compare prices.',
      cswear: 'Compare sellers or negotiate a price before buying.',
      'trade-ups': 'Preview the odds of trading matching skins for a rarer item.',
      business: 'Hire employees and fund their shifts to automate tasks.',
      prestige: 'Check what you’ll keep and earn by resetting your run.',
    }
    const examples: Record<FeatureId, DemoId> = {
      'collection-book': 'album', quests: 'track', market: 'price', cswear: 'offer',
      'trade-ups': 'fill', business: 'hire', prestige: 'vault',
    }
    return <RouteHint key={featureAtRoute} id={featureAtRoute}>
      <aside aria-label={labels[featureAtRoute] + ' introduction'} className="lesson-note lesson-intro" data-skip={skipMotion} role="status">
        {preview(examples[featureAtRoute])}
        <div><h2 className="font-semibold">{labels[featureAtRoute]}</h2>
          <p className="text-sm text-cs-muted">{explanations[featureAtRoute]}</p>
        </div>
        <div className="flex flex-wrap gap-2"><button className="min-h-9 border border-rarity-special px-3 text-xs font-semibold text-rarity-special" onClick={() => navigate({ pathname:location.pathname, search:location.search+(location.search?'&':'?')+'guide=1'+(featureAtRoute==='cswear' && walkthroughParams.has('skin') ? '&step=2' : '') }, { replace: true })} type="button">Show me around</button><button className="min-h-9 border border-cs-border px-3 text-xs text-cs-muted" onClick={() => dispatch({ type: 'UPDATE_FEATURE_UNLOCK_STATE', featureUnlocks: { introducedIds: [...featureUnlocks.introducedIds, featureAtRoute] } })} type="button">Maybe later</button></div>
      </aside>
    </RouteHint>
  }
  if (!activeUnlock || location.pathname !== '/') return null
  const acknowledge = () => { dispatch({ type: 'UPDATE_FEATURE_UNLOCK_STATE', featureUnlocks: { acknowledgedIds: [...new Set([...featureUnlocks.acknowledgedIds, ...announced])] } }); setAnnounced([]) }
  return <aside aria-label="Feature unlocked" className="lesson-note pointer-events-none fixed bottom-3 left-3 z-[70] w-[min(19rem,calc(100vw-1.5rem))] rounded-xl border border-cs-border bg-cs-surface p-3 shadow-lg" role="status"><h2 className="mt-1 font-semibold">{announced.length > 1 ? 'New places to explore' : labels[activeUnlock] + ' Unlocked!'}</h2><p className="mt-1 text-sm text-cs-muted">{announced.length > 1 ? announced.map(id => labels[id]).join(' · ') : unlockDescriptions[activeUnlock]}</p><div className="mt-3 flex gap-2"><button className="pointer-events-auto min-h-9 border border-rarity-special px-3 text-xs font-semibold text-rarity-special" onClick={() => { acknowledge(); navigate(paths[activeUnlock]) }} type="button">Try {labels[activeUnlock]}</button><button className="pointer-events-auto min-h-9 border border-cs-border px-3 text-xs text-cs-muted" onClick={acknowledge} type="button">Maybe later</button></div></aside>
}
