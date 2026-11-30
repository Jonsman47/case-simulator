# Noob review, prompt 1/5: reliability audit

## Issue matrix

| Report | Before and root cause | Change | Regression check |
| --- | --- | --- | --- |
| Tutorial target hard to see | Spotlight reused the special rarity color. Missing targets only showed a recovery sentence. | White outline, dark separation line and cyan glow; exact missing-target text and retry/skip controls. Geometry still tracks the target with `ResizeObserver`, scroll and route changes. | Work walkthrough browser journey and direct in-app browser screenshot. |
| “Show me around” dead | Feature introductions linked to `?guide=1`, but Quests, Collection Book and Market had no walkthrough registered. Quest cards also had only claim or delivery controls. | Added short guides with real page targets. Quest cards now link to the current stage's activity and keep claims separate. | Quest and walkthrough tests plus first-session browser journey. |
| Knife prices reportedly tripled | Knife Weekend triples the special-item **drop weight**, while a separate market event gradually increases knife and glove values by at most 15%. The summary combined those effects ambiguously. | Display now names both modifiers and identifies the current market value of an affected skin. No probability or price formula changed. | Event and market tests; route and layout browser checks. |
| Notification review lacks destination | Toast links for quests led to the general quest page; event notifications had no link. Offer and business badges pointed only to parent pages; item and Trade-Up events had no review action. | Review links now carry quest, achievement, event, inventory-instance and Trade-Up-result IDs. Offer and business notification paths carry exact IDs. Destinations open, scroll to and highlight the exact content; expired targets show the supplied fallback. | Notification selector tests and browser journeys for item, result, offer, employee, alert and approval. |
| Mobile menu can cover destination | Drawer state was keyed only by pathname, which missed query changes and history entries on the same page. | Drawer visibility is tied to the router location key; it closes on selection, Escape and desktop resize. | TopNav tests and mobile navigation/browser-history journey. |
| Quest badge hides its tab | A parent Quests count did not identify Collection Hunts or Completed & Journal. | The corresponding tab now carries its own stable count; claimable quest stages show “Reward Ready” until claimed. | Notification selector tests and claimable-quest browser journey. |
| Trophy slot selection confusing | Selecting a slot silently changed a separate selector far down the page. | Slot opens an owned-instance picker with explicit confirmation. Reducer prevents the same instance from appearing in multiple slots. Existing save assignments remain compatible; missing instances still show a placeholder. | Trophy view and reducer tests; picker and reload browser journey. |

## Player-facing wording

The missing spotlight uses “Can't find this button?”, “The screen may have changed. Try opening the highlighted section again, or skip this step.”, “Try Again” and “Skip Step”. Quest actions use “Go to Activity” and “Find Eligible Items” with the supplied explanations. Trophy selection uses “Choose a Skin to Display”, the supplied non-consuming description, “Cancel”, “Display Skin”, the supplied empty state, and “Skin Added to Trophy Room”. Toast links use “View Details”. Stale quest and event links use “This update is no longer available, but your progress has been saved.”

The requested “Knife Price Boost” 3× price wording is deliberately absent: it would misstate the implemented event. Knife Weekend has a 3× special-item drop-weight modifier and a separate gradual +15% knife/glove market modifier.

## Save compatibility and limits

No save schema change or migration. Trophy assignments continue to reference inventory instance IDs. Existing duplicate-slot assignments are readable; a newly assigned instance is moved out of any previous slot. No inventory, currency, or reward transaction is performed by display selection.

The badge remains state-derived: viewing an offer or approval does not clear it or claim a reward. Resolving the underlying action clears it. Trade-Up result links search the 24 retained entries, including entries older than the eight normally displayed. When a result has rolled out of retention, the exact fallback text appears.

## Browser startup diagnosis

An older Vite `node.exe` from this repository occupied `127.0.0.1:4173` but timed out on HTTP requests. Vite's default behavior silently selected another port, while Playwright kept checking 4173. `Get-NetTCPConnection` identified the stale listener; after verifying its command line pointed at this repository's Vite installation, the process was stopped and a Node bind check confirmed 4173 became available. A separate shell sandbox could not reach the dev server. Running both server and Playwright outside that sandbox on `127.0.0.1:51821` returned HTTP 200 and loaded the app in installed Chrome and the in-app browser. Bundled Playwright Chromium was absent locally, so local runs used the installed Chrome channel. The Playwright config now accepts `PLAYWRIGHT_PORT` and uses `--strictPort`, making a conflict fail immediately rather than testing a different server.

## Verification performed locally

`npm run verify:release` passed zero-warning lint, 100 Vitest files / **566 tests**, TypeScript, production build, asset verification of 2,134 images, and PWA verification. `npm run simulate:career` passed the large deterministic Career and six-playstyle early-game simulations. Installed Chrome and the in-app browser both loaded the live local app. The changed inventory, Trade-Up, offer, employee, mobile navigation and Trophy picker screens were inspected from actual browser screenshots, along with the tutorial spotlight. The focused Prompt 1 browser tests and affected responsive/walkthrough tests passed **12/12** after updating an obsolete spotlight-spacing assertion and a narrow local Chrome text-rasterization tolerance. The final complete Chromium suite passed **74/74**. An additional Playwright run started its own Vite server on the now-free default port and passed, confirming server readiness without the external-server workaround. GitHub [CI run 46319169911](https://github.com/Jonsman47/case-simulator/actions/runs/46319169911) passed for implementation commit `23232d2`.
