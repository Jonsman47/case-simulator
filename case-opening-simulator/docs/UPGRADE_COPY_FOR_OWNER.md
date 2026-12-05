# Upgrade copy for owner — source-trace draft

The exact current descriptions below are transcribed from the source. “Actual effect” is deliberately marked unverified until before/after gameplay checks are complete. Do not use this as final copy.

## case-opening.presentation-drive

Upgrade ID:
case-opening.presentation-drive

Current name:
Quick Opening

Current description:
Spend less time repeating opening animations.

Actual effect:
Gameplay effect not yet verified. Configured opening.animationSpeed: 0.1 faster presentation per level. Candidate consumer: Case-opening controls and animation duration. Code references: src/career/careerUpgrades.ts:415, src/views/CaseSelectionView.tsx:543.

Level-by-level values:
L1: 0.1 faster presentation; L2: 0.2 faster presentation; L3: 0.3 faster presentation

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what opening.animationSpeed changes, which activity it affects, and how levels 1, 2, 3 differ.

## case-opening.batch-controls

Upgrade ID:
case-opening.batch-controls

Current name:
Batch Controls

Current description:
Raises the manual multi-open ceiling in measured steps.

Actual effect:
Gameplay effect not yet verified. Configured opening.batchCapacity: 5 cases per batch per level. Candidate consumer: Manual opening quantity selector. Code references: src/career/careerUpgrades.ts:411.

Level-by-level values:
L1: 5 cases per batch; L2: 10 cases per batch; L3: 15 cases per batch; L4: 20 cases per batch

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what opening.batchCapacity changes, which activity it affects, and how levels 1, 2, 3, 4 differ.

## case-opening.repeat-presets

Upgrade ID:
case-opening.repeat-presets

Current name:
Repeat Presets

Current description:
Unlocks reusable quantity and stop-budget presets on the Career research panel.

Actual effect:
No gameplay consumer found by source trace. Configured promise: opening.repeatPresets, 1 repeat presets per level.

Level-by-level values:
L1: 1 repeat presets; L2: 2 repeat presets; L3: 3 repeat presets

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.favorite-presets

Upgrade ID:
case-opening.favorite-presets

Current name:
Case Favorite Sets

Current description:
Adds organized favorite-case sets for collection-focused opening plans.

Actual effect:
No gameplay consumer found by source trace. Configured promise: opening.favoriteSets, 1 favorite sets per level.

Level-by-level values:
L1: 1 favorite sets; L2: 2 favorite sets; L3: 3 favorite sets

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.queue-planner

Upgrade ID:
case-opening.queue-planner

Current name:
Queue Planner

Current description:
Adds non-automatic queue planning slots with explicit projected cost.

Actual effect:
No gameplay consumer found by source trace. Configured promise: opening.queueSlots, 2 queue slots per level.

Level-by-level values:
L1: 2 queue slots; L2: 4 queue slots; L3: 6 queue slots

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.ev-basics

Upgrade ID:
case-opening.ev-basics

Current name:
Case EV Basics

Current description:
Unlocks expected-value and expected-loss summaries from known drop tables.

Actual effect:
No gameplay consumer found by source trace. Configured promise: opening.evBasics, 1 research tool per level.

Level-by-level values:
L1: 1 research tool

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.probability-table

Upgrade ID:
case-opening.probability-table

Current name:
Probability Table

Current description:
Unlocks normalized rarity and item probability detail; it never predicts a future drop.

Actual effect:
No gameplay consumer found by source trace. Configured promise: opening.probabilityTable, 1 probability report per level.

Level-by-level values:
L1: 1 probability report

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.cost-planner

Upgrade ID:
case-opening.cost-planner

Current name:
Cost Planner

Current description:
Adds session budget projections for planned opening quantities.

Actual effect:
No gameplay consumer found by source trace. Configured promise: opening.costPlanner, 1 planning tier per level.

Level-by-level values:
L1: 1 planning tier; L2: 2 planning tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.loss-bands

Upgrade ID:
case-opening.loss-bands

Current name:
Loss Bands

Current description:
Shows conservative loss ranges around case EV rather than a misleading single outcome.

Actual effect:
No gameplay consumer found by source trace. Configured promise: opening.lossBands, 1 risk report per level.

Level-by-level values:
L1: 1 risk report

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.price-history

Upgrade ID:
case-opening.price-history

Current name:
Case Price History

Current description:
Unlocks recorded case-cost trend context for budgeting decisions.

Actual effect:
No gameplay consumer found by source trace. Configured promise: opening.priceHistory, 7 days of context per level.

Level-by-level values:
L1: 7 days of context; L2: 14 days of context; L3: 21 days of context

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.drop-journal

Upgrade ID:
case-opening.drop-journal

Current name:
Drop Journal

Current description:
Adds detailed per-case discovery tracking to opening research.

Actual effect:
No gameplay consumer found by source trace. Configured promise: opening.dropJournal, 1 drop journal per level.

Level-by-level values:
L1: 1 drop journal

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.missing-highlights

Upgrade ID:
case-opening.missing-highlights

