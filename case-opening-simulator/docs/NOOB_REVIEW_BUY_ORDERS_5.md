# Noob Review Prompt 5: CSWEAR buying and buy orders

## Architecture and prior behavior

The before-change audit is in [BUY_ORDER_PREIMPLEMENTATION_AUDIT.md](BUY_ORDER_PREIMPLEMENTATION_AUDIT.md). CSWEAR's deterministic virtual NPC listings, negotiated overrides, player listing escrow, buyer offers, seller fee, transaction journal, and 24-hour resale hold remain the trading authorities. Market remains price research. The Junior Trader continues to spend its own assigned capital under its existing limits; buy orders use only the player's available wallet.

## Buy Now

The existing CSWEAR skin listing page now offers **Buy Available Skins**. The player chooses a quantity up to ten and a maximum price per skin. The panel counts actual currently displayed eligible listings, sorts them by asking price, and shows the exact total and available cash after purchase. Review identifies each listing's condition, float, pattern, edition, seller and individual price. `BUY_MARKET_LISTINGS` preflights every exact listing and committed item instance ID, price, capacity and wallet balance. It calls the existing `buyMarketListing` authority for each item inside one reducer action. A changed price or unavailable listing rejects the whole purchase and requires another review. The purchase retains the existing marketplace transactions, inventory transfer, collection, statistics and cost basis. A repeat request cannot buy again.

When fewer than the requested quantity are available, the player can buy only those actual listings or open a buy order for the remainder. No item is generated just because the player requested a quantity.

## Standing buy orders

CSWEAR has **Buy Now** and **Buy Orders** tabs. A buy order names a skin, quantity (maximum ten), price ceiling, and optional wear, edition and exact pattern. The confirmation states the full reserve. `PLACE_BUY_ORDER` subtracts that reserve from spendable `state.money` and persists the order in v43 marketplace state. **Available Cash** is the spendable wallet; **Reserved Cash** is the sum of open unfilled obligations; **Total Cash** adds the two. A reservation is an asset transfer, not income or a purchase. The economy ledger's cash delta includes the reserve change so a place or cancel action cannot masquerade as profit.

`TICK_MARKETPLACE` tries at most one matching listing per open order per minute, in creation order, while the game is running. It uses the current deterministic virtual listing catalog and negotiated NPC overrides. An exact pattern, condition, edition and asking price must match. `FILL_BUY_ORDER` resolves the listing again through the current catalog and uses `buyMarketListing` for ownership, item transfer, transaction ID, statistics and ledger. Each fill stores its listing ID, instance ID, transaction ID, actual price and time. The actual price is paid from the reserve, and any difference between ceiling and price returns to Available Cash. The order becomes **Partially Filled** after its first fill and **Completed** after its final fill. The order card shows all purchased instance IDs, average paid price, remaining quantity and reserve. Status notifications use committed fill events.

An order is **not** guaranteed to fill. Matching runs only on online marketplace ticks. Closing the game does not create an offline backlog or instant catch-up purchase. The existing virtual catalog has finite supply and sold listing IDs are removed. A matching order consumes a real listing instance, so competing orders cannot receive the same skin. The matching search is bounded to the current 24-listing page per skin per tick; a rare exact pattern outside that page can wait even if a different virtual listing exists elsewhere. This limit protects tick performance and needs future product review if broader search is desired.

`CANCEL_BUY_ORDER` releases only the still-open reserve, leaves purchased items and transactions intact, and ignores repeated cancellation. There are at most ten active orders, each with at most ten units. The persisted order-history cap is 200; older order cards can leave the UI while the existing marketplace transactions and ledger remain authoritative.

## Existing economy and safety

There is no buyer fee on the existing NPC purchase path. Player CSWEAR listings continue to use the existing seller fee, with a 2.5% floor and Career discount from the 5% base, when a listing sells. No fee is invented for placing or filling an order. Purchased skins use the existing acquisition and 24-hour instant-resale hold logic. They cannot be sold immediately for arbitrage. Auto-Sell and bulk selling keep their existing protection checks. No change was made to case odds, item valuation or NPC employee spending rules.

