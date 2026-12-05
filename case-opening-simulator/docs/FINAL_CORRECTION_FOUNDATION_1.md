# Final correction foundation 1

## Root causes corrected

- The desktop app previously let each Cases panel size itself against almost the full viewport. The app now gives pages the remaining height beneath its header, navigation and banners; the catalog and selected case share that space. The tracked quest is a compact progress strip.
- Item inspection stacked the preview, statistics, float guide, chart, pattern details and actions. Its overview now places the preview beside value, float and pattern, with selling actions in one bottom row. Price history and detailed pattern valuation open on demand. The history is labeled **Reference Price History** because `appendMarketPriceHistory` records `marketValues[skin.id]`, not an item instance valuation.
- Ten-case results used separate rarity sections plus duplicate Top Value and Auto-Sold cards. One five-column grid now shows each committed drop once, and the footer retains the sale, listing, repeat and Auto-Sell actions.
- The opening event stored only wallet cash cost. New committed events store `fullCost`, `openingFundsUsed` and `cashCost`; result summaries use these persisted fields. Historical events without the new fields still show their available cash cost rather than recomputing a past case price.
- The tutorial previously accepted an unrelated mobile fallback, could reuse stale geometry, and could postpone measurement indefinitely under frequent DOM mutations. Targets now require real visibility and viewport intersection, measurements are keyed by step and route, and one pending animation frame is measured instead of repeatedly canceled. Opening-dialog visibility is observed as it changes so the Inventory spotlight resumes when the animation closes. The sale lesson highlights the confirmation footer and leaves Confirm Sale clickable.
- Desktop dropdowns now have explicit open state, close on selection, outside click, Escape and route change, and render above the Notifications bar.
- Diamond Miner sizes its six by seven board against available height. Warehouse Rush uses strong red, blue, green and yellow category colors and preserves its symbol on the floating dragged crate. Memory Circuit shows **Job Complete!** after its final round.

## Changed components

`AppLayout`, `CaseSelectionView`, `TrackedQuestWidget`, `ItemDetailModal`, `FloatScale`, `BatchOpenSummaryModal`, `GameProvider`, `OnboardingTutorial`, `TopNav`, `WorkExpansionGames`, `WorkView`, and the committed opening event type and reducer. Existing transaction, sale, listing, reward and save authorities remain in use.

## Browser evidence

Chrome screenshots at 100% zoom are in [screenshots/foundation-1](screenshots/foundation-1). The measured viewport test passed at 1280×720, 1366×768 and 1920×1080 for the [Cases](screenshots/foundation-1/cases-1366.png), [ten-result grid](screenshots/foundation-1/results-1366.png), [inspection overview](screenshots/foundation-1/inspection-1366.png), [Diamond Miner](screenshots/foundation-1/diamond-1366.png), and [Warehouse Rush](screenshots/foundation-1/warehouse-1366.png). It checked that all ten result cards fit their scroll area, the result action footer is in view, all 42 mine cells and Cash Out are in view, and all four Warehouse bins are in view.

The first-session Chrome journey inspected the exact acquired item, measured the actual Inventory spotlight against its navigation link, visited the [float lesson](screenshots/foundation-1/float-tutorial-1366.png), and clicked Confirm Sale while the guide remained active. It verified that the [confirmation guide](screenshots/foundation-1/sale-tutorial-1366.png) does not overlap the confirmation button and that one inventory item was removed.

A separate Chrome journey clicked Cancel at the tutorial sale confirmation and verified that the exact acquired skin remained in inventory.

## Tests and results

- TypeScript: passed.
- Focused component and reducer tests: 106 passed, including committed opening cost, result access and desktop menu closure.
- Focused Chrome first-session journey: passed.
- Focused Chrome viewport test: passed at all three requested desktop sizes.
- Focused Chrome desktop dropdown and mobile drawer journey: passed, including a resize after navigation with no stale spotlight.
- Focused Chrome Package Delivery, Circuit Repair and Memory Circuit viewport check: passed at 1366×768.
- Focused Chrome tutorial sale cancellation: passed.
- GitHub CI exposed outdated E2E selectors after the result footer and desktop menu changes. All eight affected browser cases passed together after updating the selectors. The quest exact-once check passed separately. The first-session journey and mobile drawer journey also passed after making dialog visibility reactive.
- Final release gate: ESLint, 596 unit tests, TypeScript production build, asset verification and PWA verification passed after the last Work layout edit.

## Remaining limits

- Large catalogs and inventories still scroll within their intended content area. Small mobile viewports and Large Text may scroll.
- Older saved opening events did not record total cost or Opening Funds usage; those amounts cannot be reconstructed reliably and are not fabricated.
- Prompt 2 systems remain outside this update.