Current name:
Missing-Skin Highlights

Current description:
Marks collection gaps in case research without affecting results.

Actual effect:
No gameplay consumer found by source trace. Configured promise: opening.missingHighlights, 1 gap overlay per level.

Level-by-level values:
L1: 1 gap overlay

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.duplicate-forecast

Upgrade ID:
case-opening.duplicate-forecast

Current name:
Duplicate Forecast

Current description:
Estimates duplicate exposure for a planned case session from owned discoveries.

Actual effect:
No gameplay consumer found by source trace. Configured promise: opening.duplicateForecast, 1 forecast tier per level.

Level-by-level values:
L1: 1 forecast tier; L2: 2 forecast tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.operator-batching

Upgrade ID:
case-opening.operator-batching

Current name:
Operator Batching

Current description:
Allows your Case Operator to open more cases in each automatic batch. This does not change how many cases you can open manually.

Actual effect:
Gameplay effect not yet verified. Configured business.caseOperatorBatch: 1 automated case per batch per level. Candidate consumer: Case Operator scheduler. Code references: src/career/careerUpgrades.ts:439.

Level-by-level values:
L1: 1 automated case per batch; L2: 2 automated case per batch; L3: 3 automated case per batch

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.caseOperatorBatch changes, which activity it affects, and how levels 1, 2, 3 differ.

## case-opening.operator-budget-profiles

Upgrade ID:
case-opening.operator-budget-profiles

Current name:
Operator Budget Profiles

Current description:
Adds explicit operating-budget profile slots for the Case Operator.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.caseBudgetProfiles, 1 budget profiles per level.

Level-by-level values:
L1: 1 budget profiles; L2: 2 budget profiles; L3: 3 budget profiles

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.stop-loss-controls

Upgrade ID:
case-opening.stop-loss-controls

Current name:
Stop-Loss Controls

Current description:
Improves the number and clarity of visible Case Operator safety thresholds.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.caseStopControls, 1 safety controls per level.

Level-by-level values:
L1: 1 safety controls; L2: 2 safety controls

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## case-opening.capacity-brake

Upgrade ID:
case-opening.capacity-brake

Current name:
Capacity Brake

Current description:
Increases the inventory reserve the operator can actively monitor before pausing.

Actual effect:
Gameplay effect not yet verified. Configured business.caseCapacityReserve: 2 monitored reserve slots per level. Candidate consumer: Case Operator scheduler. Code references: src/data/gameReducer.ts:2227, src/views/Business.tsx:244.

Level-by-level values:
L1: 2 monitored reserve slots; L2: 4 monitored reserve slots; L3: 6 monitored reserve slots

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.caseCapacityReserve changes, which activity it affects, and how levels 1, 2, 3 differ.

## case-opening.session-audit

Upgrade ID:
case-opening.session-audit

Current name:
Session Audit

Current description:
Unlocks a complete spend, return, discovery and duplicate session summary.

Actual effect:
No gameplay consumer found by source trace. Configured promise: opening.sessionAudit, 1 audit report per level.

Level-by-level values:
L1: 1 audit report

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.price-confidence

Upgrade ID:
trading.price-confidence

Current name:
Price Confidence

Current description:
Reveals whether a valuation is market-grounded, listing-based, or estimated.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.priceConfidence, 1 confidence view per level.

Level-by-level values:
L1: 1 confidence view

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.spread-view

Upgrade ID:
trading.spread-view

Current name:
Spread View

Current description:
Shows the gap between instant liquidity and estimated market value.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.spreadView, 1 spread view per level.

Level-by-level values:
L1: 1 spread view

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.liquidity-analysis

Upgrade ID:
trading.liquidity-analysis

Current name:
Liquidity Analysis

Current description:
Adds supply-aware liquidity tiers to price research.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.liquidityAnalysis, 1 liquidity tier per level.

Level-by-level values:
L1: 1 liquidity tier; L2: 2 liquidity tier; L3: 3 liquidity tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.trend-context

Upgrade ID:
trading.trend-context

Current name:
Trend Context

Current description:
Extends the visible historical context used for decisions, not future prediction.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.trendDays, 7 days of trend context per level.

Level-by-level values:
L1: 7 days of trend context; L2: 14 days of trend context; L3: 21 days of trend context; L4: 28 days of trend context

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.pattern-research

Upgrade ID:
trading.pattern-research

Current name:
Pattern Research

Current description:
Unlocks finish-specific Pattern evidence and confidence detail.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.patternResearch, 1 Pattern research tier per level.

Level-by-level values:
L1: 1 Pattern research tier; L2: 2 Pattern research tier; L3: 3 Pattern research tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.float-comparison

Upgrade ID:
trading.float-comparison

Current name:
Float Comparison

Current description:
Adds float-aware comparisons within valid wear ranges.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.floatComparison, 1 float comparison tier per level.

Level-by-level values:
L1: 1 float comparison tier; L2: 2 float comparison tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.saved-searches

Upgrade ID:
trading.saved-searches

Current name:
Saved Searches

Current description:
Adds reusable CSWEAR research search slots.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.savedSearches, 2 saved searches per level.

