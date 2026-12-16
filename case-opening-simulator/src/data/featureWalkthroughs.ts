export type DemoId =
  'cases' | 'inventory' | 'menu' | 'mobile-cases' | 'mobile-inventory' | 'mobile-work' |
  'sell' | 'cancel' | 'work' | 'quests' | 'track' | 'journal' |
  'album' | 'search' | 'price' | 'select' | 'open' | 'inspect' |
  'filter' | 'lock' | 'quiz' | 'music' | 'pick' | 'fill' |
  'contract' | 'browse' | 'compare' | 'offer' | 'listings' | 'path' |
  'upgrades' | 'upgrade' | 'hire' | 'budget' | 'shift' | 'watch' |
  'perk' | 'vault' | 'welcome'

export interface WalkthroughStep {
  title: string
  body: string
  target: string
  demo?: DemoId
  recovery?: string
  advanceOn?: 'click' | 'input'
}

export interface FeatureWalkthrough {
  id: string
  label: string
  path: string
  steps: readonly WalkthroughStep[]
}

export const activityMenu = {
  activeStepId: 'quests', lastValidStepId: 'quests',
  isDismissed: false, isPaused: false, isReviewing: true,
} as const

export const FEATURE_WALKTHROUGHS: readonly FeatureWalkthrough[] = [
  { id: 'quests', label: 'Quests', path: '/quests', steps: [
    { title: 'Choose a section', demo: 'quests', body: 'Choose Current Quests to see your active goals.', target: '[data-guide-target="quest-tabs"] button:first-child' },
    { title: 'Follow a goal', demo: 'track', body: 'Select a star to follow that quest on Home. A filled star means you already follow it.', advanceOn: 'click', target: '[data-guide-target="quest-list"] article button[data-ui-label^="Track "]' },
    { title: 'Earn your reward', demo: 'journal', body: 'Play toward your chosen goal. Rewards arrive automatically. Select Completed & Journal to review them.', target: '[data-guide-target="quest-tabs"] button:last-child' },
  ] },
  { id: 'collection-book', label: 'Collection Book', path: '/collection-book', steps: [
    { title: 'See your collection', demo: 'album', body: 'Open a card and pin it to Home. Empty pockets mark missing designs.', target: '[data-testid="collection-card"]' },
  ] },
  { id: 'market', label: 'Market Price Checker', path: '/market', steps: [
    { title: 'Check current values', demo: 'search', body: 'Type a design name to find its prices.', target: '[data-ui-placeholder="Search skins, stickers or rarity"]', advanceOn: 'input' },
    { title: 'Look inside one price', demo: 'price', body: 'Select a row to compare prices by condition. A quick sale pays 85% of your copy’s estimate.', target: '[data-testid="market-row"]', recovery: 'Try a shorter search to find a match.' },
  ] },
  { id: 'cases', label: 'Case Opening', path: '/cases', steps: [
    { title: 'Choose a case', demo: 'select', body: 'Check how many designs you still need, then select the highlighted case to see what it costs.', target: '[data-onboarding-target="starter-case"]' },
    { title: 'Check the payment', body: 'The opening quote shows the total, any Case Opening Funds used, and the cash you pay.', target: '[data-ui-label="Opening payment breakdown"]', recovery: 'Choose a case to reveal its exact opening quote.' },
    { title: 'Open when ready', demo: 'open', body: 'Open 1 spends the amount shown. Choose Next to learn about results without buying.', target: '[data-guide-target="open-one-button"]', recovery: 'Choose a case first; the guide never buys one for you.' },
    { title: 'Read the result', body: 'New designs count toward your Collection Book even if you sell them. Unsold drops stay in Inventory. You can inspect them there at any time.', target: '[data-guide-target="open-one-button"]', recovery: 'Select a case to see the opening controls.' },
  ] },
  { id: 'stickers', label: 'Sticker Capsules', path: '/stickers', steps: [
    { title: 'Preview a capsule', body: 'Select a capsule to see the stickers inside for free. The badge shows the one-time license price. Each opening costs extra.', target: '.st-cap-grid .st-tile', advanceOn: 'click', recovery: 'Clear the search or choose All licenses to show capsules.' },
    { title: 'Find a design', body: 'Search for a sticker or capsule. Open a matching capsule and select a design inside to see its exact chance. Opening gives one random sticker.', target: '.st-toolbar input' },
    { title: 'Try a sticker', body: 'Open Inventory and select a loose sticker to preview it on a skin. Previewing is free. Applying it uses the sticker.', target: '.st-heading a[href="/inventory"]' },
  ] },
  { id: 'inventory', label: 'Inventory', path: '/inventory', steps: [
    { title: 'Filter the list', demo: 'filter', body: 'Search by name to narrow the list.', target: '[data-ui-placeholder="Search weapon or finish"]' },
    { title: 'Find your skins', demo: 'inspect', body: 'Select a card to inspect your copy.', target: '[data-testid="inventory-item-card"]', advanceOn: 'click', recovery: 'Select a skin to see its condition.' },
    { title: 'Wear and Float', body: 'Wear names summarize condition. Float is the more precise wear number.', target: '[data-onboarding-target="inspection-float"]', recovery: 'Select a skin to see its condition.' },
    { title: 'Pattern', body: 'A Paint Seed changes a finish. Only some finishes have valuable Patterns.', target: '[data-onboarding-target="inspection-pattern"]', recovery: 'Select a skin to inspect its Pattern.' },
    { title: 'Sell or protect', demo: 'lock', body: 'Lock an item to prevent sales. Selling is permanent.', target: '[data-onboarding-target="sale-controls"] [data-ui-label$="lock item" i]', recovery: 'Select a skin to review its available actions. This guide never sells it.' },
  ] },
  { id: 'work', label: 'Work', path: '/work', steps: [
    { title: 'Choose a job', demo: 'quiz', body: 'Play Which Skin Costs More? Pick the higher price in each pair. Finish the game for cash, then close it to check when you can earn again.', advanceOn: 'click', target: '[data-job="priceQuiz"] [data-guide-target="work-play"]' },
    { title: 'Check pay and cooldown', body: 'The reward shows possible pay. While the timer counts down, choose a different job to keep earning.', target: '[data-job="priceQuiz"] [data-guide-target="work-cooldown"]' },
    { title: 'Play at your pace', demo: 'music', body: 'Guess the Music Kit uses your local CS2 music files. If you have none, try Flap Finch for another free way to earn.', target: '[data-job="musicQuiz"] [data-guide-target="work-play"]' },
  ] },
  { id: 'trade-ups', label: 'Trade-Ups', path: '/trade-ups', steps: [
    { title: 'Choose compatible skins', demo: 'pick', body: 'Select a spare skin. Select it again to remove it.', target: '[data-testid="trade-up-inventory-item"]', advanceOn: 'click', recovery: 'Select a spare skin to start a preview. You can remove it again for free.' },
    { title: 'Rarity and edition', body: 'Choose the same rarity color. Keep regular copies together and copies with a StatTrak counter together. Locked favorites stay safe.', target: '[data-testid="trade-up-rarity-group"] h3' },
    { title: 'Fill the contract', demo: 'fill', body: 'Fill Cheapest picks ten matching skins, or five eligible Coverts.', target: '[data-testid="cheapest-trade-up-fill"]' },
    { title: 'Review possible results', body: 'The expected value averages every possible result by its chance. Even a profitable average can produce a loss.', target: '[data-testid="trade-up-analysis-panel"] section:nth-of-type(2) h2' },
    { title: 'Review before execution', demo: 'contract', body: 'Review Contract shows what you’ll lose. Signing permanently consumes every input.', target: '[data-testid="trade-up-contract-panel"] .prime-btn' },
  ] },
  { id: 'cswear', label: 'CSWEAR', path: '/cswear', steps: [
    { title: 'Search the market', demo: 'browse', body: 'Type a design name to find sellers.', target: '[data-ui-placeholder="Search skins or stickers"]', advanceOn: 'input', recovery: 'The market catalog must be open to show its search control.' },
    { title: 'Compare prices', demo: 'compare', body: 'Choose a design. Check wear and asking prices side by side.', target: '[data-guide-target="cswear-catalog"] .market-tile', recovery: 'Return to the market catalog to compare offers.' },
    { title: 'Buying and negotiating', demo: 'offer', body: 'Negotiate, try −10%, then send your offer. Only Buy commits you.', target: '[data-guide-target="negotiate"]', advanceOn: 'click', recovery: 'Open a skin market to review its listings.' },
    { title: 'Your listings', demo: 'listings', body: 'Open My Listings to manage sales. Cancel a listing to return the item to Inventory.', target: '[data-guide-target="cswear-tabs"] button:nth-child(3)', recovery: 'Use the CSWEAR tabs to find your listings.' },
  ] },
  { id: 'career', label: 'Career & Upgrades', path: '/career', steps: [
    { title: 'Level and XP', body: 'Real gameplay adds Career XP. Your level and rank show your progress.', target: '[data-testid="career-xp"]' },
    { title: 'Specialization paths', demo: 'path', body: 'Choose a path to see its upgrades.', target: '[data-ui-label="Career specializations"] [role="tab"]:nth-child(2)' },
    { title: 'Upgrade explorer', demo: 'upgrades', body: 'Choose Affordable to see upgrades you can buy now.', target: '[data-ui-label="Upgrade filters"]' },
    { title: 'Purchase when ready', demo: 'upgrade', body: 'Check the cost. Buy Upgrade spends your cash immediately.', target: '[data-upgrade-id] button:not([aria-expanded]):enabled' },
  ] },
  { id: 'business', label: 'Business', path: '/business', steps: [
    { title: 'Hire an employee', demo: 'hire', body: 'Hire the Case Operator once. Each shift also needs wages and opening funds.', target: '[data-guide-target="business-controls"] button:only-child' },
    { title: 'Operating funds and wages', demo: 'budget', body: 'Choose Configure, then Allocate to set aside operating funds.', target: '[data-guide-target="business-budget"], [data-guide-target="business-controls"] button:nth-child(2)', recovery: 'Select an employee to see its operating controls.' },
    { title: 'Start and pause', demo: 'shift', body: 'Check the budget before starting. Pause to stop the shift.', target: '[data-guide-target="business-controls"] button:first-child:not(:only-child)', recovery: 'Select or hire an employee to see its controls.' },
    { title: 'Research and alerts', demo: 'watch', body: 'Add a watch to track offers without buying.', target: '[data-guide-target="business-research"] button[type="submit"]', recovery: 'Open the Research & alerts section.' },
  ] },
  { id: 'prestige', label: 'Prestige', path: '/prestige', steps: [
    { title: 'Check eligibility', body: 'Prestige requires a qualified Career run. The score and path goals show what is still needed.', target: '[data-guide-target="prestige-eligibility"] > div:first-child' },
    { title: 'Prestige Points', body: 'A completed reset awards Points that can buy permanent perks.', target: '[data-guide-target="prestige-points"]' },
    { title: 'Permanent perks', demo: 'perk', body: 'Spend points on perks that last across runs.', target: '[data-guide-target="prestige-perks"] article' },
    { title: 'Legacy Vault and reset', demo: 'vault', body: 'Select the items you want to keep. Check what resets before confirming.', target: '[data-guide-target="prestige-eligibility"] button' },
  ] },
]

export function getWalkthrough(path: string): FeatureWalkthrough | undefined {
  return FEATURE_WALKTHROUGHS.find((guide) => guide.path === path)
}
