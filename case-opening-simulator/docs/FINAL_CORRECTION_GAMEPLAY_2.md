# Final Gameplay Correction Update

## Scope and compatibility

The upgrade catalog contains 22 active upgrades and 73 retired upgrades. All 95 original IDs remain recognized during save normalization. Retired purchases keep their historical levels and purchase timestamps. A schema 1 save receives one-time noncash Career Upgrade credit calculated from the legacy per-level price formula; schema 2 saves do not repeat the conversion. The calculation estimates historical spending when transaction amounts are absent. It does not award wallet cash.

## Active upgrade verification

The following values show level 0 to level 1. Dynamic employee totals also depend on training and policies. Source wiring is identified; entries are not marked gameplay verified solely from a selector.

| ID | Actual effect | Consumer or authority | Before → after | Verification status |
| --- | --- | --- | --- | --- |
| case-opening.batch-controls | opening.batchCapacity | CaseOpenControls + getCareerMultiOpenBatch | 10 → 15 cases | Source consumer wired; runtime journey pending |
| case-opening.operator-batching | business.caseOperatorBatch | data/gameReducer.ts | 0 → +1  automated case per batch (upgrade contribution) | Source consumer wired; runtime journey pending |
| case-opening.capacity-brake | business.caseCapacityReserve | data/gameReducer.ts | 0 → +2  monitored reserve slots (upgrade contribution) | Source consumer wired; runtime journey pending |
| trading.scout-watchlists | business.scoutWatchlists | data/gameReducer.ts | 0 → +1  watchlist (upgrade contribution) | Source consumer wired; runtime journey pending |
| trading.scout-coverage | business.scoutCandidates | data/gameReducer.ts | 0 → +10  candidates per scan (upgrade contribution) | Source consumer wired; runtime journey pending |
| trading.listing-capacity | business.salesListingCapacity | data/gameReducer.ts | 0 → +3  active listings (upgrade contribution) | Source consumer wired; runtime journey pending |
| trading.fee-desk | trading.sellerFeeDiscount | data/gameReducer.ts | 5.0% → 4.5% seller fee | Source consumer wired; runtime journey pending |
| collecting.storage-cases | inventory.capacity | utils/inventoryCapacity.ts | 0 → +50  inventory slots (upgrade contribution) | Source consumer wired; runtime journey pending |
| collecting.trophy-expansion | collecting.trophySlots | utils/trophyRoom.ts | 12 → 13 slots | Source consumer wired; runtime journey pending |
| trade-ups.specialist-throughput | business.tradeUpContracts | data/gameReducer.ts | 0 → +1  ordinary contract per shift (upgrade contribution) | Source consumer wired; runtime journey pending |
| trade-ups.candidate-scanning | business.tradeUpCandidates | data/gameReducer.ts | 0 → +10  candidate inputs (upgrade contribution) | Source consumer wired; runtime journey pending |
| trade-ups.safe-execution | business.tradeUpApprovalThreshold | data/gameReducer.ts | 0 → +100  automatic value ceiling (upgrade contribution) | Source consumer wired; runtime journey pending |
| business.operating-desk | business.operatingCapacity | data/gameReducer.ts | 0 → +1  active employee (upgrade contribution) | Source consumer wired; runtime journey pending |
| business.training-plans | business.trainingDiscount | data/gameReducer.ts | 0 → +0.03  lower training cost (upgrade contribution) | Source consumer wired; runtime journey pending |
| business.scheduler | business.intervalReduction | data/gameReducer.ts | 0 → +0.03  faster operations (upgrade contribution) | Source consumer wired; runtime journey pending |
| business.operation-batching | business.schedulerOperations | data/gameReducer.ts | 0 → +1  operation per pass (upgrade contribution) | Source consumer wired; runtime journey pending |
| business.warehouse-racks | inventory.capacity | utils/inventoryCapacity.ts | 0 → +100  inventory slots (upgrade contribution) | Source consumer wired; runtime journey pending |
| business.listing-infrastructure | business.salesListingCapacity | data/gameReducer.ts | 0 → +2  active listings (upgrade contribution) | Source consumer wired; runtime journey pending |
| business.overhead-controls | business.payrollDiscount | data/gameReducer.ts | 0 → +0.02  lower payroll (upgrade contribution) | Source consumer wired; runtime journey pending |
| business.scout-network | business.scoutCandidates | data/gameReducer.ts | 0 → +8  candidates per scan (upgrade contribution) | Source consumer wired; runtime journey pending |
| business.contract-lab | business.tradeUpCandidates | data/gameReducer.ts | 0 → +8  candidate inputs (upgrade contribution) | Source consumer wired; runtime journey pending |
| business.junior-desk | business.juniorCandidates | data/gameReducer.ts | 0 → +6  candidate offers (upgrade contribution) | Source consumer wired; runtime journey pending |

## Upgrade compatibility table