Level-by-level values:
L1: 2 saved searches; L2: 4 saved searches; L3: 6 saved searches; L4: 8 saved searches

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.filter-presets

Upgrade ID:
trading.filter-presets

Current name:
Filter Presets

Current description:
Adds named filter combinations for repeated market research.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.filterPresets, 1 filter presets per level.

Level-by-level values:
L1: 1 filter presets; L2: 2 filter presets; L3: 3 filter presets; L4: 4 filter presets

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.scout-watchlists

Upgrade ID:
trading.scout-watchlists

Current name:
Scout Watchlists

Current description:
Raises the live Market Scout watchlist limit.

Actual effect:
Gameplay effect not yet verified. Configured business.scoutWatchlists: 1 watchlist per level. Candidate consumer: Market Scout watchlist validation. Code references: src/career/careerUpgrades.ts:443.

Level-by-level values:
L1: 1 watchlist; L2: 2 watchlist; L3: 3 watchlist; L4: 4 watchlist; L5: 5 watchlist

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.scoutWatchlists changes, which activity it affects, and how levels 1, 2, 3, 4, 5 differ.

## trading.scout-coverage

Upgrade ID:
trading.scout-coverage

Current name:
Scout Coverage

Current description:
Raises the bounded candidate sample inspected during a Scout operation.

Actual effect:
Gameplay effect not yet verified. Configured business.scoutCandidates: 10 candidates per scan per level. Candidate consumer: Market Scout scheduler. Code references: src/career/careerUpgrades.ts:447.

Level-by-level values:
L1: 10 candidates per scan; L2: 20 candidates per scan; L3: 30 candidates per scan; L4: 40 candidates per scan; L5: 50 candidates per scan

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.scoutCandidates changes, which activity it affects, and how levels 1, 2, 3, 4, 5 differ.

## trading.deal-indicators

Upgrade ID:
trading.deal-indicators

Current name:
Credible Deal Indicators

Current description:
Unlocks discount indicators only when valuation confidence is sufficient.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.dealIndicators, 1 confidence tier per level.

Level-by-level values:
L1: 1 confidence tier; L2: 2 confidence tier; L3: 3 confidence tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.listing-history

Upgrade ID:
trading.listing-history

Current name:
Listing History

Current description:
Adds bounded listing-history context to manual comparisons.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.listingHistoryDays, 7 days of listing context per level.

Level-by-level values:
L1: 7 days of listing context; L2: 14 days of listing context; L3: 21 days of listing context; L4: 28 days of listing context

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.listing-capacity

Upgrade ID:
trading.listing-capacity

Current name:
Listing Capacity

Current description:
Raises the Sales Assistant active ordinary-listing ceiling.

Actual effect:
Gameplay effect not yet verified. Configured business.salesListingCapacity: 3 active listings per level. Candidate consumer: Sales Assistant listing validation. Code references: src/career/careerUpgrades.ts:451.

Level-by-level values:
L1: 3 active listings; L2: 6 active listings; L3: 9 active listings; L4: 12 active listings; L5: 15 active listings

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.salesListingCapacity changes, which activity it affects, and how levels 1, 2, 3, 4, 5 differ.

## trading.fee-desk

Upgrade ID:
trading.fee-desk

Current name:
Fee Desk

Current description:
Reduces simulated CSWEAR seller fees within a strict safe cap.

Actual effect:
Gameplay effect not yet verified. Configured trading.sellerFeeDiscount: 0.005 lower seller fee per level. Candidate consumer: Marketplace player-sale settlement. Code references: src/career/careerUpgrades.ts:463.

Level-by-level values:
L1: 0.005 lower seller fee; L2: 0.01 lower seller fee; L3: 0.015 lower seller fee; L4: 0.02 lower seller fee; L5: 0.025 lower seller fee

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what trading.sellerFeeDiscount changes, which activity it affects, and how levels 1, 2, 3, 4, 5 differ.

## trading.price-presets

Upgrade ID:
trading.price-presets

Current name:
Pricing Presets

Current description:
Adds fair-value-relative manual listing presets.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.pricePresets, 1 pricing presets per level.

Level-by-level values:
L1: 1 pricing presets; L2: 2 pricing presets; L3: 3 pricing presets; L4: 4 pricing presets

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.expiry-management

Upgrade ID:
trading.expiry-management

Current name:
Expiry Management

Current description:
Adds bounded Sales Assistant expiry and relist policy tiers.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.expiryPolicies, 1 expiry policy tier per level.

Level-by-level values:
L1: 1 expiry policy tier; L2: 2 expiry policy tier; L3: 3 expiry policy tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.seller-reputation

Upgrade ID:
trading.seller-reputation

Current name:
Seller Reputation

Current description:
Reveals the simulated seller reputation signal.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.sellerReputation, 1 reputation view per level.

Level-by-level values:
L1: 1 reputation view

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.patience-estimate

Upgrade ID:
trading.patience-estimate

Current name:
Patience Estimate

Current description:
Adds a conservative seller-patience band without revealing the reservation price.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.patienceEstimate, 1 patience precision tier per level.

