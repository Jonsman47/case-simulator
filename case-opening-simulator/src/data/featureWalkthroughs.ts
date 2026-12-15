export interface WalkthroughStep {
  title: string
  body: string
  target: string
  recovery?: string
  advanceOn?: 'click' | 'input'
}

export interface FeatureWalkthrough {
  id: string
  label: string
  path: string
  steps: readonly WalkthroughStep[]
}

export const FEATURE_WALKTHROUGHS: readonly FeatureWalkthrough[] = [
  { id: 'quests', label: 'Quests', path: '/quests', steps: [
    { title: 'Choose a section', body: 'Current Quests, Collection Hunts and Completed & Journal have separate goals and records.', target: '[data-guide-target="quest-tabs"]' },
    { title: 'Follow a goal', body: 'The quest shows your current objective and progress. Go to Activity opens the place where you can work on it.', target: '[data-guide-target="quest-list"] article' },
    { title: 'Earn your reward', body: 'Finish the objective to receive the reward automatically. Check Completed & Journal to see what you earned.', target: '[data-guide-target="quest-tabs"]' },
  ] },
  { id: 'collection-book', label: 'Collection Book', path: '/collection-book', steps: [
    { title: 'See your collection', body: 'Open a card to enlarge it, find its source or pin it to Home. Empty pockets mark missing designs.', target: '[data-guide-target="folio-tabs"]' },
  ] },
  { id: 'market', label: 'Market Price Checker', path: '/market', steps: [
    { title: 'Check current values', body: 'Type Sticker or the name of a design you own. Different copies of a skin can have different prices.', target: '[data-ui-placeholder="Search skins, stickers or rarity"]', advanceOn: 'input' },
    { title: 'Look inside one price', body: 'Select a row to inspect it. The green number is an estimate. A quick sale pays 85% of the estimate for your exact copy.', target: '[data-testid="market-row"]', recovery: 'Try a shorter search to find a match.' },
  ] },
  { id: 'cases', label: 'Case Opening', path: '/cases', steps: [
    { title: 'Choose a case', body: 'Select a case here. Each has its own price and possible skins.', target: '[data-onboarding-target="starter-case"]' },
    { title: 'Check the payment', body: 'The opening quote shows the total, any Case Opening Funds used, and the cash you pay.', target: '[data-ui-label="Opening payment breakdown"]', recovery: 'Choose a case to reveal its exact opening quote.' },
    { title: 'Open when ready', body: 'The Open button commits one real purchase. You can leave this guide without opening anything.', target: '[data-guide-target="open-one-button"]', recovery: 'Choose a case first; the guide never buys one for you.' },
    { title: 'Read the result', body: 'The reveal shows the actual skin. Its rarity and estimated value help you decide what to keep.', target: '[data-onboarding-target="opening-result"]', recovery: 'A result appears after an opening. You can revisit this lesson later.' },
  ] },
  { id: 'inventory', label: 'Inventory', path: '/inventory', steps: [
    { title: 'Find your skins', body: 'These are the exact items you own. Select one to inspect it.', target: '[data-onboarding-target="inventory-grid"]' },
    { title: 'Filter the list', body: 'Search and filters help when your collection grows.', target: '[data-onboarding-target="inventory-filters"]' },
    { title: 'Wear and Float', body: 'Wear names summarize condition. Float is the more precise wear number.', target: '[data-onboarding-target="inspection-float"]', recovery: 'Select a skin to see its condition.' },
    { title: 'Pattern', body: 'A Paint Seed changes a finish. Only some finishes have valuable Patterns.', target: '[data-onboarding-target="inspection-pattern"]', recovery: 'Select a skin to inspect its Pattern.' },
    { title: 'Sell or protect', body: 'Selling is permanent. The confirmation shows exact proceeds; lock or favorite a skin you want to keep.', target: '[data-onboarding-target="item-details"]', recovery: 'Select a skin to review its available actions. This guide never sells it.' },
  ] },
  { id: 'work', label: 'Work', path: '/work', steps: [
    { title: 'Choose a job', body: 'Try Which Skin Costs More? Pick one of two finishes to reveal both prices. Each correct pick earns more.', target: '[data-guide-target="work-job-card"][data-job="priceQuiz"]' },
    { title: 'Check pay and cooldown', body: 'The card shows the possible reward and when this job can pay again.', target: '[data-job="priceQuiz"] [data-guide-target="work-reward"]' },
    { title: 'Play at your pace', body: 'Open a job when ready. The guide will not start a round or claim a reward.', target: '[data-job="priceQuiz"] [data-guide-target="work-play"]' },
  ] },
  { id: 'trade-ups', label: 'Trade-Ups', path: '/trade-ups', steps: [
    { title: 'Choose compatible skins', body: 'Select a spare skin to start a preview. You can remove it again for free.', target: '[data-testid="trade-up-inventory-item"]', advanceOn: 'click' },
    { title: 'Rarity and edition', body: 'Choose the same rarity color. Keep regular copies together and copies with a StatTrak counter together. Locked favorites stay safe.', target: '[data-testid="trade-up-picker-panel"]' },
    { title: 'Fill the contract', body: 'Use ten compatible skins, or five for an eligible Covert contract. Quick-fill uses one valid pool.', target: '[data-testid="trade-up-contract-panel"]' },
    { title: 'Review possible results', body: 'The expected value averages every possible result by its chance. Even a profitable average can produce a loss.', target: '[data-testid="trade-up-workbench"]' },
    { title: 'Review before execution', body: 'Every input is permanently consumed when you execute. This guide never signs a contract.', target: '[data-testid="trade-up-contract-panel"]' },
  ] },
  { id: 'cswear', label: 'CSWEAR', path: '/cswear', steps: [
    { title: 'Search the market', body: 'Try typing Sticker or a skin name. Each result groups all sellers of that design.', target: '[data-ui-placeholder="Search skins or stickers"]', advanceOn: 'input', recovery: 'The market catalog must be open to show its search control.' },
    { title: 'Compare prices', body: 'Pick a design to see sellers. A low starting price might be for a more worn copy.', target: '[data-guide-target="cswear-catalog"]', recovery: 'Return to the market catalog to compare offers.' },
    { title: 'Buying and negotiating', body: 'Choose Negotiate. Tap −10% and send the offer. If the seller agrees, Buy confirms the trade. You can leave without buying.', target: '[data-guide-target="negotiate"]', advanceOn: 'click', recovery: 'Open a skin market to review its listings.' },
    { title: 'Your listings', body: 'Listed items return to Inventory if you cancel. Selling costs 1%, or less with Career’s Fee Desk. Instant Sell deducts 15%.', target: '[data-guide-target="cswear-tabs"]', recovery: 'Use the CSWEAR tabs to find your listings.' },
  ] },
  { id: 'career', label: 'Career & Upgrades', path: '/career', steps: [
    { title: 'Level and XP', body: 'Real gameplay adds Career XP. Your level and rank show your progress.', target: '[data-guide-target="career-progress"]' },
    { title: 'Specialization paths', body: 'Choose a path to see the upgrades that support that playstyle.', target: '[aria-labelledby="specializations-title"]' },
    { title: 'Upgrade explorer', body: 'Filter upgrades and inspect their costs and prerequisites before purchasing.', target: '[aria-labelledby="upgrade-explorer-title"]' },
    { title: 'Purchase when ready', body: 'An unlocked upgrade still has a cash cost. The guide never buys it.', target: '[aria-labelledby="upgrade-explorer-title"]' },
  ] },
  { id: 'business', label: 'Business', path: '/business', steps: [
    { title: 'Hire an employee', body: 'Read the Case Operator card. A hire is a one-time cost. A shift also needs wages and money for each opening.', target: '[data-guide-target="business-employees"]' },
    { title: 'Operating funds and wages', body: 'Start small. Set aside wages, fund a few openings and set a stop-loss to limit spending. You can leave your team paused.', target: '[data-guide-target="business-budget"]', recovery: 'Select an employee to see its operating controls.' },
    { title: 'Start and pause', body: 'You control when an employee works. Review its settings before starting.', target: '[data-guide-target="business-controls"]', recovery: 'Select or hire an employee to see its controls.' },
    { title: 'Research and alerts', body: 'Research and alerts help you watch market activity without making a purchase.', target: '[data-guide-target="business-research"]', recovery: 'Open the Research & alerts section.' },
  ] },
  { id: 'prestige', label: 'Prestige', path: '/prestige', steps: [
    { title: 'Check eligibility', body: 'Prestige requires a qualified Career run. The score and path goals show what is still needed.', target: '[data-guide-target="prestige-eligibility"]' },
    { title: 'Prestige Points', body: 'A completed reset awards Points that can buy permanent perks.', target: '[data-guide-target="prestige-points"]' },
    { title: 'Permanent perks', body: 'Perks persist into later runs. Read their cost before buying.', target: '[data-guide-target="prestige-perks"]' },
    { title: 'Legacy Vault and reset', body: 'The final review explains what resets and what survives, including protected Vault items. This guide never starts a reset.', target: '[data-guide-target="prestige-eligibility"]' },
  ] },
]

export function getWalkthrough(path: string): FeatureWalkthrough | undefined {
  return FEATURE_WALKTHROUGHS.find((guide) => guide.path === path)
}
