import { getWearLabel } from '../utils/itemLabels'
import { ArrowLeft, ArrowRight, Pause, Play, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { FeatureId, OnboardingStepId } from '../data/gameState'
import { getWalkthrough } from '../data/featureWalkthroughs'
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
  needsEvent?: boolean
  recovery: string
}

const steps: Step[] = [
  { id: 'welcome', title: 'Welcome to the Case Simulator', body: "I’m Kit. Let’s open one case together. You’ll get a skin, a design you can collect or sell. You decide what to do with your first one.", mode: 'dialog', recovery: 'Continue or skip.' },
  { id: 'cash', title: 'Your Money', body: 'Keep an eye on your balance. Opening Funds cover case costs first. The rest comes out of your wallet.', mode: 'spotlight', target: 'wallet-balance', recovery: 'Continue when you have found your balance.' },
  { id: 'cases_nav', title: 'Open Your First Case', body: 'Open Cases. We’ll find a box you can afford and look at what’s inside.', mode: 'spotlight', target: 'desktop-nav-cases', destination: '/cases', needsEvent: true, recovery: 'Use Go to Cases if navigation is hidden.' },
  { id: 'select_starter_case', title: 'Check the Price', body: 'Choose an affordable case. Make sure you have enough money before opening it.', mode: 'spotlight', target: 'starter-case', requiredRoute: '/cases', needsEvent: true, recovery: 'If no case is affordable, visit Work, then resume here.' },
  { id: 'open_case', title: 'Ready to Open?', body: 'Choose Open 1. The number below it is what you’ll spend. Skipping the spin won’t change your drop.', mode: 'spotlight', target: 'open-case-controls', requiredRoute: '/cases', needsEvent: true, recovery: 'If cash is low, pause and earn more in Work.' },
  { id: 'await_opening_result', title: 'Watch the result', body: 'Watch the center marker. That’s where your new finish will land.', mode: 'wait', needsEvent: true, recovery: 'After a reload, you can continue from your saved opening.' },
  { id: 'understand_drop', title: 'Your First Skin', body: "Your new skin is now in your inventory, where you can keep it, inspect it or sell it.", mode: 'spotlight', target: 'opening-result', recovery: 'The result may have closed; continue to Inventory.' },
  { id: 'inventory_nav', title: 'Your Inventory', body: 'Open Inventory. I’ll mark the exact copy you just found so we can inspect it together.', mode: 'spotlight', target: 'desktop-nav-inventory', destination: '/inventory', needsEvent: true, recovery: 'Open Inventory to continue.' },
  { id: 'inspect_item', title: 'Inspect Your Skin', body: 'Select your new skin to see its condition, value and selling options.', mode: 'spotlight', target: 'acquired-item', requiredRoute: '/inventory', needsEvent: true, recovery: 'Open Inventory to continue.' },
  { id: 'selling_vs_cswear', title: 'Turn Skins Into Cash', body: 'Select Sell Instantly to see your payout before you decide. Prefer to keep this one? Choose Keep My Skin. Later, CSWEAR lets you set your own asking price.', mode: 'spotlight', target: 'sell-instantly', requiredRoute: '/inventory', recovery: 'Open your skin in Inventory to review the sale.' },
  { id: 'quests', title: 'Find Something to Work Toward', body: 'Open Quests to see what your first case unlocked. A star keeps your next goal handy on Home.', mode: 'spotlight', target: 'desktop-nav-quests', destination: '/quests', needsEvent: true, recovery: 'Use Go to Quests if its navigation is hidden.' },
  { id: 'work', title: 'Need More Money?', body: "Work lets you earn cash by playing short minigames. It's a useful way to recover when you've spent most of your money opening cases.", mode: 'spotlight', target: 'desktop-nav-work', destination: '/work', needsEvent: true, recovery: 'Use Go to Work or Skip step.' },
  { id: 'finish_home', title: "You're Ready", body: 'Work costs nothing. Keep it in mind if your next opening leaves you short. Head home to see your progress or explore Auto-Sell first.', mode: 'dialog', requiredRoute: '/', recovery: 'Go Home, then finish.' },
]

const inspectionLessons = [
  { target: 'inspection-name', title: 'Your Skin', body: 'Read the name from left to right. First comes the weapon, then its skin design.' },
  { target: 'inspection-rarity', title: 'Rarity', body: 'Rarity tells you how uncommon a skin is. Rarer skins are generally harder to obtain.' },
  { target: 'inspection-float', title: 'Skin Condition', body: "Float is a wear score from 0 to 1. Think of scratches on a phone. A 0.03 finish looks almost new. At 0.75 you’ll usually see heavy wear. Playing never changes this number." },
  { target: 'inspection-pattern', title: 'Pattern', body: "The pattern number identifies a version of the skin's design. For certain skins, unusual patterns can make them much more valuable." },
  { target: 'inspection-value', title: 'What Is Your Skin Worth?', body: "Estimated value is a price guide. Sell Instantly shows the cash you can take now. A CSWEAR listing is what a seller asks. It may never sell." },
] as const