The reducer checks exact item and listing IDs and current prices. The order and bulk paths use request IDs, sold-listing removal and persisted transactions to prevent replay. The order matcher processes a listing at most once per minute and never runs on `APPLY_OFFLINE_PROGRESS`. Prestige intentionally resets open orders with the current-run marketplace and cash; its recovery proof includes buy-order state, and its ending cash includes reserved cash. The Prestige screen tells the player about the reset. This is safe within a single saved game lineage. Concurrent local browser tabs can still fork an older save because the app's local storage architecture has no global compare-and-swap transaction; server-mediated cross-tab trading would need a separate authority.

Old v43 saves without `buyOrders` normalize to an empty list without changing money. New saves validate order IDs, quantity, amounts, statuses, fills and unique listing IDs. Cloud saves use the same normalized serialization. The schema remains v43 because this is an additive optional marketplace field.

## Player experience and copy

The Buy Orders panel contains the six approved teaching steps, a live reserve preview, active/completed/cancelled filters, search, an itemized order card, cancellation confirmation, and links to inventory and available listings. Help and the glossary explain Buy Now, Buy Orders, partial fills, available cash and reserved cash. Copy requiring product-owner review is recorded in [COPY_REVIEW_REQUIRED.md](COPY_REVIEW_REQUIRED.md).

## Browser evidence and verification

The new browser journeys cover an exact three-listing buy with itemized prices and reload, a five-unit order with one fill and partial cancellation, unavailable quantity, multiple independent orders, the teaching guide, and six responsive widths. Screenshots: [1920 px](screenshots/prompt5/buy-order-1920.png), [1366 px](screenshots/prompt5/buy-order-1366.png), [1280 px](screenshots/prompt5/buy-order-1280.png), [768 px](screenshots/prompt5/buy-order-768.png), [375 px](screenshots/prompt5/buy-order-375.png), [320 px](screenshots/prompt5/buy-order-320.png). The 320 px and 1366 px captures were visually inspected; the test asserts no horizontal overflow and access to Cancel Order at all six widths.

The final release gate passed 591 tests across 105 files, ESLint, TypeScript within the build, production/PWA build, and the 2,134-asset verification. The Career and six-playstyle early-game simulations passed. The focused Buy Order economy simulation passed three scenarios. The expanded full Chromium suite passed all 89 journeys. Browser Firefox is unavailable here.

The established UX benchmark was run against both development and production. In the development sample, CSWEAR route readiness was 791 ms, one-item opening frame p95 451 ms, ten-item frame p95 33 ms, 400-item Inventory navigation 990 ms, bulk sale/save 975 ms and listing creation/save 1,230 ms. In the production sample those were 480, 434, 17, 676, 802 and 1,214 ms respectively. The latest 10-order reducer simulation filled ten listings in 185 ms, with a 51,893-character saved state. These are single local samples, not comparative proof of a statistically significant regression. Against Prompt 4's production samples, the one-item reveal was about 100 ms slower while Inventory was about 24 ms faster; bulk sale and listing creation were within 15 ms of their prior samples. The reveal remains a frame-pacing limitation. Raw measurements are in [development JSON](ux-screenshots/prompt5-dev-measurements.json) and [production JSON](ux-screenshots/prompt5-prod-measurements.json).

## Known limitations

- Marketplace matching is online only. Offline time does not fill orders.
- The bounded 24-listing candidate window can defer otherwise eligible uncommon patterns.
- Bulk Buy Now buys listings for one selected skin. A cross-skin cart and explicit multi-listing picker are not implemented.
- A local multi-tab conflict cannot be made globally atomic without a shared server transaction authority.
- Browser Firefox is unavailable in this environment; Chromium is the browser gate.
