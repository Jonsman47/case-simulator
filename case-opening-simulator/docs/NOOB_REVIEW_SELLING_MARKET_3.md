# Selling, Auto-Sell, Market and opening results — Prompt 3

## Existing behavior before changes

See `NOOB_REVIEW_SELLING_AUDIT_3.md`. The reducer's `sellItem`, `sellItems`, `getAutomationSaleValue`, `openCase`, `listItemOnMarket` and `completePlayerMarketSale` remain the transaction authorities. Instant sales have no seller fee; CSWEAR settlement uses a 5% fee reduced by Career Fee Desk, floored at 2.5%.

## Result selection and bulk sale

Single and batch openings now both end at the existing result modal. Every committed instance has a separate checkbox and Inspect action. The selection uses `instanceId`, matches current inventory, and excludes locked, favorited and resale-held items from Select All. Already auto-sold or manually sold results remain visible as history but cannot be selected as owned items. The quote comes from `GameProvider.getSelectedItemsValue`; confirmation dispatches the existing `SELL_ITEMS` reducer action with an expected total. The reducer rejects a changed quote without removing items or crediting cash. Success reporting reads new committed per-item transactions, so it can state the actual amount and partial result. Reload recovery still uses the saved opening session and `lastOpenedItems`; it cannot recreate sold inventory.

Inventory now exposes Select All Visible over the filtered list. The existing selected-ID set survives sorting and filtering, and the same reducer bulk command handles the sale. Locked and 24-hour resale-held items are excluded from the quote and left in inventory. The action accepts exact instance IDs; repeating a sale cannot credit an absent item.

## Auto-Sell

Inventory and Cases show the same persisted `settings.autoSellEnabled` state. Inventory embeds the existing rules panel with a dry preview of currently owned items. Old v43 saves without this additive setting normalize to enabled, preserving their prior enabled rules. A new player with no rules sees Auto-Sell Off; adding the first rule keeps it off until the explicit enable confirmation. Turning on existing active rules also requires confirmation. Case opening applies enabled rules only when the global setting is on; Business Case Operator also retains its own `allowAutoSell` gate. No purchase, ordinary inventory view, save load or result-screen render triggers Auto-Sell. The existing `shouldAutoSell` and duplicate candidate functions protect locked and favorited items and honor enabled keep rules. Auto-Sell is an instant sale, never a CSWEAR listing.

New automatic sales now add bounded per-item marketplace transactions marked `source: 'auto-sell'`, using the actual committed sale values and stable opening/item IDs. Recent Auto-Sales reads only these saved transactions and omits a reason because older sales did not record rule identity. Historical missing inventory is never interpreted as an automatic sale. The existing opening event still reports Auto-Sold count and proceeds.

## Prices and CSWEAR

Estimated item value, instant-sale quote, listing ask, seller fee and expected net are distinct in the new result, inspection and listing surfaces. The CSWEAR preview and incoming-offer net use the same fee expression as settlement. A listing moves the exact item into escrow for seven days; cash arrives only on settlement. Market remains price research and links to CSWEAR listing offers. The simulator does not perform real-money trades.

## Transaction and save guarantees

The UI never credits wallet cash or removes inventory directly. Bulk actions use one reducer dispatch. Ownership is checked again at commit; changed totals are rejected. The reducer updates money, per-item transaction history, sale statistics, daily challenge progress and progression unlocks in the same state transition. The economy ledger records the action delta. CSWEAR request IDs remain the existing settlement idempotency authority. The saved schema remains v43; `autoSellEnabled` defaults to the prior behavior when absent, and the optional auto-sale transaction source survives normalization.

## Browser and release verification

- The final complete Chromium Playwright run passed 80/80 journeys on the verified code. The four new Prompt 3 browser journeys cover selective ten-case sale, Auto-Sell discovery, Auto-Sell exact-once reload, and filtered Inventory bulk sale. The existing suite also covers CSWEAR listing review/escrow, single-sale exact-once reload, Prestige recovery, tutorial flow, keyboard/touch help, Light Mode, Large Text, reduced motion and responsive layouts.
- The final release gate passed 102 unit files / 573 tests, ESLint, production build and PWA verification, with 2,134 image assets verified. TypeScript passed separately.
- The final Career full-run and six-playstyle early-game simulation passed (two simulation tests).
- Result screenshots were captured and visually inspected at 1920×1080, 1366×768, 1280×720, 768×1024, 375×812 and 320×568. The two narrowest views keep the selected count and cash total above the action buttons, with the result cards in a separate scroll area. Artifacts: `screenshots/prompt3-results-{1920,1366,1280,768,375,320}.png`.

| Viewport | Screenshot |
| --- | --- |
| 1920×1080 | [Desktop results](screenshots/prompt3-results-1920.png) |
| 1366×768 | [Laptop results](screenshots/prompt3-results-1366.png) |
| 1280×720 | [Compact desktop results](screenshots/prompt3-results-1280.png) |
| 768×1024 | [Tablet results](screenshots/prompt3-results-768.png) |
| 375×812 | [Mobile results](screenshots/prompt3-results-375.png) |
| 320×568 | [Narrow mobile results](screenshots/prompt3-results-320.png) |

## Performance profile

`selling-perf.json` is the raw installed-Chrome development-mode profile at 1366×768. It measures one-item and ten-item roulette, selecting all ten results, 400-item Inventory navigation and selection, a 400-item bulk sale, Auto-Sell after a ten-case opening, and CSWEAR listing creation. In the recorded sample: Select All on ten results took 112 ms; selecting 400 Inventory items took 250 ms; their sale and save took 881 ms; Auto-Sell ten-case opening and save took 1,415 ms; listing creation and save took 1,188 ms. Opening roulette had a 434 ms p95 frame gap in the one-item sample and 50 ms in the ten-item sample. These are development-mode wall timings, include Playwright interaction and save latency, and have no matched pre-change baseline. The 434 ms frame gap and near-second bulk/listing operations are visible performance concerns, not a claimed improvement. The existing virtualized Inventory kept 400 items to 1,020 DOM nodes. No Firefox or physical-device performance measurement was available on this host.

## Known limitations

The result-screen CSWEAR shortcut accepts one selected skin because a multi-listing price review does not exist; the existing single listing form remains authoritative. Auto-Sell history is bounded to the 160 most recent marketplace transactions and cannot reconstruct old sales that had no transaction record. Manual favorite sales remain possible through the existing explicit sale flow; automatic rules continue to protect favorites. No physical-device or Firefox acceptance is claimed. Historical v43 saves without the new transaction `source` field remain readable; historical automatic sales cannot be retroactively identified.
