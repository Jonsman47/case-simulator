# Selling implementation audit (before Prompt 3 edits)

- Case opening commits instances in `openCase` (`src/data/gameReducer.ts`). It may auto-sell according to `shouldAutoSell` and duplicate rules; committed drops are exposed through `lastOpenedItems` and opening UI events.
- Single openings use `CaseOpeningAnimation`; batch openings finish in `BatchOpenSummaryModal`. Neither currently provides direct selling.
- Inventory supports instance-ID bulk selection. It quotes via `GameProvider.getSelectedItemsValue` and executes through `GameProvider.sellItems`.
- The authoritative instant sale reducers are `sellItem` and `sellItems` in `src/data/gameReducer.ts`. Both call `getAutomationSaleValue`, which calls `getInstantSaleQuote` with current market value, progression and collection bonuses. Bulk sales create per-item marketplace transactions, update money and sale statistics, and trigger daily challenge progress. The economy ledger derives entries from committed transactions. There is no instant-sale seller fee.
- Auto-Sell rules live in `Settings` through `AutoSellRulesPanel`; `openCase` applies them before results display. Rules and settings persist in saves. Favorites, locks and trophy assignments are separate instance properties or references.
- CSWEAR listing is handled by `LIST_ITEM_ON_MARKET` and marketplace reducers. It has escrow, buyer offers, settlement and seller fees; it is separate from immediate cash. Market view is price research and links to CSWEAR offers.
- Prestige and save normalization carry inventory, marketplace transactions, auto-sell rules and settings. The opening UI must always match committed inventory by instance ID.