| Original ID | Status | Effect or conversion | Gameplay authority |
| --- | --- | --- | --- |
| case-opening.presentation-drive | Retired | Historical level retained; noncash credit | None |
| case-opening.batch-controls | Active | opening.batchCapacity | Manual opening quantity selector |
| case-opening.repeat-presets | Retired | Historical level retained; noncash credit | None |
| case-opening.favorite-presets | Retired | Historical level retained; noncash credit | None |
| case-opening.queue-planner | Retired | Historical level retained; noncash credit | None |
| case-opening.ev-basics | Retired | Historical level retained; noncash credit | None |
| case-opening.probability-table | Retired | Historical level retained; noncash credit | None |
| case-opening.cost-planner | Retired | Historical level retained; noncash credit | None |
| case-opening.loss-bands | Retired | Historical level retained; noncash credit | None |
| case-opening.price-history | Retired | Historical level retained; noncash credit | None |
| case-opening.drop-journal | Retired | Historical level retained; noncash credit | None |
| case-opening.missing-highlights | Retired | Historical level retained; noncash credit | None |
| case-opening.duplicate-forecast | Retired | Historical level retained; noncash credit | None |
| case-opening.operator-batching | Active | business.caseOperatorBatch | Case Operator scheduler |
| case-opening.operator-budget-profiles | Retired | Historical level retained; noncash credit | None |
| case-opening.stop-loss-controls | Retired | Historical level retained; noncash credit | None |
| case-opening.capacity-brake | Active | business.caseCapacityReserve | Case Operator scheduler |
| case-opening.session-audit | Retired | Historical level retained; noncash credit | None |
| trading.price-confidence | Retired | Historical level retained; noncash credit | None |
| trading.spread-view | Retired | Historical level retained; noncash credit | None |
| trading.liquidity-analysis | Retired | Historical level retained; noncash credit | None |
| trading.trend-context | Retired | Historical level retained; noncash credit | None |
| trading.pattern-research | Retired | Historical level retained; noncash credit | None |
| trading.float-comparison | Retired | Historical level retained; noncash credit | None |
| trading.saved-searches | Retired | Historical level retained; noncash credit | None |
| trading.filter-presets | Retired | Historical level retained; noncash credit | None |
| trading.scout-watchlists | Active | business.scoutWatchlists | Market Scout watchlist validation |
| trading.scout-coverage | Active | business.scoutCandidates | Market Scout scheduler |
| trading.deal-indicators | Retired | Historical level retained; noncash credit | None |
| trading.listing-history | Retired | Historical level retained; noncash credit | None |
| trading.listing-capacity | Active | business.salesListingCapacity | Sales Assistant listing validation |
| trading.fee-desk | Active | trading.sellerFeeDiscount | Marketplace player-sale settlement |
| trading.price-presets | Retired | Historical level retained; noncash credit | None |
| trading.expiry-management | Retired | Historical level retained; noncash credit | None |
| trading.seller-reputation | Retired | Historical level retained; noncash credit | None |
| trading.patience-estimate | Retired | Historical level retained; noncash credit | None |
| trading.offer-range | Retired | Historical level retained; noncash credit | None |
| trading.counter-history | Retired | Historical level retained; noncash credit | None |
| trading.inventory-bridge | Retired | Historical level retained; noncash credit | None |
| trading.research-terminal | Retired | Historical level retained; noncash credit | None |
| collecting.missing-filter | Retired | Historical level retained; noncash credit | None |
| collecting.wear-analysis | Retired | Historical level retained; noncash credit | None |
| collecting.pattern-classification | Retired | Historical level retained; noncash credit | None |
| collecting.discovery-journal | Retired | Historical level retained; noncash credit | None |
| collecting.duplicate-guard | Retired | Historical level retained; noncash credit | None |
| collecting.folders | Retired | Historical level retained; noncash credit | None |
| collecting.labels | Retired | Historical level retained; noncash credit | None |
| collecting.reservation-tools | Retired | Historical level retained; noncash credit | None |
| collecting.priority-lists | Retired | Historical level retained; noncash credit | None |
| collecting.storage-cases | Active | inventory.capacity | Inventory capacity calculation |
| collecting.trophy-expansion | Active | collecting.trophySlots | Trophy Room slot calculation |
| collecting.display-templates | Retired | Historical level retained; noncash credit | None |
| collecting.exhibitions | Retired | Historical level retained; noncash credit | None |
| collecting.achievement-display | Retired | Historical level retained; noncash credit | None |
| collecting.reputation | Retired | Historical level retained; noncash credit | None |
| collecting.legacy-catalog | Retired | Historical level retained; noncash credit | None |
| trade-ups.expected-value | Retired | Historical level retained; noncash credit | None |
| trade-ups.opportunity-cost | Retired | Historical level retained; noncash credit | None |
| trade-ups.outcome-distribution | Retired | Historical level retained; noncash credit | None |
| trade-ups.probability-breakdown | Retired | Historical level retained; noncash credit | None |
| trade-ups.float-mapping | Retired | Historical level retained; noncash credit | None |
| trade-ups.roi-analysis | Retired | Historical level retained; noncash credit | None |
| trade-ups.worst-case | Retired | Historical level retained; noncash credit | None |
| trade-ups.saved-templates | Retired | Historical level retained; noncash credit | None |
| trade-ups.collection-search | Retired | Historical level retained; noncash credit | None |
| trade-ups.inventory-filters | Retired | Historical level retained; noncash credit | None |
| trade-ups.contract-comparison | Retired | Historical level retained; noncash credit | None |
| trade-ups.input-optimizer | Retired | Historical level retained; noncash credit | None |
| trade-ups.risk-presets | Retired | Historical level retained; noncash credit | None |
| trade-ups.specialist-throughput | Active | business.tradeUpContracts | Trade-Up Specialist scheduler |
| trade-ups.candidate-scanning | Active | business.tradeUpCandidates | Trade-Up Specialist scheduler |
| trade-ups.budget-controls | Retired | Historical level retained; noncash credit | None |
| trade-ups.safe-execution | Active | business.tradeUpApprovalThreshold | Trade-Up Specialist approval threshold |
| trade-ups.five-covert-research | Retired | Historical level retained; noncash credit | None |
| business.operating-desk | Active | business.operatingCapacity | Business operating-capacity validation |
| business.training-plans | Active | business.trainingDiscount | Employee training price |
| business.schedule-profiles | Retired | Historical level retained; noncash credit | None |
| business.budget-policies | Retired | Historical level retained; noncash credit | None |
| business.shift-planning | Retired | Historical level retained; noncash credit | None |
| business.scheduler | Active | business.intervalReduction | Online and offline Business scheduler |
| business.operation-batching | Active | business.schedulerOperations | Business scheduler operation cap |
| business.pause-policies | Retired | Historical level retained; noncash credit | None |
| business.warehouse-racks | Active | inventory.capacity | Inventory capacity calculation |
| business.listing-infrastructure | Active | business.salesListingCapacity | Sales Assistant listing validation |
| business.operations-reporting | Retired | Historical level retained; noncash credit | None |
| business.expense-analysis | Retired | Historical level retained; noncash credit | None |
| business.roi-reporting | Retired | Historical level retained; noncash credit | None |
| business.cashflow-projection | Retired | Historical level retained; noncash credit | None |
| business.overhead-controls | Active | business.payrollDiscount | Employee payroll settlement |
| business.case-operator-desk | Retired | Historical level retained; noncash credit | None |
| business.sales-workflow | Retired | Historical level retained; noncash credit | None |
| business.scout-network | Active | business.scoutCandidates | Market Scout scheduler |
| business.contract-lab | Active | business.tradeUpCandidates | Trade-Up Specialist scheduler |
| business.junior-desk | Active | business.juniorCandidates | Junior Trader scheduler |
| business.executive-suite | Retired | Historical level retained; noncash credit | None |