Level-by-level values:
L1: 1 patience precision tier; L2: 2 patience precision tier; L3: 3 patience precision tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.offer-range

Upgrade ID:
trading.offer-range

Current name:
Offer Range Research

Current description:
Shows a non-binding manual offer range; negotiation still requires player action.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.offerRange, 1 offer analysis tier per level.

Level-by-level values:
L1: 1 offer analysis tier; L2: 2 offer analysis tier; L3: 3 offer analysis tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.counter-history

Upgrade ID:
trading.counter-history

Current name:
Counteroffer History

Current description:
Expands the bounded negotiation history presented for a seller.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.counterHistory, 2 counteroffers retained per level.

Level-by-level values:
L1: 2 counteroffers retained; L2: 4 counteroffers retained; L3: 6 counteroffers retained

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.inventory-bridge

Upgrade ID:
trading.inventory-bridge

Current name:
Inventory Bridge

Current description:
Unlocks richer inventory-to-market comparison summaries.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.inventoryBridge, 1 inventory bridge per level.

Level-by-level values:
L1: 1 inventory bridge

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trading.research-terminal

Upgrade ID:
trading.research-terminal

Current name:
Research Terminal

Current description:
Combines confidence, spread, liquidity, Pattern and float evidence into one advanced report.

Actual effect:
No gameplay consumer found by source trace. Configured promise: trading.researchTerminal, 1 advanced terminal per level.

Level-by-level values:
L1: 1 advanced terminal

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.missing-filter

Upgrade ID:
collecting.missing-filter

Current name:
Missing-Skin Filter

Current description:
Unlocks focused missing-item research summaries.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.missingFilter, 1 missing filter per level.

Level-by-level values:
L1: 1 missing filter

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.wear-analysis

Upgrade ID:
collecting.wear-analysis

Current name:
Wear Completion Analysis

Current description:
Adds valid-wear completion detail without inventing impossible conditions.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.wearAnalysis, 1 wear analysis tier per level.

Level-by-level values:
L1: 1 wear analysis tier; L2: 2 wear analysis tier; L3: 3 wear analysis tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.pattern-classification

Upgrade ID:
collecting.pattern-classification

Current name:
Pattern Classification

Current description:
Unlocks increasingly detailed supported Pattern-family research.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.patternClassification, 1 Pattern research tier per level.

Level-by-level values:
L1: 1 Pattern research tier; L2: 2 Pattern research tier; L3: 3 Pattern research tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.discovery-journal

Upgrade ID:
collecting.discovery-journal

Current name:
Discovery Journal

Current description:
Adds first-seen and best-item history summaries.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.discoveryJournal, 1 discovery journal per level.

Level-by-level values:
L1: 1 discovery journal

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.duplicate-guard

Upgrade ID:
collecting.duplicate-guard

Current name:
Duplicate Guard

Current description:
Adds protected duplicate-rule profile slots; item protections remain authoritative.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.duplicateProfiles, 1 duplicate profiles per level.

Level-by-level values:
L1: 1 duplicate profiles; L2: 2 duplicate profiles; L3: 3 duplicate profiles; L4: 4 duplicate profiles

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.folders

Upgrade ID:
collecting.folders

Current name:
Collection Folders

Current description:
Adds organization folder capacity for collection planning.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.folders, 2 collection folders per level.

Level-by-level values:
L1: 2 collection folders; L2: 4 collection folders; L3: 6 collection folders; L4: 8 collection folders; L5: 10 collection folders

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.labels

Upgrade ID:
collecting.labels

Current name:
Collection Labels

Current description:
Adds reusable item-label capacity.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.labels, 3 collection labels per level.

Level-by-level values:
L1: 3 collection labels; L2: 6 collection labels; L3: 9 collection labels; L4: 12 collection labels

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.reservation-tools

Upgrade ID:
collecting.reservation-tools

Current name:
Reservation Tools

Current description:
Adds explicit collection reservation policy slots alongside lock and favorite protection.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.reservations, 2 reservation policies per level.

Level-by-level values:
L1: 2 reservation policies; L2: 4 reservation policies; L3: 6 reservation policies; L4: 8 reservation policies

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.priority-lists

Upgrade ID:
collecting.priority-lists

Current name:
Priority Lists

Current description:
Adds ordered collection target lists.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.priorityLists, 1 priority lists per level.

Level-by-level values:
L1: 1 priority lists; L2: 2 priority lists; L3: 3 priority lists; L4: 4 priority lists

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.storage-cases

Upgrade ID:
collecting.storage-cases

Current name:
Storage Cases

Current description:
Adds legitimate inventory storage capacity without deleting over-cap items.

Actual effect:
Gameplay effect not yet verified. Configured inventory.capacity: 50 inventory slots per level. Candidate consumer: Inventory capacity calculation. Code references: src/career/careerUpgrades.test.ts:72, src/career/careerUpgrades.ts:419.

Level-by-level values:
L1: 50 inventory slots; L2: 100 inventory slots; L3: 150 inventory slots; L4: 200 inventory slots; L5: 250 inventory slots

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what inventory.capacity changes, which activity it affects, and how levels 1, 2, 3, 4, 5 differ.