function useSpotlight(target: string | undefined, active: boolean, identity = '') {
  const [measurement, setMeasurement] = useState<{ key: string; rect: DOMRect }>()
  const key = `${identity}:${target}`
  useEffect(() => {
    if (!active || !target) return
    let frame = 0
    let trackingMotion = false
    let watched: Element | null = null
    let resizeObserver: ResizeObserver | undefined
    const measure = () => {
      const choices = [...document.querySelectorAll(target.startsWith('[') ? target : `[data-onboarding-target="${target}"]`)]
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
      setMeasurement((previous) => next ? previous?.key === key && Math.abs(previous.rect.x - next.x) < 0.5 && Math.abs(previous.rect.y - next.y) < 0.5 && Math.abs(previous.rect.width - next.width) < 0.5 && Math.abs(previous.rect.height - next.height) < 0.5 ? previous : { key, rect: next } : undefined)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure() }) }
    const trackMotion = () => {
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
    window.addEventListener('resize', schedule)
    window.addEventListener('scroll', schedule, true)
    document.addEventListener('transitionrun', onTransitionStart, true)
    document.addEventListener('transitionend', onTransitionEnd, true)
    schedule()
    return () => { mutation.disconnect(); resizeObserver?.disconnect(); cancelAnimationFrame(frame); window.removeEventListener('resize', schedule); window.removeEventListener('scroll', schedule, true); document.removeEventListener('transitionrun', onTransitionStart, true); document.removeEventListener('transitionend', onTransitionEnd, true) }
  }, [active, target, key])
  return active && measurement?.key === key ? measurement.rect : undefined
}

function getPanelStyle(rect: DOMRect | undefined, guide: { width: number; height: number }): CSSProperties {
  const viewportWidth = document.documentElement.clientWidth
  const width = Math.min(360, viewportWidth - 16)
  if (!rect) return { right: 8, bottom: 8, width: 'min(360px, calc(100% - 16px))' }
  const gap = 12
  const height = guide.height || 300
  const below = window.innerHeight - rect.bottom
  const above = rect.top
  const left = Math.max(8, Math.min(viewportWidth - width - 8, rect.left))
  if (rect.right + gap + width < viewportWidth) return { left: Math.max(8, rect.right + gap), top: Math.max(8, Math.min(window.innerHeight - height - 8, rect.top)), width }
  if (rect.left - gap - width > 0) return { left: Math.min(viewportWidth - width - 8, rect.left - gap - width), top: Math.max(8, Math.min(window.innerHeight - height - 8, rect.top)), width }
  if (below >= height + gap) return { left, top: rect.bottom + gap, width }
  if (above >= height + gap) return { left, top: rect.top - height - gap, width }
  return { left: 8, bottom: 8, width }
}

function isOpeningDialogVisible() {
  return [...document.querySelectorAll('[aria-label="Case opening animation"]')].some((element) => {
    const rect = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && element.getAttribute('aria-hidden') !== 'true'
  })
}