## Gameplay changes

- Notifications: compact header bell, read state separate from outstanding actions, individual dismissal and Dismiss All.
- Auto-Sell: dedicated route, shared rule editor and evaluator, preview, protected-item explanation, and recent recorded transactions.
- Trading: Price Checker terminology, concise valuation example, and CSWEAR distinction.
- Career: Quick Opening retired; skip preference and small-batch skipping are free. Manual batch limits include 15 and 25.
- Events: Knife & Glove Price Boost changes prices up to 15% over two days and no longer changes opening odds.
- Statistics: This Session baseline starts when the game loads, so navigating away from Statistics does not reset it. A full reload starts a new session.

## Verification

- TypeScript: passed.
- ESLint: passed.
- Unit tests: 597 passed across 105 files; focused statistics and notification tests were rerun after final edits.
- Production build and PWA verification: passed, including 2,134 image assets.
- Normal `verify:release` gate: passed.
- Browser: new notification bell and Auto-Sell checks passed at 1366×768; ten-case results, inspection, desktop menus, Work boards, tutorial sale confirmation, bulk listing escrow, Buy Now, and buy-order partial fill/cancellation passed in focused Playwright runs. The tutorial sale check initially found an overlap; the fallback tutorial panel placement was fixed and its focused rerun passed.

## Known limitations

- Historical upgrade purchase transactions are not individually stored, so conversion uses the documented legacy cost formula.
- Recent Auto-Sales total covers the ten recorded transactions shown, not lifetime sales.
- The 22 retained upgrade effects have identified downstream consumers, but this pass did not execute a separate gameplay journey for each upgrade. Their table entries remain marked pending rather than claimed as fully verified.
- Session counters start when the app loads. A full reload starts a new session; previous session activity is not reconstructed.