## collecting.trophy-expansion

Upgrade ID:
collecting.trophy-expansion

Current name:
Trophy Expansion

Current description:
Adds additional display capacity for the Trophy Room.

Actual effect:
Gameplay effect not yet verified. Configured collecting.trophySlots: 1 trophy slots per level. Candidate consumer: Trophy Room slot calculation. Code references: src/utils/trophyRoom.ts:32.

Level-by-level values:
L1: 1 trophy slots; L2: 2 trophy slots; L3: 3 trophy slots; L4: 4 trophy slots; L5: 5 trophy slots

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what collecting.trophySlots changes, which activity it affects, and how levels 1, 2, 3, 4, 5 differ.

## collecting.display-templates

Upgrade ID:
collecting.display-templates

Current name:
Display Templates

Current description:
Adds reusable showcase layout templates.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.displayTemplates, 1 display templates per level.

Level-by-level values:
L1: 1 display templates; L2: 2 display templates; L3: 3 display templates; L4: 4 display templates

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.exhibitions

Upgrade ID:
collecting.exhibitions

Current name:
Collection Exhibitions

Current description:
Adds curated exhibition slots for themed collections.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.exhibitions, 1 exhibitions per level.

Level-by-level values:
L1: 1 exhibitions; L2: 2 exhibitions; L3: 3 exhibitions; L4: 4 exhibitions

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.achievement-display

Upgrade ID:
collecting.achievement-display

Current name:
Achievement Display

Current description:
Adds achievement-display capacity to collector summaries.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.achievementDisplays, 2 achievement displays per level.

Level-by-level values:
L1: 2 achievement displays; L2: 4 achievement displays; L3: 6 achievement displays; L4: 8 achievement displays

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.reputation

Upgrade ID:
collecting.reputation

Current name:
Collector Reputation

Current description:
Adds visible milestone tiers driven by genuine discovery activity.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.reputationTier, 1 collector tier per level.

Level-by-level values:
L1: 1 collector tier; L2: 2 collector tier; L3: 3 collector tier; L4: 4 collector tier; L5: 5 collector tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## collecting.legacy-catalog

Upgrade ID:
collecting.legacy-catalog

Current name:
Legacy Catalog Preparation

Current description:
Prepares exportable collection records for the future Legacy Vault without promising protection.

Actual effect:
No gameplay consumer found by source trace. Configured promise: collecting.legacyCatalog, 1 legacy-ready catalog per level.

Level-by-level values:
L1: 1 legacy-ready catalog

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.expected-value

Upgrade ID:
trade-ups.expected-value

Current name:
Expected Output Value

Current description:
Shows honest expected output value from the real outcome distribution.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.expectedValue, 1 EV report per level.

Level-by-level values:
L1: 1 EV report

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.opportunity-cost

Upgrade ID:
trade-ups.opportunity-cost

Current name:
Opportunity Cost

Current description:
Shows the actual consumed item value rather than an artificial discount.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.opportunityCost, 1 cost report per level.

Level-by-level values:
L1: 1 cost report

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.outcome-distribution

Upgrade ID:
trade-ups.outcome-distribution

Current name:
Outcome Distribution

Current description:
Shows weighted output ranges for eligible collections.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.outcomeDistribution, 1 distribution tier per level.

Level-by-level values:
L1: 1 distribution tier; L2: 2 distribution tier; L3: 3 distribution tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.probability-breakdown

Upgrade ID:
trade-ups.probability-breakdown

Current name:
Probability Breakdown

Current description:
Adds per-outcome probability detail.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.probabilityBreakdown, 1 probability tier per level.

Level-by-level values:
L1: 1 probability tier; L2: 2 probability tier; L3: 3 probability tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.float-mapping

Upgrade ID:
trade-ups.float-mapping

Current name:
Float Mapping

Current description:
Visualizes normalized input float mapped into each valid output range.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.floatMapping, 1 float analysis tier per level.

Level-by-level values:
L1: 1 float analysis tier; L2: 2 float analysis tier; L3: 3 float analysis tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.roi-analysis

Upgrade ID:
trade-ups.roi-analysis

Current name:
ROI Analysis

Current description:
Shows expected return relative to actual opportunity cost.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.roiAnalysis, 1 ROI report per level.

Level-by-level values:
L1: 1 ROI report

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.worst-case

Upgrade ID:
trade-ups.worst-case

Current name:
Worst-Case Loss

Current description:
Shows the lowest-valued valid outcome and downside exposure.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.worstCase, 1 downside report per level.

Level-by-level values:
L1: 1 downside report

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.saved-templates

Upgrade ID:
trade-ups.saved-templates

Current name:
Saved Contracts

Current description:
Adds saved contract template slots.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.savedTemplates, 1 contract templates per level.

Level-by-level values:
L1: 1 contract templates; L2: 2 contract templates; L3: 3 contract templates; L4: 4 contract templates; L5: 5 contract templates

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.collection-search