export function OnboardingTutorial() {
  const { dispatch, state, updateOnboardingState, getSelectedItemsValue } = useGame()
  const location = useLocation()
  const navigate = useNavigate()
  const onboarding = state.ui.onboarding
  const index = Math.max(0, steps.findIndex((step) => step.id === onboarding.activeStepId))
  const step = steps[index]
  const open = (!onboarding.isDismissed || onboarding.isReviewing) && !onboarding.isPaused
  const [domRevision, setDomRevision] = useState(0)
  const [inspectionStage, setInspectionStage] = useState(0)
  const [saleStage, setSaleStage] = useState(0)
  const [questStage, setQuestStage] = useState(0)
  const guideRef = useRef<HTMLElement>(null)
  const walkthroughGuideRef = useRef<HTMLElement>(null)
  const [guideSize, setGuideSize] = useState({ width: 360, height: 300 })
  const [walkthroughGuideSize, setWalkthroughGuideSize] = useState({ width: 360, height: 240 })
  useEffect(() => {
    const node = guideRef.current
    if (!node || !open) return
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setGuideSize({ width: node.offsetWidth, height: node.offsetHeight }))
    observer.observe(node)
    return () => observer.disconnect()
  }, [open, step.id, inspectionStage, saleStage])
  const [openingDialogOpen, setOpeningDialogOpen] = useState(isOpeningDialogVisible)
  useEffect(() => {
    const check = () => setOpeningDialogOpen(isOpeningDialogVisible())
    const observer = new MutationObserver(check)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'] })
    check()
    return () => observer.disconnect()
  }, [])
  const itemDialogOpen = Boolean(document.querySelector('[data-onboarding-target="item-details"]'))
  const beginnerQuestAvailable = Boolean(document.querySelector('[data-onboarding-target="quest-beginner"]'))
  const beginnerQuestTracked = state.quests.trackedQuestIds.includes('story-first-crack')
  const inspectionLesson = step.id === 'inspect_item' && inspectionStage > 0 ? inspectionLessons[inspectionStage - 1] : undefined
  const questTarget = step.id === 'quests' && location.pathname === '/quests' && beginnerQuestAvailable
    ? questStage === 2 ? 'quest-progress' : questStage === 3 ? 'quest-reward' : questStage === 4 ? 'quest-track' : 'quest-beginner'
    : undefined
  const mobileInventoryMenu = step.id === 'inventory_nav' && window.innerWidth < 1024 && !document.querySelector('[data-onboarding-target="mobile-nav-inventory"]')
  const target = mobileInventoryMenu ? 'mobile-menu' : step.id === 'inventory_nav' && window.innerWidth < 1024 ? 'mobile-nav-inventory' : inspectionLesson?.target ?? (step.id === 'selling_vs_cswear' && saleStage === 1 ? 'sale-confirmation' : undefined) ?? questTarget ?? step.target
  const targetRect = useSpotlight(target, open && step.mode === 'spotlight' && (!openingDialogOpen || step.id === 'understand_drop'), `${step.id}:${location.pathname}:${onboarding.openedItemId ?? ''}:${inspectionStage}:${saleStage}`)
  const [selectedCaseEvent, setSelectedCaseEvent] = useState(0)
  const selectedCaseBaseline = useRef(0)
  const [activeUnlock, setActiveUnlock] = useState<FeatureId>()
  const featureUnlocks = state.ui.featureUnlocks
  const nextUnpresented = useMemo(() => featureUnlocks.unlockedIds.find((id) => !(featureUnlocks.presentedIds ?? []).includes(id)), [featureUnlocks])
  const featureAtRoute = featureUnlocks.unlockedIds.find((id) => `/${id}` === location.pathname || (id === 'market' && location.pathname === '/market'))
  const walkthrough = getWalkthrough(location.pathname)
  const walkthroughParams = new URLSearchParams(location.search)
  const walkthroughOpen = !open && (location.pathname !== '/quests' || Boolean(featureAtRoute)) && walkthroughParams.get('guide') === '1' && Boolean(walkthrough)
  const walkthroughIndex = Math.min(Math.max(Number(walkthroughParams.get('step')) || 0, 0), Math.max(0, (walkthrough?.steps.length ?? 1) - 1))
  const walkthroughStep = walkthrough?.steps[walkthroughIndex]
  const [walkthroughBlocked, setWalkthroughBlocked] = useState(false)
  useEffect(() => {
    if (!walkthroughOpen) return
    const check = () => setWalkthroughBlocked(Boolean(document.querySelector('[aria-label="Case opening animation"], [aria-label="Trade-Up reveal"], [aria-label$="minigame"]')))
    const observer = new MutationObserver(check)
    observer.observe(document.body, { childList: true, subtree: true })
    check()
    return () => observer.disconnect()
  }, [walkthroughOpen])
  const walkthroughRect = useSpotlight(walkthroughStep?.target, walkthroughOpen && !walkthroughBlocked)
  useEffect(() => {
    const node = walkthroughGuideRef.current
    if (!node || !walkthroughOpen) return
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setWalkthroughGuideSize({ width: node.offsetWidth, height: node.offsetHeight }))
    observer.observe(node)
    return () => observer.disconnect()
  }, [walkthroughOpen, walkthroughIndex])
  useEffect(() => {
    if (!walkthroughOpen || walkthroughBlocked || !walkthroughStep) return
    const target = document.querySelector(walkthroughStep.target)
    if (!target || typeof target.scrollIntoView !== 'function') return
    const rect = target.getBoundingClientRect()
    if (rect.top < 8 || rect.bottom > window.innerHeight - 8) target.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [walkthroughBlocked, walkthroughOpen, walkthroughStep])

  const closeWalkthrough = () => {
    if (walkthrough && featureUnlocks.unlockedIds.includes(walkthrough.id as FeatureId) && !featureUnlocks.introducedIds.includes(walkthrough.id as FeatureId)) dispatch({ type: 'UPDATE_FEATURE_UNLOCK_STATE', featureUnlocks: { introducedIds: [...featureUnlocks.introducedIds, walkthrough.id as FeatureId] } })
    navigate(location.pathname, { replace: true })
  }
  const moveWalkthrough = (next: number) => {
    if (!walkthrough || next >= walkthrough.steps.length) { closeWalkthrough(); return }
    navigate(`${location.pathname}?guide=1&step=${Math.max(0, next)}`, { replace: true })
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
    if (open || walkthroughOpen || activeUnlock || !nextUnpresented || state.marketplace.pendingAcquisition || document.querySelector('[role="dialog"]')) return
    const timer = window.setTimeout(() => {
      setActiveUnlock(nextUnpresented)
      dispatch({ type: 'UPDATE_FEATURE_UNLOCK_STATE', featureUnlocks: { presentedIds: [...(featureUnlocks.presentedIds ?? []), nextUnpresented] } })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [activeUnlock, dispatch, featureUnlocks.presentedIds, nextUnpresented, open, walkthroughOpen, state.marketplace.pendingAcquisition])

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
    else if (step.id === 'await_opening_result' && onboarding.openedItemId && document.querySelector(`[data-reveal-complete="${onboarding.openedItemId}"]`)) advance(index + 1)
    else if (step.id === 'inventory_nav' && location.pathname === '/inventory') advance(index + 1)
    else if (step.id === 'inspect_item' && inspectionStage === 0 && onboarding.openedItemId && document.querySelector(`[data-onboarding-target="item-details"][data-item-instance-id="${onboarding.openedItemId}"]`)) queueMicrotask(() => setInspectionStage(1))
    else if (step.id === 'selling_vs_cswear' && saleStage === 0 && document.querySelector('[data-onboarding-target="sale-confirmation"]')) queueMicrotask(() => setSaleStage(1))
    else if (step.id === 'selling_vs_cswear' && saleStage === 1 && onboarding.openedItemId && !state.inventory.some((item) => item.instanceId === onboarding.openedItemId)) advance(index + 1)
    else if (step.id === 'selling_vs_cswear' && saleStage === 1 && !document.querySelector('[data-onboarding-target="sale-confirmation"]')) queueMicrotask(() => setSaleStage(0))
    else if (step.id === 'quests' && location.pathname === '/quests' && questStage === 0) queueMicrotask(() => setQuestStage(1))
    else if (step.id === 'work' && location.pathname === '/work') advance(index + 1)
  }, [advance, beginnerQuestTracked, domRevision, index, inspectionStage, location.pathname, onboarding.caseOpenBaseline, onboarding.openedItemId, open, questStage, saleStage, selectedCaseEvent, state.inventory, state.statistics.casesOpened, step.id])

  useEffect(() => {
    if (step.id !== 'inspect_item') queueMicrotask(() => setInspectionStage(0))
    if (step.id !== 'selling_vs_cswear') queueMicrotask(() => setSaleStage(0))
    if (step.id !== 'quests') queueMicrotask(() => setQuestStage(0))
  }, [step.id])

  if (onboarding.isPaused && !onboarding.isDismissed) return <button className="fixed bottom-3 right-3 z-[80] inline-flex min-h-11 items-center gap-2 border border-rarity-special bg-cs-surface px-3 text-sm font-semibold text-rarity-special shadow-glow" onClick={() => updateOnboardingState({ isPaused: false, isReviewing: true })} type="button"><Play size={16} /> Resume tutorial</button>

  if (open) {
    const drop = state.inventory.find(item=>item.instanceId===onboarding.openedItemId) ?? state.lastOpenedItems.find(item=>item.instanceId===onboarding.openedItemId)
    const centered = step.mode === 'dialog'
    const needsRoute = step.requiredRoute && location.pathname !== step.requiredRoute
    const targetMissing = step.mode === 'spotlight' && !targetRect
    const canContinueSaved = step.id === 'await_opening_result' && Boolean(onboarding.openedItemId && state.lastOpenedItems.some((item) => item.instanceId === onboarding.openedItemId)) && !openingDialogOpen
    const questLesson = step.id === 'quests' && location.pathname === '/quests' && beginnerQuestAvailable
      ? [undefined,
          { title: 'A goal you can follow', body: beginnerQuestTracked ? 'The filled star means you’ll see this goal on Home. You can unpin it any time.' : 'Your opening is on the books. Let’s pin a goal so you can pick up where you left off.' },
          { title: 'Watch your progress', body: 'Look at the counter. Only the activity named here counts, so check the goal before you spend.' },
          { title: 'Quest rewards', body: 'Cash goes into your wallet. Opening Funds go toward cases. New stage rewards arrive automatically.' },
          { title: 'Track a quest', body: 'A filled star keeps the quest on Home. If the star is empty, tap it to pin the quest.' },
        ][questStage]
      : undefined
    const title = inspectionLesson?.title ?? questLesson?.title ?? step.title
    const body = inspectionLesson?.body ?? questLesson?.body ?? (step.id === 'selling_vs_cswear' && saleStage === 1 ? "This is the cash you'll receive. Confirm Sale to sell the skin, or Cancel if you want to keep it." : step.id === 'quests' && location.pathname === '/quests' && !beginnerQuestAvailable ? 'You’ve already passed the first goal. Pick a quest with an activity you enjoy and star it for Home.' : step.body)
    const displayTitle = step.id === 'selling_vs_cswear' && saleStage === 1 ? 'Review Your Sale' : title
    const closeItem = () => document.querySelector<HTMLButtonElement>('[aria-label="Close item details"]')?.click()
    const keepSkin = () => {
      const cancel = [...document.querySelectorAll<HTMLButtonElement>('[data-testid="instant-sale-dialog"] button')].find((button) => button.textContent?.trim() === 'Cancel')
      cancel?.click()
      window.setTimeout(closeItem, 0)
      advance(index + 1)
    }
    const next = () => {
      if (step.id === 'understand_drop') {
        document.querySelector<HTMLButtonElement>('[aria-label="Case opening animation"] [aria-label="Skip opening animation"]')?.click()
        const closeResults = () => document.querySelector<HTMLButtonElement>('[aria-label="Case opening batch summary"] [aria-label="Close opening summary"]')?.click()
        const observer = new MutationObserver(() => {
          if (document.querySelector('[aria-label="Case opening batch summary"]')) { closeResults(); observer.disconnect() }
        })
        observer.observe(document.body, { childList: true, subtree: true })
        closeResults()
        window.setTimeout(() => observer.disconnect(), 15_000)
      }
      if (step.id === 'inspect_item' && inspectionStage > 0) {
        if (inspectionStage < inspectionLessons.length) setInspectionStage(inspectionStage + 1)
        else advance(index + 1)
      } else if (step.id === 'quests' && location.pathname === '/quests') {
        if (!beginnerQuestAvailable || questStage >= 4) advance(index + 1)
        else setQuestStage(questStage + 1)
      } else if (step.id === 'finish_home') finish()
      else advance(index + 1)
    }
    const back = () => {
      if (step.id === 'inspect_item' && inspectionStage > 1) setInspectionStage(inspectionStage - 1)
      else if (step.id === 'inspect_item' && inspectionStage === 1) { closeItem(); setInspectionStage(0) }
      else if (step.id === 'quests' && questStage > 1) setQuestStage(questStage - 1)
      else advance(index - 1, false)
    }
    const showContinue = (step.mode === 'dialog' && !needsRoute) || step.id === 'cash' || step.id === 'understand_drop' || canContinueSaved || (step.id === 'inspect_item' && inspectionStage > 0) || (step.id === 'quests' && location.pathname === '/quests' && (!beginnerQuestAvailable || questStage < 4 || beginnerQuestTracked))
    return <>
      {centered ? <div className="fixed inset-0 z-[65] bg-black/75" /> : step.mode === 'wait' || (openingDialogOpen && step.id !== 'understand_drop') ? null : targetRect ? <div aria-hidden="true" className={`pointer-events-none fixed rounded border-[3px] border-white outline outline-2 outline-slate-950 ${itemDialogOpen ? 'shadow-[0_0_0_4px_#020617,0_0_0_7px_#22d3ee]' : 'shadow-[0_0_0_9999px_rgba(0,0,0,.68),0_0_20px_5px_#22d3ee]'} ${step.id === 'understand_drop' ? 'z-[100]' : itemDialogOpen ? 'z-[69]' : 'z-[65]'}`} data-testid="onboarding-spotlight" style={{ left: Math.max(2, targetRect.left - 6), top: Math.max(2, targetRect.top - 6), width: Math.min(innerWidth - targetRect.left + 4, targetRect.width + 12), height: Math.min(innerHeight - targetRect.top + 4, targetRect.height + 12) }} /> : null}
      <aside aria-label="Interactive beginner tutorial" className={`fixed ${openingDialogOpen ? 'z-[110]' : 'z-[70]'} max-h-[calc(100dvh-1rem)] overflow-y-auto border border-rarity-special bg-cs-surface p-3 shadow-glow ${centered ? 'left-1/2 top-1/2 w-[min(28rem,calc(100vw-1rem))] -translate-x-1/2 -translate-y-1/2' : ''}`} data-testid="onboarding-tutorial" ref={guideRef} style={centered ? undefined : getPanelStyle(targetRect, guideSize)}>
        <div className="mb-3 h-1 bg-cs-border"><div className="h-full bg-rarity-special transition-all" style={{width: ((index+1)/steps.length*100)+'%'}}/></div><div className="flex items-start gap-3"><img alt="" className="h-12 w-12 shrink-0 rounded-full border border-rarity-special bg-cs-panel" src={`${import.meta.env.BASE_URL}assets/guide-portrait.svg`} /><div className="min-w-0 flex-1"><p className="font-mono text-[10px] uppercase text-rarity-special">Kit · {index<6?'First opening':index<10?'Your collection':'Next moves'} · {index+1}/{steps.length}</p><h2 className="mt-1 font-semibold text-cs-text">{displayTitle}</h2></div><button aria-label="Skip beginner tutorial" className="grid h-9 w-9 shrink-0 place-items-center border border-cs-border text-cs-muted" onClick={() => updateOnboardingState({ isDismissed: true, isPaused: false, isReviewing: false })} type="button"><X size={16} /></button></div>
        {inspectionLesson && <nav aria-label="Inspect this drop" className="kit-topics">
          {['Name','Rarity','Wear','Pattern','Price'].map((topic,i)=><button type="button" aria-pressed={i===inspectionStage-1} key={topic} onClick={()=>setInspectionStage(i+1)}>{topic}</button>)}
        </nav>}
        {drop && (step.id==='understand_drop' || inspectionLesson?.target==='inspection-float' || inspectionLesson?.target==='inspection-value') && <div className="kit-find">
          <img alt="" src={drop.image}/>
          <div><strong>{drop.weapon} · {drop.finish}</strong>
          {inspectionLesson?.target==='inspection-float' ? <><p>Float {drop.floatValue.toFixed(4)} · {getWearLabel(drop.wear)}</p><div className="kit-wear"><i style={{left:drop.floatValue*100+'%'}}/></div></> : <p>Estimate · {formatCurrency(drop.marketValue)}{inspectionLesson && <><br/>Instant sale · {formatCurrency(getSelectedItemsValue([drop.instanceId]))}</>}</p>}</div>
        </div>}
        <p className="mt-3 text-sm leading-5 text-cs-text">{step.id==='finish_home' && location.pathname==='/' ? 'Your balance and collection are saved. Follow a tracked quest here, or use Help to explore another feature.' : body}</p>
        {mobileInventoryMenu ? <p className="mt-2 text-xs text-cs-amber">Open the navigation menu first.</p> : null}
        {openingDialogOpen && step.id === 'inventory_nav' ? <p className="mt-2 text-xs text-cs-amber">Close the result panel, then choose Inventory.</p> : null}
        {targetMissing ? <p className="mt-2 text-xs text-cs-amber">{step.id === 'inventory_nav' ? 'Open Inventory to continue.' : step.recovery}</p> : needsRoute ? <p className="mt-2 text-xs text-cs-amber">{step.recovery}</p> : null}
        {step.id==='finish_home' && <Link className="mt-3 mr-3 inline-block rounded-lg bg-cs-panel p-2 text-sm text-cs-green" onClick={finish} to="/auto-sell?preview=1">Review Auto-Sell rules</Link>}
        {step.id === 'finish_home' ? <Link className="mt-2 inline-block text-xs font-semibold text-rarity-special underline" onClick={finish} to="/help">Open Help</Link> : null}
        {step.id === 'selling_vs_cswear' ? <div className="mt-3 flex flex-wrap gap-2"><button className="min-h-10 border border-cs-border px-3 text-sm text-cs-text" onClick={keepSkin} type="button">Keep My Skin</button>{saleStage === 0 && !itemDialogOpen ? <button className="min-h-10 border border-rarity-special px-3 text-sm text-rarity-special" onClick={() => document.querySelector<HTMLElement>('[data-onboarding-target="acquired-item"] [data-testid="inventory-item-card"]')?.click()} type="button">View My Skin</button> : null}</div> : null}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><div className="flex gap-1"><button aria-label="Previous tutorial step" className="inline-flex min-h-9 items-center gap-1 border border-cs-border px-2 text-xs text-cs-muted disabled:opacity-30" disabled={index === 0} onClick={back} type="button"><ArrowLeft size={13} /> Back</button><button className="inline-flex min-h-9 items-center gap-1 border border-cs-border px-2 text-xs text-cs-muted" onClick={() => updateOnboardingState({ isPaused: true, isReviewing: false })} type="button"><Pause size={13} /> Pause</button></div><div className="flex flex-wrap gap-1">{targetMissing ? <><button className="min-h-9 border border-cs-border px-2 text-xs text-cs-text" onClick={() => { document.querySelector(`[data-onboarding-target="${target}"]`)?.scrollIntoView({ block: 'center' }); setDomRevision((value) => value + 1) }} type="button">Try Again</button><button className="min-h-9 border border-cs-border px-2 text-xs text-cs-text" onClick={() => advance(index + 1)} type="button">Skip Step</button></> : null}{!targetMissing && (step.id === 'work' || step.id === 'inspect_item' || (step.id === 'quests' && questStage > 0)) ? <button className="min-h-9 border border-cs-border px-2 text-xs text-cs-muted" onClick={() => { if (step.id === 'inspect_item') closeItem(); advance(index + 1) }} type="button">{step.id === 'inspect_item' ? 'Skip inspection' : step.id === 'quests' ? 'Skip quest lesson' : 'Skip step'}</button> : null}{needsRoute || (targetMissing && step.destination) ? <button className="min-h-9 border border-rarity-special px-2 text-xs text-rarity-special" onClick={() => navigate(step.requiredRoute ?? step.destination!)} type="button">Go to {step.requiredRoute === '/' ? 'Home' : step.requiredRoute === '/cases' ? 'Cases' : step.requiredRoute === '/inventory' ? 'Inventory' : step.destination?.slice(1)}</button> : null}{showContinue ? <button className="inline-flex min-h-9 items-center gap-1 border border-rarity-special bg-rarity-special/10 px-3 text-xs font-semibold text-rarity-special" onClick={next} type="button">{step.id === 'finish_home' ? 'Finish' : step.id === 'inspect_item' && inspectionStage > 0 ? 'Next' : 'Continue'} <ArrowRight size={13} /></button> : null}</div></div>
      </aside>
    </>
  }

  if (walkthroughOpen && walkthrough && walkthroughStep) {
    if (walkthroughBlocked) return null
    return <>
      {walkthroughRect ? <div aria-hidden="true" className="pointer-events-none fixed z-[105] rounded border-[3px] border-white outline outline-2 outline-slate-950 shadow-[0_0_0_9999px_rgba(0,0,0,.56),0_0_20px_5px_#22d3ee]" data-testid="walkthrough-spotlight" style={{ left: Math.max(2, walkthroughRect.left - 6), top: Math.max(2, walkthroughRect.top - 6), width: walkthroughRect.width + 12, height: walkthroughRect.height + 12 }} /> : null}
      <aside aria-label={`${walkthrough.label} walkthrough`} className="fixed z-[110] box-border min-w-0 max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-1rem)] overflow-y-auto break-words border border-rarity-special bg-cs-surface p-3 shadow-glow" data-testid="feature-walkthrough" ref={walkthroughGuideRef} style={getPanelStyle(walkthroughRect, walkthroughGuideSize)}>
        <p className="font-mono text-[10px] uppercase text-rarity-special">{walkthrough.label} · {walkthroughIndex + 1}/{walkthrough.steps.length}</p>
        <h2 className="mt-1 font-semibold text-cs-text">{walkthroughStep.title}</h2>
        <p className="mt-2 text-sm leading-5 text-cs-text">{walkthroughStep.body}</p>
        {!walkthroughRect ? <div className="mt-2 text-xs text-cs-amber"><strong>Can't find this button?</strong><p>The screen may have changed. Try opening the highlighted section again, or skip this step.</p></div> : null}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><button className="min-h-9 border border-cs-border px-2 text-xs text-cs-muted" onClick={closeWalkthrough} type="button">Skip guide</button><div className="flex flex-wrap gap-1">{!walkthroughRect ? <><button className="min-h-9 border border-cs-border px-2 text-xs text-cs-text" onClick={() => { document.querySelector(walkthroughStep.target)?.scrollIntoView({ block: 'center' }); setDomRevision((value) => value + 1) }} type="button">Try Again</button><button className="min-h-9 border border-cs-border px-2 text-xs text-cs-text" onClick={() => moveWalkthrough(walkthroughIndex + 1)} type="button">Skip Step</button></> : null}<button className="min-h-9 border border-cs-border px-2 text-xs text-cs-muted disabled:opacity-40" disabled={walkthroughIndex === 0} onClick={() => moveWalkthrough(walkthroughIndex - 1)} type="button">Back</button><button className="min-h-9 border border-rarity-special bg-rarity-special/10 px-3 text-xs font-semibold text-rarity-special" onClick={() => moveWalkthrough(walkthroughIndex + 1)} type="button">{walkthroughIndex + 1 === walkthrough.steps.length ? 'Finish' : 'Next'}</button></div></div>
      </aside>
    </>
  }

  if (state.marketplace.pendingAcquisition || document.querySelector('[role="dialog"]')) return null
  const labels: Record<string, string> = { 'collection-book': 'Collection Book', quests: 'Quests', market: 'Market Price Checker', cswear: 'CSWEAR', 'trade-ups': 'Trade-Ups', business: 'Business', prestige: 'Prestige' }
  const paths: Record<string, string> = { 'collection-book': '/collection-book', quests: '/quests', market: '/market', cswear: '/cswear', 'trade-ups': '/trade-ups', business: '/business', prestige: '/prestige' }
  const unlockDescriptions: Record<string, string> = { 'collection-book': 'Your first skin discovery is recorded. Explore what you have found.', quests: 'Your first opening has started a real goal with a claimable reward.', market: 'Your first sale opened the price checker.', cswear: 'Your Career progress opened simulated skin trading.', 'trade-ups': 'You have enough compatible skins to combine ten into a higher-rarity result.', business: 'Career level 15 opens your first employee roles.', prestige: 'Your Career path is eligible for a Prestige review.' }
  if (!activeUnlock && !nextUnpresented && featureAtRoute && !featureUnlocks.introducedIds.includes(featureAtRoute)) {
    const explanations: Record<string, string> = {
      'collection-book': 'Discovered skins stay recorded here even after you sell them.',
      quests: 'Track a goal on Home. New stage rewards arrive automatically.',
      market: 'Compare estimated prices before selling or trading.',
      cswear: 'Browse simulated offers and check the full cost before buying.',
      'trade-ups': 'Ten compatible skins can be consumed for one higher-rarity result. Review the contract first.',
      business: 'Employees unlock through Career levels and require wages and budgets.',
      prestige: 'Review the exact eligibility and reset effects before committing.',
    }
    return <aside aria-label={`${labels[featureAtRoute]} introduction`} className="pointer-events-none fixed bottom-3 left-3 z-[70] w-[min(19rem,calc(100vw-1.5rem))] rounded-xl border border-cs-border bg-cs-surface p-3 shadow-lg" role="status"><h2 className="mt-1 font-semibold">{labels[featureAtRoute]}</h2><p className="mt-1 text-sm text-cs-muted">{explanations[featureAtRoute]}</p><div className="pointer-events-auto mt-3 flex gap-2"><button className="min-h-9 border border-rarity-special px-3 text-xs font-semibold text-rarity-special" onClick={() => navigate(`${location.pathname}?guide=1`, { replace: true })} type="button">Show me around</button><button className="min-h-9 border border-cs-border px-3 text-xs text-cs-muted" onClick={() => dispatch({ type: 'UPDATE_FEATURE_UNLOCK_STATE', featureUnlocks: { introducedIds: [...featureUnlocks.introducedIds, featureAtRoute] } })} type="button">Maybe later</button></div></aside>
  }
  if (!activeUnlock) return null
  const acknowledge = () => { dispatch({ type: 'UPDATE_FEATURE_UNLOCK_STATE', featureUnlocks: { acknowledgedIds: [...featureUnlocks.acknowledgedIds, activeUnlock] } }); setActiveUnlock(undefined) }
  return <aside aria-label="Feature unlocked" className="pointer-events-none fixed bottom-3 left-3 z-[70] w-[min(19rem,calc(100vw-1.5rem))] rounded-xl border border-cs-border bg-cs-surface p-3 shadow-lg" role="status"><h2 className="mt-1 font-semibold">{labels[activeUnlock]} Unlocked!</h2><p className="mt-1 text-sm text-cs-muted">{unlockDescriptions[activeUnlock]}</p><div className="mt-3 flex gap-2"><button className="pointer-events-auto min-h-9 border border-rarity-special px-3 text-xs font-semibold text-rarity-special" onClick={() => { acknowledge(); navigate(paths[activeUnlock]) }} type="button">Try {labels[activeUnlock]}</button><button className="pointer-events-auto min-h-9 border border-cs-border px-3 text-xs text-cs-muted" onClick={acknowledge} type="button">Maybe later</button></div></aside>
}