Upgrade ID:
trade-ups.collection-search

Current name:
Collection Search

Current description:
Adds collection-specific candidate-search tiers.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.collectionSearch, 1 collection search tier per level.

Level-by-level values:
L1: 1 collection search tier; L2: 2 collection search tier; L3: 3 collection search tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.inventory-filters

Upgrade ID:
trade-ups.inventory-filters

Current name:
Input Filters

Current description:
Adds saved eligible-input filter slots.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.inputFilters, 2 input filters per level.

Level-by-level values:
L1: 2 input filters; L2: 4 input filters; L3: 6 input filters; L4: 8 input filters

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.contract-comparison

Upgrade ID:
trade-ups.contract-comparison

Current name:
Contract Comparison

Current description:
Adds side-by-side contract comparison capacity.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.comparisonSlots, 1 comparison slots per level.

Level-by-level values:
L1: 1 comparison slots; L2: 2 comparison slots; L3: 3 comparison slots; L4: 4 comparison slots

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.input-optimizer

Upgrade ID:
trade-ups.input-optimizer

Current name:
Input Optimizer

Current description:
Ranks owned eligible inputs by honest cost and float fit; it never creates items.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.inputOptimizer, 1 optimizer tier per level.

Level-by-level values:
L1: 1 optimizer tier; L2: 2 optimizer tier; L3: 3 optimizer tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.risk-presets

Upgrade ID:
trade-ups.risk-presets

Current name:
Risk Presets

Current description:
Adds reusable manual risk-profile slots.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.riskPresets, 1 risk presets per level.

Level-by-level values:
L1: 1 risk presets; L2: 2 risk presets; L3: 3 risk presets; L4: 4 risk presets

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.specialist-throughput

Upgrade ID:
trade-ups.specialist-throughput

Current name:
Specialist Throughput

Current description:
Raises the Trade-Up Specialist ordinary-contract shift ceiling.

Actual effect:
Gameplay effect not yet verified. Configured business.tradeUpContracts: 1 ordinary contract per shift per level. Candidate consumer: Trade-Up Specialist scheduler. Code references: src/career/careerUpgrades.ts:455.

Level-by-level values:
L1: 1 ordinary contract per shift; L2: 2 ordinary contract per shift; L3: 3 ordinary contract per shift; L4: 4 ordinary contract per shift

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.tradeUpContracts changes, which activity it affects, and how levels 1, 2, 3, 4 differ.

## trade-ups.candidate-scanning

Upgrade ID:
trade-ups.candidate-scanning

Current name:
Candidate Scanning

Current description:
Raises the bounded inventory candidates reviewed per operation.

Actual effect:
Gameplay effect not yet verified. Configured business.tradeUpCandidates: 10 candidate inputs per level. Candidate consumer: Trade-Up Specialist scheduler. Code references: src/data/gameReducer.ts:2353.

Level-by-level values:
L1: 10 candidate inputs; L2: 20 candidate inputs; L3: 30 candidate inputs; L4: 40 candidate inputs

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.tradeUpCandidates changes, which activity it affects, and how levels 1, 2, 3, 4 differ.

## trade-ups.budget-controls

Upgrade ID:
trade-ups.budget-controls

Current name:
Contract Budget Controls

Current description:
Adds Specialist budget-policy tiers without bypassing allocated funds.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.tradeUpBudgetPolicies, 1 budget policy tier per level.

Level-by-level values:
L1: 1 budget policy tier; L2: 2 budget policy tier; L3: 3 budget policy tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## trade-ups.safe-execution

Upgrade ID:
trade-ups.safe-execution

Current name:
Safe Auto-Execution

Current description:
Raises the confirmed ordinary-contract value threshold; high-value contracts still pause.

Actual effect:
Gameplay effect not yet verified. Configured business.tradeUpApprovalThreshold: 100 automatic value ceiling per level. Candidate consumer: Trade-Up Specialist approval threshold. Code references: src/career/careerUpgrades.ts:459.

Level-by-level values:
L1: 100 automatic value ceiling; L2: 200 automatic value ceiling; L3: 300 automatic value ceiling

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.tradeUpApprovalThreshold changes, which activity it affects, and how levels 1, 2, 3 differ.

## trade-ups.five-covert-research

Upgrade ID:
trade-ups.five-covert-research

Current name:
Five-Covert Research

Current description:
Unlocks advanced analysis for special five-Covert contracts; execution remains manual.

Actual effect:
No gameplay consumer found by source trace. Configured promise: tradeUps.fiveCovertResearch, 1 five-Covert report per level.

Level-by-level values:
L1: 1 five-Covert report

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## business.operating-desk

Upgrade ID:
business.operating-desk

Current name:
Operating Desk

Current description:
Adds one active employee capacity per level.

Actual effect:
Gameplay effect not yet verified. Configured business.operatingCapacity: 1 active employee per level. Candidate consumer: Business operating-capacity validation. Code references: src/career/careerUpgrades.ts:423.

Level-by-level values:
L1: 1 active employee; L2: 2 active employee; L3: 3 active employee

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.operatingCapacity changes, which activity it affects, and how levels 1, 2, 3 differ.

## business.training-plans

Upgrade ID:
business.training-plans

Current name:
Training Plans

Current description:
Reduces employee training costs within a strict cap.

Actual effect:
Gameplay effect not yet verified. Configured business.trainingDiscount: 0.03 lower training cost per level. Candidate consumer: Employee training price. Code references: src/career/careerUpgrades.ts:427.

Level-by-level values:
L1: 0.03 lower training cost; L2: 0.06 lower training cost; L3: 0.09 lower training cost; L4: 0.12 lower training cost; L5: 0.15 lower training cost

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.trainingDiscount changes, which activity it affects, and how levels 1, 2, 3, 4, 5 differ.

## business.schedule-profiles

Upgrade ID:
business.schedule-profiles

Current name:
Schedule Profiles

Current description:
Adds reusable employee schedule profile capacity.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.scheduleProfiles, 1 schedule profiles per level.

Level-by-level values:
L1: 1 schedule profiles; L2: 2 schedule profiles; L3: 3 schedule profiles; L4: 4 schedule profiles

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## business.budget-policies

Upgrade ID:
business.budget-policies

Current name:
Budget Policies

Current description:
Adds reusable operating-budget policy capacity.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.budgetPolicies, 1 budget policies per level.

Level-by-level values:
L1: 1 budget policies; L2: 2 budget policies; L3: 3 budget policies; L4: 4 budget policies

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## business.shift-planning

Upgrade ID:
business.shift-planning

Current name:
Shift Planning

Current description:
Adds shift-plan tiers shown beside employee operations.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.shiftPlanning, 1 shift-planning tier per level.

Level-by-level values:
L1: 1 shift-planning tier; L2: 2 shift-planning tier; L3: 3 shift-planning tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## business.scheduler

Upgrade ID:
business.scheduler

Current name:
Operations Scheduler

Current description:
Reduces employee operation intervals with a bounded efficiency curve.

Actual effect:
Gameplay effect not yet verified. Configured business.intervalReduction: 0.03 faster operations per level. Candidate consumer: Online and offline Business scheduler. Code references: src/career/careerUpgrades.ts:435.

Level-by-level values:
L1: 0.03 faster operations; L2: 0.06 faster operations; L3: 0.09 faster operations; L4: 0.12 faster operations; L5: 0.15 faster operations

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.intervalReduction changes, which activity it affects, and how levels 1, 2, 3, 4, 5 differ.

## business.operation-batching

Upgrade ID:
business.operation-batching

Current name:
Operation Batching

Current description:
Raises the bounded number of due operations processed per scheduler pass.

Actual effect:
Gameplay effect not yet verified. Configured business.schedulerOperations: 1 operation per pass per level. Candidate consumer: Business scheduler operation cap. Code references: src/data/gameReducer.ts:2419.

Level-by-level values:
L1: 1 operation per pass; L2: 2 operation per pass; L3: 3 operation per pass; L4: 4 operation per pass

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.schedulerOperations changes, which activity it affects, and how levels 1, 2, 3, 4 differ.

## business.pause-policies

Upgrade ID:
business.pause-policies

Current name:
Pause Policies

Current description:
Adds visible automatic pause-policy tiers for budget, capacity and risk.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.pausePolicies, 1 pause policy tier per level.

Level-by-level values:
L1: 1 pause policy tier; L2: 2 pause policy tier; L3: 3 pause policy tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## business.warehouse-racks

Upgrade ID:
business.warehouse-racks

Current name:
Warehouse Racks

Current description:
Adds inventory capacity without removing existing items.

Actual effect:
Gameplay effect not yet verified. Configured inventory.capacity: 100 inventory slots per level. Candidate consumer: Inventory capacity calculation. Code references: src/career/careerUpgrades.test.ts:72, src/career/careerUpgrades.ts:419.

Level-by-level values:
L1: 100 inventory slots; L2: 200 inventory slots; L3: 300 inventory slots; L4: 400 inventory slots; L5: 500 inventory slots

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what inventory.capacity changes, which activity it affects, and how levels 1, 2, 3, 4, 5 differ.

## business.listing-infrastructure

Upgrade ID:
business.listing-infrastructure

Current name:
Listing Infrastructure

Current description:
Raises routine active-listing capacity for the Sales Assistant.

Actual effect:
Gameplay effect not yet verified. Configured business.salesListingCapacity: 2 active listings per level. Candidate consumer: Sales Assistant listing validation. Code references: src/career/careerUpgrades.ts:451.

Level-by-level values:
L1: 2 active listings; L2: 4 active listings; L3: 6 active listings; L4: 8 active listings; L5: 10 active listings

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.salesListingCapacity changes, which activity it affects, and how levels 1, 2, 3, 4, 5 differ.

## business.operations-reporting

Upgrade ID:
business.operations-reporting

Current name:
Operations Reporting

Current description:
Adds increasingly detailed operation and failure summaries.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.reportingTier, 1 reporting tier per level.

Level-by-level values:
L1: 1 reporting tier; L2: 2 reporting tier; L3: 3 reporting tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## business.expense-analysis

Upgrade ID:
business.expense-analysis

Current name:
Expense Analysis

Current description:
Adds payroll and operating-expense breakdown tiers.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.expenseAnalysis, 1 expense-analysis tier per level.

Level-by-level values:
L1: 1 expense-analysis tier; L2: 2 expense-analysis tier; L3: 3 expense-analysis tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## business.roi-reporting

Upgrade ID:
business.roi-reporting

Current name:
Employee ROI

Current description:
Adds realized employee ROI reporting based on ledger-backed results.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.roiReporting, 1 ROI-report tier per level.

Level-by-level values:
L1: 1 ROI-report tier; L2: 2 ROI-report tier; L3: 3 ROI-report tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## business.cashflow-projection

Upgrade ID:
business.cashflow-projection

Current name:
Cash-Flow Projection

Current description:
Adds conservative reserved-capital and wage-runway projections.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.cashflowProjection, 1 projection tier per level.

Level-by-level values:
L1: 1 projection tier; L2: 2 projection tier; L3: 3 projection tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## business.overhead-controls

Upgrade ID:
business.overhead-controls

Current name:
Overhead Controls

Current description:
Reduces payroll overhead modestly without eliminating wages.

Actual effect:
Gameplay effect not yet verified. Configured business.payrollDiscount: 0.02 lower payroll per level. Candidate consumer: Employee payroll settlement. Code references: src/career/careerUpgrades.ts:431.

Level-by-level values:
L1: 0.02 lower payroll; L2: 0.04 lower payroll; L3: 0.06 lower payroll; L4: 0.08 lower payroll; L5: 0.1 lower payroll

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.payrollDiscount changes, which activity it affects, and how levels 1, 2, 3, 4, 5 differ.

## business.case-operator-desk

Upgrade ID:
business.case-operator-desk

Current name:
Case Operator Desk

Current description:
Adds Case Operator policy capacity and monitored controls.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.caseOperatorDesk, 1 operator desk tier per level.

Level-by-level values:
L1: 1 operator desk tier; L2: 2 operator desk tier; L3: 3 operator desk tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## business.sales-workflow

Upgrade ID:
business.sales-workflow

Current name:
Sales Workflow

Current description:
Adds routine Sales Assistant workflow tiers without touching protected items.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.salesWorkflow, 1 sales workflow tier per level.

Level-by-level values:
L1: 1 sales workflow tier; L2: 2 sales workflow tier; L3: 3 sales workflow tier

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.

## business.scout-network

Upgrade ID:
business.scout-network

Current name:
Scout Network

Current description:
Adds bounded Market Scout candidate coverage.

Actual effect:
Gameplay effect not yet verified. Configured business.scoutCandidates: 8 candidates per scan per level. Candidate consumer: Market Scout scheduler. Code references: src/career/careerUpgrades.ts:447.

Level-by-level values:
L1: 8 candidates per scan; L2: 16 candidates per scan; L3: 24 candidates per scan; L4: 32 candidates per scan

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.scoutCandidates changes, which activity it affects, and how levels 1, 2, 3, 4 differ.

## business.contract-lab

Upgrade ID:
business.contract-lab

Current name:
Contract Lab

Current description:
Adds Trade-Up Specialist candidate analysis capacity.

Actual effect:
Gameplay effect not yet verified. Configured business.tradeUpCandidates: 8 candidate inputs per level. Candidate consumer: Trade-Up Specialist scheduler. Code references: src/data/gameReducer.ts:2353.

Level-by-level values:
L1: 8 candidate inputs; L2: 16 candidate inputs; L3: 24 candidate inputs; L4: 32 candidate inputs

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.tradeUpCandidates changes, which activity it affects, and how levels 1, 2, 3, 4 differ.

## business.junior-desk

Upgrade ID:
business.junior-desk

Current name:
Junior Trader Desk

Current description:
Raises bounded ordinary-offer research per operation; high-value items remain blocked.

Actual effect:
Gameplay effect not yet verified. Configured business.juniorCandidates: 6 candidate offers per level. Candidate consumer: Junior Trader scheduler. Code references: src/data/gameReducer.ts:2386, src/views/Business.tsx:251.

Level-by-level values:
L1: 6 candidate offers; L2: 12 candidate offers; L3: 18 candidate offers; L4: 24 candidate offers

Player-visible feature:
Not verified in live UI.

Problem:
Effect, discoverability, and copy accuracy need individual gameplay verification.

Required explanation:
Only after verification: what business.juniorCandidates changes, which activity it affects, and how levels 1, 2, 3, 4 differ.

## business.executive-suite

Upgrade ID:
business.executive-suite

Current name:
Executive Suite

Current description:
Unlocks the unified high-level business report after mastering core infrastructure.

Actual effect:
No gameplay consumer found by source trace. Configured promise: business.executiveReport, 1 executive report per level.

Level-by-level values:
L1: 1 executive report

Player-visible feature:
No feature implementation found outside the generic Career display.

Problem:
The description promises an effect with no identified gameplay consumer.

Required explanation:
Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.
