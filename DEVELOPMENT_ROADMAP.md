# CS2 Case Opening Simulator — Six-Stage Development Roadmap

## Noob Review Prompt 5 of 5

Status: **LOCAL RELEASE AND BROWSER VERIFICATION PASSED; CI IN PROGRESS**

- Add coordinated purchases of actual CSWEAR listings with exact item IDs, per-listing prices, a single review and replay protection.
- Add up to ten active saved Buy Orders, cash reservation, online partial fills, exact pattern/condition/edition matching, itemized history and cancellation refunds.
- Preserve the existing sale economy, marketplace transaction authority, employee budgets, Prestige reset behavior and v43 old-save compatibility.
- Keep online-only matching, finite listing supply, a bounded candidate search and explicit known limitations. Evidence is in `case-opening-simulator/docs/NOOB_REVIEW_BUY_ORDERS_5.md` and `case-opening-simulator/docs/BUY_ORDER_ECONOMY_SIMULATION.md`.


## Noob Review Prompt 4 of 5

Gameplay polish passed local verification: routine fixed reward collection, a safe bulk collect, notification Dismiss All, achievement claim motion, shorter Memory Circuit, sideways Diamond Miner, symbol-coded Warehouse Rush, license unlock feedback, clearer reveal naming, and Quick Opening preferences. The release gate passed 579 unit tests, TypeScript, lint, production/PWA build and all 2,134 assets; all 85 Chromium journeys and Career/economy simulations passed. Audit, performance, and screenshot evidence are in `case-opening-simulator/docs/NOOB_REVIEW_GAMEPLAY_POLISH_4.md`. Prompt 5 remains future work.

Updated: 2026-12-02

## Selling and Market clarity — Prompt 3 of 5

Status: **LOCAL RELEASE, SIMULATION AND BROWSER GATES PASSED; CI PENDING**

- Sell selected committed case results through the existing instant-sale reducer and show actual proceeds.
- Put Auto-Sell controls in Inventory and Cases, preserve saved rules, and record new automatic sales in bounded history.
- Clarify Market research, CSWEAR listing proceeds and the seller fee using approved copy.
- The release gate passed 573 unit tests, production/PWA build and 2,134 asset checks. Career and six-playstyle economy simulations passed; all 80 Chromium browser journeys passed. CI conclusion is tracked in `case-opening-simulator/docs/NOOB_REVIEW_SELLING_MARKET_3.md`. Prompt 4 and Prompt 5 remain planned.

## Beginner experience and player-facing copy — Prompt 2 of 5

Status: **LOCAL VERIFICATION PASSED; GITHUB CI AND PRODUCT-OWNER COPY REVIEW PENDING**

- Teach the first opening, item inspection, optional sale, Work and quests in the existing spotlight guide.
- Show a true float scale and a replayable Trade-Up practice that cannot affect the save.
- Lead 17 feature pages with their purpose, add achievable early quests, low-cash guidance and searchable Help.
- Expose current and next Career upgrade effects and record descriptions needing product-owner review.
- The full 76-journey Chromium suite, final 568-test release gate, Career and early-game simulations, six responsive screenshots, and a 320px Firefox smoke check passed. Confirm GitHub CI and obtain the product owner's remaining copy decisions before closing this prompt. Detailed evidence: `case-opening-simulator/docs/NOOB_REVIEW_BEGINNER_EXPERIENCE_2.md`.

## Performance and Work game bug fixes

Status: **LOCAL AND GITHUB CI VERIFICATION PASSED; FIREFOX FRAME-PACING FOLLOW-UP REMAINS**

- Profiled repeated case opening, Work, inventory inspection and navigation in development Chromium and Firefox. A full-state prop in every Case card was a confirmed development render hotspot. Stable memoized card props substantially reduced the worst matched Firefox stall, though smaller stalls remain.
- Removed per-pointer-move React rendering during Warehouse drags; added hidden-tab pause and cleanup. Centered Inventory sale confirmation now keeps the exact item and sale actions in view.
- Added seeded, validated Package Delivery maps with session recovery; Memory Circuit now plays cumulative 3/5/7 sequences with four synced, mute-aware tones.
- Extended the existing spotlight architecture into optional concise feature walkthroughs. No economy changes or save-schema bump.
- Measurements, known limits and verification: `case-opening-simulator/docs/PERFORMANCE_AND_WORK_GAME_BUGFIX_REPORT.md`.

Local gates passed: 561 unit tests, 71 Chromium browser journeys, TypeScript, lint, production/PWA release, and the full Career plus six-playstyle simulations. GitHub [CI run 45836781304](https://github.com/Jonsman47/case-simulator/actions/runs/45836781304) passed the implementation commit, including 71/71 Linux browser journeys. Production Firefox still showed 501–650 ms reveal-phase frame gaps across two corrected stress captures; physical-browser investigation remains a follow-up.

## Post-overhaul usability and performance corrections

Status: **COMPLETE — LOCAL AND GITHUB CI VERIFICATION PASSED**

- Hold the tutorial's first committed result open, teach five actual item fields, introduce real Quest controls, and end with a Help link.
- Make Home, Help, Career, and Credits easier to scan; extend contextual glossary coverage and retain all progression authorities.
- Apply existing restricted Case Opening Funds first on manual case openings, keep other purchases and automated operator budgets unchanged, and reset each new Trade-Up visit to All rarities.
- Profile production and development routes, CSWEAR listing entry, opening frames, save writes, and large Inventory. Reduce offscreen reel cards and coalesce tutorial target observation. Evidence and limitations: `case-opening-simulator/docs/USABILITY_AND_PERFORMANCE_CORRECTIONS.md`.
- Local verification passed 550 unit tests, 69/69 Chromium journeys, standalone TypeScript, lint, build, release, and Career/early-game simulations. The early-game model now uses the live Opening Funds quote. GitHub [CI run 45632050499](https://github.com/Jonsman47/case-simulator/actions/runs/45632050499) passed on implementation commit `24539f5`, including the Linux browser suite. Save schema remains v43. Physical-device animation pacing and human playtesting remain follow-ups.

## Usability overhaul — Prompt 4 of 4

Status: **COMPLETE — LOCAL AND GITHUB CI VERIFICATION PASSED**

- Fixed per-ID toast dismissal, bounded three-visible noncritical presentation, independent timeouts, deduplication, and persistent critical failures; claimable badges remain tied to reward state.
- Coordinated toasts, feature introductions, tutorial spotlights, opening and Trade-Up reveals, and Work dialogs. Added restrained cash, XP, quest, achievement-claim, acquired-item, and employee-operation feedback with reduced-motion support.
- Audited a real first-session path and 320 px Large Text/Light Mode layout, fixed the toast overflow, and prepared a manual 30-minute player script. Detailed findings: `case-opening-simulator/docs/FINAL_UX_POLISH_AND_FIRST_SESSION_AUDIT.md`.
- Kept save schema v43 and all gameplay and economy authorities unchanged.

Local verification passed: 548 unit tests, 65/65 Playwright journeys, TypeScript, lint, build, release, Career, and early-game simulations. GitHub [CI run 45491667594](https://github.com/Jonsman47/case-simulator/actions/runs/45491667594) passed for implementation commit `0de25af`, including 65 Linux browser journeys. The four-part overhaul is complete; the independent 30-minute human playtest in the final audit document remains a qualitative follow-up.

## Usability overhaul — Prompt 3 of 4

Status: **COMPLETE — LOCAL AND GITHUB CI VERIFICATION PASSED**

- Simplified Quests to Current Quests, Collection Hunts, and Completed & Journal while retaining stable quest IDs, historical completion, tracking, and exact-once rewards. Character meetings, reputation, rival screens, and dialogue are retired from player-facing navigation.
- Renamed the existing opening credit balance to Case Opening Funds in player-facing text and showed the existing bounded quote on case controls. No cash conversion or reward formula changed.
- Audited 151 achievement definitions (129 active, 22 retired), separated legitimate sale proceeds from Work income, corrected misleading predicates and text, and preserved lifetime milestones across future Prestige runs.
- Added 26 contextual glossary terms with hover, focus, tap, technical detail, and Help Center links. Help and tutorial references now explain standalone quests and opening funds.
- Added a backward-compatible v43 migration with conservative historical baselines and no claim, inventory, cloud-lineage, or balance reset. Detailed notes: `case-opening-simulator/docs/QUEST_ACHIEVEMENT_AND_HELP_SIMPLIFICATION.md`.

Exit evidence: standalone TypeScript, lint, 94 Vitest files / **539 tests**, production/PWA build, release verification, Career and six-playstyle early-game simulations, and **62/62 Chromium journeys** passed. GitHub [CI run 45436654721](https://github.com/Jonsman47/case-simulator/actions/runs/45436654721) passed for implementation commit `1f19728`, including 62 Linux browser journeys. Prompt 4 remains planned for notification behavior, small animations, and final first-session testing.

## Usability overhaul — Prompt 2 of 4

Status: **COMPLETE — LOCAL AND GITHUB CI VERIFICATION PASSED**

- Default Trade-Up picker now groups all eligible input rarities by descending rarity and current value, with automatic contract compatibility after the first selection and a single valid quick-fill pool.
- Warehouse Rush now accepts pointer dragging and immediate first-action start while retaining number keys, shared scoring, exact-once rewards, and cooldowns.
- Diamond Miner instructions now describe its actual 18-swing depth and resource loop without changing mechanics.
- Multi-open reveals now enter the existing summary automatically, preserve premium inspection time, and recover committed batch results after reload in the same browser session.
- Save schema remains v42; gameplay and economy formulas remain unchanged. Detailed notes: `case-opening-simulator/docs/GAMEPLAY_FRICTION_FIXES.md`.

Exit evidence: 93 Vitest files / 532 tests, TypeScript, lint, production build, release verification, Career simulation, six early-game playstyles, and **59/59 Chrome journeys** passed. GitHub CI [run 45394801777](https://github.com/Jonsman47/case-simulator/actions/runs/45394801777) passed for implementation commit `3f15889`, including Linux browser journeys. Prompts 3 and 4 remain planned.

## Usability overhaul — Prompt 1 of 4

Status: **COMPLETE — LOCAL AND GITHUB CI VERIFICATION PASSED**

- Replaced the old Home opening shortcut with a compact, data-driven hub for current case, tracked goals, rewards, recent real activity, next unlock, and contextual actions.
- Rebuilt the beginner guide as twelve event-driven steps with an original guide portrait, centered explanations, click-through spotlights, authoritative result timing, recovery, and persisted pause/resume/replay.
- Added permanent early feature records, truthful locked navigation, one-time unlock cards, and first-visit introductions. Existing v41 players retain advanced navigation through the v42 migration; Business and Prestige keep their existing authorities.
- Reduced shared status-header height and built responsive, content-aware Home sections. Seven requested viewport sizes plus Large Text, Light Mode, and reduced motion are covered by geometry measurement and browser checks.

Detailed implementation and evidence: `case-opening-simulator/docs/HOME_TUTORIAL_AND_UNLOCK_OVERHAUL.md`. Prompts 2–4 remain planned; their exact contents follow later user specifications.

Exit evidence: 92 Vitest files / 525 tests, standalone TypeScript and lint, production build and release verification, 56/56 local Chromium journeys, 300,000-career and 500,000-opening economy simulations, six early-game playstyles, and 76 measured layouts with no horizontal overflow or clipped cards. GitHub CI [run 45282565079](https://github.com/Jonsman47/case-simulator/actions/runs/45282565079) passed on corrective commit `9edbcb5`, including 56/56 Linux browser journeys.

## Trade-Up Experience & UI Scale Correction

Status: **COMPLETE — UNIT, RELEASE, SIMULATION AND BROWSER VERIFICATION PASSED**

- Rebuilt Trade-Ups as a readable tactical workbench with large 10/5-slot sheets, real item imagery, full picker filters, explicit compatibility reasons, outcome inspection, irreversible review and an authoritative skippable reveal.
- Added shared Regular / StatTrak™ / Souvenir labels across Inventory, inspection and every Trade-Up surface; mixed editions now report exact counts rather than a generic failure.
- Kept manual profitability advisory: negative-EV contracts are executable and losses at or below -50% require acknowledgment. Kept automated contracts conservative through complete-valuation, EV, ROI, budget, rarity and collection checks.
- Treats missing valuations as unavailable instead of fake -100% outcomes, without hiding valid results or changing probability calculations.
- Expanded the desktop density token pass, shell width, header rhythm and Inventory proportions without CSS zoom/transform or undersized mobile controls.
- Preserved v41 save compatibility, item identities, case odds, selection ownership, reducer transaction safety and reload-proof pending acquisitions.

Detailed implementation, measured before/after results and five viewport screenshot pairs: `case-opening-simulator/docs/TRADE_UP_EXPERIENCE_AND_DENSITY.md`.

Exit evidence: standalone TypeScript and ESLint passed; 90 Vitest files / 513 tests passed; all 2,134 assets, Vite/PWA production build and release verification passed; Career/early-game simulations passed; and the clean serial Chromium suite passed 36/36 journeys in 7.6 minutes at seven desktop-to-mobile widths.

## Living Gameplay Expansion — Prompt 2 of 2

Status: **COMPLETE — UNIT, RELEASE, SIMULATION AND BROWSER VERIFICATION PASSED**

- Centralize deduplicated claimable/action/new/acknowledgement notifications for Achievements, Quests, Business, CSWEAR, Prestige, Career and Drop Journal, with desktop/mobile 99+ badges.
- Replace the blocking text tour with a persistent 13-step, target-anchored beginner flow and nine replayable contextual guides.
- Add the searchable 13-category Help Center with current mechanics, deep links and destructive-action warnings.
- Rebuild Trade-Ups as a 10/5-slot contract workbench with filters, eligibility reasons, honest EV/risk analysis, deliberate execution, authoritative reveal and bounded real history.
- Expand the compact density system at 100% zoom while preserving mobile touch targets, Large Text, Light Mode, reduced motion and keyboard focus.
- Migrate v40 saves to v41 without changing money, items, Pattern/float identity, progression, quests, market state or Prestige data.

Detailed design: `case-opening-simulator/docs/TUTORIAL_NOTIFICATIONS_AND_TRADEUP_REDESIGN.md`.

Exit evidence: standalone TypeScript and ESLint passed; 88 Vitest files / 504 tests passed; all 2,134 generated assets (197.4 MiB), Vite production bundling, PWA generation and release verification passed; deterministic Career and early-game simulations passed; and 35/35 serial Chromium journeys passed in 5.9 minutes. Browser coverage includes a real 13-step opening tutorial, pre/post-hire Business guides, achievement and quest badge clearing, a real ten-item Trade-Up/reveal/reload, Light/Large Text, every player route, visual baselines and seven desktop-to-mobile viewports.

## Living Gameplay Expansion — Prompt 1 of 2

Status: **COMPLETE — UNIT, RELEASE, SIMULATION AND BROWSER VERIFICATION PASSED**

- Normalize all 42 standard weapon cases to the official 1:5 rarity ratios and 2:5 Special/Covert ratio after every runtime modifier.
- Remove the remaining false Gold near-miss presentation and retain predetermined immutable rewards.
- Add 36 stable quests (eight story, 12 collection, eight opening, five NPC contracts, three weekly), exact-once bounded rewards, ownership/discovery semantics, and exact-item delivery.
- Add eight recurring NPCs with original offline portraits, reputation/history, short dialogue, and bounded rival progression.
- Add Classified/Covert/Gold reveal treatments plus permanent bounded opening-only Drop Journal.
- Add v40 migration, Prestige rules, tracked-opening widget, responsive Quests destination, simulations, unit coverage, and browser journeys.
- Keep Case Mastery and any new Dynamic Events replacement explicitly out of scope. Prompt 2 remains reserved for the next user specification.

Detailed design and evidence: `case-opening-simulator/docs/QUESTS_NPCS_AND_DROP_EXPERIENCE.md`.

Exit evidence: TypeScript and ESLint passed; 85 Vitest files / 497 tests passed; all 2,134 generated assets (197.4 MiB), Vite production bundling, PWA generation, and release verification passed; the deterministic simulation covered 300,000 careers, 500,000 production-linked openings, 95 upgrade rows, 45 employee rows, and 500 seeds across six early-game playstyles; and all 31 serial Chromium journeys passed against the production preview. Browser coverage includes exact-once 1/2/3/5/10 openings, quest claim/reload, genuine Gold reveal/journal persistence, every player-facing route, and seven desktop-to-mobile viewport checks.

This roadmap reflects the inspected repository after completion of all six planned prompts. Any future maintenance task should still revalidate the code and `PROJECT_STATUS.md` before implementation.

## Stage 1 — Foundation, Critical Bugs, Production Build & Asset Reliability

Status: **COMPLETE**

- Preserved and regression-tested the repaired case-opening session lifecycle.
- Fixed `workbox-window`, npm dependency/lock consistency, TypeScript, lint, Vite, and PWA generation.
- Added manifest-backed sync/verification for all 2,134 ignored generated images.
- Made asset URLs deployment-base aware and added shared fallback/aspect handling.
- Stabilized global responsive containers, navigation, dropdowns, cards, modal scrolling, and Market imagery.

Exit evidence: release checks and production browser smoke tests passed in Prompt 1.

## Stage 2 — Events, Market Events, Automation & Progression Completion

Status: **COMPLETE**

- Restored gameplay-event generation, scheduling, activation, expiration, conflicts, effects, history, UI, notifications, admin controls, persistence, and offline ticking.
- Restored autonomous and gameplay-derived market events, category pricing, banner/Events screen, charts, safe bounded values, persistence, and offline ticking.
- Implemented live Warehouse capacity with safe full-inventory behavior and legacy-save grandfathering.
- Implemented simulated Auction House offers, timers, upgrades, exact-once purchases, persistence, statistics, achievement, images, and capacity checks.
- Audited online/offline Auto Opener, Opening Desk, Case Farm, Trading Bot, Market Analyst, Warehouse, and Auction House behavior.
- Connected advertised upgrade, skill, prestige, and event effects to runtime gameplay.
- Migrated saves to schema v28 and added/updated regression tests.

Exit evidence: TypeScript and lint pass; full suite passes 60 files/293 tests; production build verifies 2,134 assets and generates the PWA. Final release/browser checks are recorded in `PROJECT_STATUS.md`.

## Stage 3 — Paint Seeds, Valuable Patterns & Item Identity

Status: **COMPLETE**

- Added immutable paint seeds from 0 through 1000 inclusive to the centralized item-generation pipeline.
- Added skin/finish-specific deterministic profiles instead of universal seed premiums.
- Implemented conservative Case Hardened/Heat Treated tiers and blue coverage, model-specific Fade percentages, paint-kit-driven Doppler/Gamma phases and gems, and selected Marble Fade patterns.
- Kept ordinary patterns neutral while applying documented, finite, bounded premiums to supported special patterns.
- Centralized pattern valuation and integrated openings, automation/offline rewards, Auction, trade-ups, inventory, selling protection, collection, trophies, statistics, achievements, local saves, and cloud merges.
- Added schema v29 with a non-rerolling legacy migration.
- Added pattern details, filters, sorting, warnings, and thumbnail limitations across relevant UI surfaces.
- Rebuilt multi-case opening presentation into adaptive single/showcase/grid/dashboard layouts for 1–10 simultaneous openings without changing transaction or drop logic.
- Added known-seed, ordinary-seed, generation, pricing, migration, cloud, protection, filter, and 1/2/3/5/10 opening-layout tests.

Exit evidence: TypeScript and lint pass; full suite passes 61 files/310 tests; production/PWA build and `verify:release` pass. Actual browser flows verified seed persistence, 1/2/3/5/10 layouts, full natural animation, exact-once cost/rewards, images, mobile scrolling, and a clean console.

## Stage 4 — Cloud Sync, Leaderboards & Social Features

Status: **COMPLETE — REAL SUPABASE DEPLOYMENT VERIFICATION BLOCKED**

- Completed guest, local-mock, and Supabase account flows with persistent/refreshable sessions, safe account switching, display-name validation, privacy controls, and sanitized errors.
- Replaced automatic state merging with revision-aware synchronization and a visible conflict choice. Both versions are backed up before a player chooses local or cloud progress.
- Added an atomic, owner-scoped save RPC and hardened migrations with RLS, explicit grants, security-invoker public views, and public-summary tables that never expose email or raw save data.
- Activated seven leaderboard categories, personal ranking, pagination, public profiles, responsive trophy showcases, and account/profile navigation.
- Kept local-only play fully functional and clearly labeled local mock rankings separately from configured global rankings.
- Documented that rankings are client-reported and not cheat-proof without an authoritative game server.
- Added automated coverage for accounts, privacy, stale revisions, scoped saves, item identity, leaderboards, public trophies, UI conflicts, and migration security invariants.
- Removed a reproduced autosave quota failure by compacting persistence and bounding chart-only market history without truncating gameplay identity or economy progress.

Exit evidence: local/mock automation and browser UI verification pass. A real Supabase project was not configured, so deployed Auth/RLS/RPC, email delivery, and physical multi-device testing remain explicitly blocked rather than claimed.

## Stage 5 — Data, Performance & Browser E2E Hardening

Status: **COMPLETE**

- Changed player-facing Seed terminology to Pattern without changing the v29 `paintSeed` identity field.
- Added separated, numbered multi-open roulette/reveal containers and repaired non-wrapping opening quantity controls and tall-summary scrolling.
- Rebuilt the Work page and existing jobs; added Precision Strike and Memory Circuit with skill scoring, persistent cooldowns, exact-once rewards, and schema v30 statistics.
- Improved price coverage from 2,071 to 2,087 of 2,092 skins and reduced condition fallbacks from 250 to 75, with explicit market/fallback/estimate labels.
- Generated pattern coverage at build time and compacted price data. Pattern transfer size fell about 321 kB gzip and price data about 44 kB gzip; budgets are documented in `case-opening-simulator/docs/performance-budget.md`.
- Added Playwright Chromium coverage and visual baselines for opening quantities, exact deductions/inventory additions, Work jobs, selling/reload, images, core navigation/console errors, and responsive overflow at 1920×1080, 1366×768, and 390×844.
- Added root-level GitHub Actions CI for clean install, asset sync, generated-data verification, browser installation, typecheck, lint, unit tests, build, E2E, and PWA verification.

Exit evidence: recorded in `PROJECT_STATUS.md`. Five source-rate-limited price entries, deeper deployed-cloud E2E, and controlled low-end device profiling remain documented limitations rather than hidden failures.

## Stage 6 — Final UI Polish, Accessibility, Balance & Release

Status: **COMPLETE**

- Preserved the dark visual identity while replacing the scrolling Work stack with compact job cards and viewport-bounded focused games.
- Kept Memory Circuit demonstration, feedback, and input controls visible together; added unambiguous flash/gap timing and transition input locks. Kept Precision Strike's timing bar, attempts, and score together.
- Added shared focus trapping/restoration, safe Escape behavior, background scroll locking, visible focus, touch affordances, and reduced-motion support to critical overlays.
- Removed misleading Music and Language controls while retaining old save fields for compatibility.
- Deferred charts and split stable vendor/generated-data chunks. Startup app/framework transfer fell from 623.85 kB raw/194.90 kB gzip to 461.73 kB raw/138.08 kB gzip.
- Added repeatable early/mid/late economy bounds and 100,000-opening simulations. No speculative balance change was made without supporting evidence.
- Removed the confirmed-unused case simulation worker, refreshed setup/deployment/performance/economy documentation, and expanded Playwright to 10 release journeys and four target viewport sizes.

Exit evidence: 66 unit files/335 tests, lint, TypeScript, production/PWA build, release verification, and 10 Chromium E2E tests pass. Live Supabase deployment remains explicitly blocked on credentials and is not claimed as verified.

## Current snapshot

| Stage | Status |
| --- | --- |
| 1. Foundation/build/assets/runtime/UI stability | **COMPLETE** |
| 2. Events/market events/automation/progression | **COMPLETE** |
| 3. Paint seeds/pattern identity | **COMPLETE** |
| 4. Cloud/leaderboards/social | **COMPLETE — deployment verification blocked** |
| 5. Data/performance/browser E2E | **COMPLETE** |
| 6. Final UI/accessibility/balance/release | **COMPLETE** |

Estimated overall completion after Stage 6: **99%**. The remaining 1% is credential-dependent Supabase proof, five source-rate-limited price matches, exact seed-specific artwork limitations, and controlled physical-device profiling—not unfinished core gameplay.

## Post-release Trade-Up Experience and UI Scale Correction

Status: **IMPLEMENTED — FINAL VERIFICATION RECORDED IN PROJECT_STATUS.md**

- Replaced the spreadsheet-like Trade-Up screen with a tactical workbench, readable 5×2 or five-Covert slots, real item imagery, a full inventory picker, sticky risk analysis, inspectable real outcome cards, deliberate review, and a skippable reducer-backed reveal.
- Added reusable textual Regular, StatTrak™, and Souvenir edition markers across every requested owned-item and Trade-Up surface.
- Added exact per-item compatibility explanations, edition filters, compatible-only browsing, quick-fill, sorting, and existing protection enforcement.
- Kept negative EV advisory for valid manual contracts and added explicit high-loss acknowledgment; retained every automated Trade-Up Specialist risk limit.
- Distinguished unavailable valuations from genuine measured losses.
- Expanded the non-transform desktop density layer and recorded deterministic before/after evidence at 1920, 1366, 1280, 768, and 375 px widths.
- Preserved v41 without migration because no persistent field or transaction authority changed.

## Post-release Playtest Fixes — Batch 1

Status: **COMPLETE**

- Expanded the persistent onboarding coach from four terse hints to eight guided, replayable steps covering opening costs, rarity/wear/float/patterns, inventory/selling, Market, Collection, Work/progression, and conservative auto-sell setup.
- Reworked Large Text as a 20–30% utility-scale accessibility mode and added a coherent Light Mode palette with light-safe rarity contrast.
- Added Memory Circuit round countdowns, high-contrast pad activation, deliberate repeated-pad gaps, locked demonstration input, and clearer progress. Added actual-precision Bullseye scoring while retaining the existing reward cap.
- Added the trash-can disposal interaction to Poop Cleaning with drag/drop plus select-and-activate keyboard/touch fallback.
- Added an atomic Achievements Claim All transaction and a deterministic Sell Duplicates — Keep Best policy with locked/favorite/Factory New/exceptional-pattern protection.
- Added a clickable Market wear/edition table and efficient Pattern ID explorer, an offline provider cache, explicit confidence/source/freshness fields, and a documented OpenSkin refresh script. Active asking prices are never labeled as sales.
- Expanded unit and Playwright coverage for the playtest flows.

Exit evidence: 67 unit files/341 tests, lint, TypeScript, production/PWA build, release verification, 2,134 asset validation, and 15 serial Chromium E2E journeys pass. Browser coverage includes tutorial replay/persistence, Light/Large Text responsive checks, Poop Cleaning drag and accessible disposal, Memory/Precision visibility, detailed Market inspection, atomic Claim All, exact-once opening/selling transactions, and four target viewport sizes. Live Supabase proof and exact seed-specific artwork remain documented limitations.

## Post-release CSFloat-Style Virtual Marketplace Overhaul

Status: **COMPLETE FOR LOCAL SIMULATION — LIVE SUPABASE DEPLOYMENT UNVERIFIED**

- Replaced the global 96-listing feed with a catalog of every supported skin. Each skin now has its own dedicated marketplace, lowest ask, complete value range, estimated offer count, wear distribution and paginated seller listings.
- Added an O(1) supply model using rarity, current reference value, source-case/collection breadth, weapon demand and deterministic circulation history. The catalog models millions of offers while explicitly labeling counts as simulator estimates.
- Added stable per-epoch virtual IDs, deterministic seller/item generation, bounded page scans, skin-specific rare-Pattern availability and zero-listing outcomes. Only the requested 24-listing page is allocated.
- Preserved all 18 hidden NPC archetypes and expanded them into a procedurally generated seller population with stable usernames, avatars, reputation, patience, reservation floors and remembered negotiation history.
- Added owned-item marketplace escrow, time-based NPC buyer offers, safe expiry/cancellation restoration, atomic local request-ledger handling, and the shared NEW/Claim acquisition reveal.
- Replaced full-value instant selling with visible 85–95% liquidity quotes while preserving progression modifiers and exact-once statistics.
- Extended duplicate auto-sell to keep a custom N highest-value eligible copies with deterministic comparison and layered locked/favorite/rare Pattern/knife/glove/edition protections.
- Updated trade-ups for current ten-item and October 2025 five-Covert contracts, normalized float mapping, source-weighted outcomes, edition restrictions, current Souvenir stripping, projections and shared acquisition reveal.
- Migrated saves to v32 without rerolling old items. The save stores only virtual epoch metadata, purchased-ID tombstones, interacted listings, escrow and transaction/request ledgers—not the global simulated population. The existing Supabase v31 authority migration remains undeployed and would require a follow-up deployment migration for the v32 virtual fields.
- Added performance and regression coverage for total supply, common/elite divergence, iconic zero-supply Patterns, deterministic regeneration, non-overlapping pagination, sorting/filtering, page 1,001, exact-once purchase, negotiation overrides and save migration.

Exit evidence: 70 unit files/371 tests, zero-error lint, TypeScript, production/PWA build, release verification, 2,134-asset validation and all 16 Chromium journeys pass. The browser suite includes catalog → dedicated market → exact purchase/tombstone persistence. Live Supabase deployment remains unverified because credentials were not provided. See `case-opening-simulator/docs/marketplace-economy.md`.

## Post-release CSWEAR Marketplace Restructure

Status: **IMPLEMENTED — FINAL VERIFICATION RECORDED IN PROJECT_STATUS.md**

- Separated Market (price checker only) from CSWEAR (simulated transactions, negotiation, listings, escrow and history) and added CSWEAR to the existing Market navigation group.
- Added dynamic O(1) per-skin `View offers on CSWEAR` counts and deep links with browser Back support.
- Replaced visible numbered marketplace pagination with lazy catalog batches and a `react-window` listing stream. The stream automatically grows near the bottom, retains bounded generated pages, unmounts distant rows, preserves a per-query scroll index and provides a manual load fallback.
- Added seven-day virtual and player listing lifetimes, timestamp-derived countdown/status UI, efficient epoch expiry, direct long-offline epoch catch-up and expired-purchase rejection.
- Added Pattern classification, credible Best Deals and Expiring Soon filters/sorts while retaining wear, edition, Pattern ID/tier, float, price and seller querying.
- Migrated saves from v32 to v33 without changing inventory, money, Patterns, escrow, negotiation history, transaction history, request IDs or purchased-listing tombstones.

Exit evidence: 71 unit files/387 tests, zero-error lint, TypeScript, production/PWA build, 2,134-asset verification, release verification, and all 16 Chromium journeys pass. Live browser smoke checks also rendered Stats, Trade Ups, CSWEAR, Automation, and Prestige without horizontal overflow or console errors, with visible state preserved across reload.

## Career Overhaul — 8-Prompt Roadmap

The authoritative formulas, reset policy, employee boundaries, migration rules, and dependency graph live in `case-opening-simulator/docs/CAREER_OVERHAUL_MASTER_PLAN.md`.

| Prompt | Scope | Status |
| --- | --- | --- |
| 1. Economy foundation, critical fixes, master design | v34 ledger; honest Stats; Case Farm offline parity; trade-up opportunity cost; marketplace/Auction/sale/max-level/prestige/wear fixes; permanent master plan | **COMPLETE — unit, lint, build, release and browser verification passed** |
| 2. Career ranks and specialization foundation | v35 Career XP event pipeline, anti-farming, six ranks, five specialization foundations, Career dashboard, legacy-safe migration | **COMPLETE — 399 unit tests, lint, build, release and 17 browser journeys passed** |
| 3. Business and employees | v36 five-role Business system, reserved budgets, payroll, shared online/offline scheduler, real operations, legacy conversion and Case Farm retirement | **COMPLETE — 415 unit tests, lint, TypeScript, build, release and 19 browser journeys passed** |
| 4. Upgrade consolidation | v37 migration; 95 typed five-specialization upgrades; legacy Skill Tree/run-upgrade retirement; Career explorer; Business/runtime integration | **COMPLETE — 427 unit tests, lint, TypeScript, build, release and 20 browser journeys passed** |
| 5. Economy simulation and balance | Deterministic production-linked framework; 300,000 careers; 500,000 openings; XP/employee/upgrade/exploit calibration; Prompt-6 Prestige specification | **COMPLETE — 434 unit tests, lint, TypeScript, build, release, full simulations and 20 browser journeys passed** |
| 6. Prestige and legacy systems | v38 five-tier/path score, bounded PP/perks, exact-once recovery-backed reset, Legacy Vault, run archives and All Time/Current Run Collection | **COMPLETE — 438 unit tests, lint, TypeScript, build, release, full simulation and 22 browser journeys passed** |
| 7. Achievements, Stats and navigation | v39 scoped achievements, six-category Career catalog, shared financial/Career/Business/Prestige/Collection reporting, four-destination progression navigation, history and legacy-safe migration | **COMPLETE — 447 unit tests, lint, TypeScript, build, release, simulation and 23 browser journeys passed** |
| 8. Release hardening | Full migration matrix, state-bound Prestige recovery, corruption handling, cloud lineage conflicts, security/performance/accessibility/browser release sweep and rollback documentation | **COMPLETE FOR LOCAL/OFFLINE RELEASE — LIVE SUPABASE VERIFICATION BLOCKED** |
Legacy progression fields remain loadable for migration history, but retired purchase controls and duplicate navigation are no longer player-facing. The eight-prompt Career Overhaul is complete for local/offline release without reviving those systems.

### Prompt 3 implementation notes

- Save v36 makes `TICK_BUSINESS` the only employee automation authority and redirects the former Automation route to Business.
- Five working roles reuse existing authoritative gameplay paths: paid Case Operator openings; protected Sales Assistant sale/escrow management; notify-only deterministic Market Scout searches; honest-EV Trade-Up Specialist contracts; and conservative exact-once Junior Trader purchases.
- Allocated employee funds are reserved out of the wallet; timestamp payroll, daily risk limits, capacity, inventory rules and the 24-hour offline cap apply through the same scheduler online and offline.
- The old free-money Case Farm is retired. Legacy automation receives a one-time, capped, noncash conversion; Warehouse and Auction House remain facilities.
- Full specialization upgrades, calibrated employee economics, final Prestige/Legacy Vault behavior, and final progression navigation remain correctly scheduled for Prompts 4–8.
# Career Overhaul status

## Whole-Game Interaction & Layout Overhaul

Status: **COMPLETE — UNIT, RELEASE, SIMULATION AND BROWSER VERIFICATION PASSED**

- Reorganizes Trade-Ups into left-side Inventory sourcing and a dominant right-side contract/analysis workspace.
- Adds safe Random 10/Random 5, Cheapest, Lowest Float and Fill Remaining manual selection without changing execution or automated specialist rules.
- Adds an exact-once `Open Again ×N` batch case loop and session-persistent Case, Trade-Up, CSWEAR, Career and Help working context.
- Makes Cases, Inventory, Work, Business and Quests denser while retaining Large Text, Light Mode, reduced motion, keyboard behavior and mobile flow.
- Records deterministic before/after layout evidence at five required viewports with no horizontal overflow.
- Keeps save schema v41 because the added context is optional session UI state and no economy/domain model changed.

Full specification and measured evidence: `case-opening-simulator/docs/WHOLE_GAME_UX_AND_TRADEUP_WORKSPACE_OVERHAUL.md`.

Exit evidence: standalone TypeScript and zero-warning ESLint passed; 91 Vitest files / 520 tests passed; all 2,134 generated assets, production/PWA build and release verification passed; the deterministic 300,000-career / 500,000-opening plus six-playstyle simulation passed; and 31 core plus seven responsive Chromium journeys passed. The command host restarted after emitting the clean core results during the combined run, so the complete responsive file was rerun separately and passed 7/7. Save schema remains v41.

- Prompt 1/8 — Economy ledger and critical exploit fixes: complete.
- Prompt 2/8 — Career XP, levels and ranks: complete.
- Prompt 3/8 — Business employees: complete.
- Prompt 4/8 — Career upgrade consolidation: complete.
- Prompt 5/8 — Economy simulation and calibration: complete.
- Prompt 6/8 — Prestige, Legacy Vault, Career History and Collection split: complete and verified.
- Prompt 7/8 — Achievements, Stats, navigation and migration completion: complete and locally verified; GitHub CI result is recorded with the release commit.
- Prompt 8/8 — Release hardening: complete for local/offline release; 463 unit tests, 26 browser journeys, v31–v39 migration matrix, deterministic economy simulation, production/PWA build and production-dependency audit pass. Full audit retains 12 documented low/moderate development-tool findings after all safe updates. Live Supabase deployment remains unverified and blocks a full-cloud verdict.

## Post-Career visual overhaul and Work expansion

Status: **COMPLETE — UNIT, RELEASE, SIMULATION AND BROWSER VERIFICATION PASSED**

- Integrates a small, documented CC0 sprite selection for Work and Business without external hotlinks.
- Fixes the case-opening center marker stacking/contrast issue for single and multi openings.
- Adds a compact responsive density layer plus targeted Inventory, Work, and Business overflow/proportion fixes without changing the established visual identity.
- Improves Poop Cleaning, Sort Boxes, Precision Strike, and Memory Circuit with recognizable local graphics.
- Adds exactly four skill games: Diamond Miner, Package Delivery, Warehouse Rush, and Circuit Repair.
- Preserves the existing exact-once Work reducer, ledger, Career XP, statistics, cooldown, persistence, and accessibility systems.
- Adds deterministic mechanics, balance, asset, component, and browser coverage.

Exit evidence: standalone TypeScript and ESLint passed; 82 Vitest files / 484 tests passed; all 2,134 generated CS2 assets (197.4 MiB), Vite production bundling, PWA generation, and `npm run verify:release` passed; the deterministic 300,000-career / 500,000-opening simulation retained the 781.1-hour five-tier projection; and all 28 serial Chromium journeys passed in 5.1 minutes. Browser coverage includes the eight Work jobs, exact-once expansion-job settlement, roulette-marker geometry, Inventory overflow, route-wide console/overflow checks, and responsive layouts from 1920×1080 through 320×568. Live Supabase deployment remains unverified without credentials.

## Gameplay Fun & Early-Game Overhaul

Status: **COMPLETE — VERIFIED 2026-11-16**

- Opening-first daily objectives, rollback-safe exact-once progress, and capped noncash Opening Credit are implemented without changing official case EV or funding automation.
- The hidden first-opening Special Item odds override is removed; first-open excitement is now presentation-only after authoritative reward selection.
- Single/batch result feedback now surfaces new discoveries and session Career XP while retaining the existing exact-once opening lifecycle.
- Package Delivery keyboard/focus/target usability and solver-backed Circuit Repair readability/hints are complete.
- Owned Inventory items can enter the existing CSWEAR seven-day escrow flow through an exact-instance, fee-aware, two-step listing review.
- Five deterministic 15/30/60/120-minute playstyles and the full Career/case economy model pass. Detailed rules and results live in `case-opening-simulator/docs/CASE_OPENING_EARLY_GAME_REBALANCE.md`.

Exit evidence: TypeScript and ESLint passed; 83 Vitest files / 489 tests passed; 2,134 generated assets verified; production/PWA build and release verification passed; early-game and full Career simulations passed; and 29/29 Chromium journeys passed, including the new Work, opening, CSWEAR escrow, console, responsive, and exact-once regressions. Live Supabase deployment remains the only credential-dependent release boundary.

## Post-release global card/layout correctness pass

Status: **COMPLETE — RELEASE AND BROWSER VERIFICATION PASSED (2026-11-20)**

- Root causes fixed: compact minimum-height overrides fighting max-content rows, undersized Inventory/CSWEAR virtual rows, missing `min-width: 0`, unsafe truncation/line clamps, and an early five-column status-header breakpoint.
- Coverage: Cases, Inventory, Trade-Ups, CSWEAR, Work, Business, Career & Upgrades, Quests, Prestige, Achievements, and Stats.
- Regression matrix: 1920×1080, 1366×768, 1280×720, 768×1024, and 375×812 in normal and Large Text modes.
- Visual result: 376 clipped cards / two out-of-grid cards at baseline reduced to zero clipped, zero horizontal overflow, zero outside-grid cards, and zero card intersections across 110 final production screenshots.
- Release scope remains layout-only; compact density, Light Mode, Large Text, mobile behavior, gameplay systems, economy, probabilities, and saves are preserved.
- Evidence: `case-opening-simulator/docs/CARD_LAYOUT_AUDIT.md`.
- Exit evidence: TypeScript, zero-error ESLint, 91 Vitest files / 520 tests, 2,134-asset verification, production/PWA build, release verification, the 10-case-layout regression matrix, and all 48 Chromium journeys passed.
# Noob review, prompt 1/5

Implemented and locally verified: tutorial contrast and recovery, working quest actions, factual event modifiers, exact notification review targets for offers, employees, inventory items and Trade-Up results, badge and mobile navigation behavior, and Trophy Room selection. Local checks passed 566 unit tests, the release gate, Career and early-game simulations, and 74/74 Chrome browser journeys. The stale Vite port conflict is resolved; Playwright self-start and the in-app browser both load the app. Save schema remains v43. GitHub [CI run 46319169911](https://github.com/Jonsman47/case-simulator/actions/runs/46319169911) passed for implementation commit `23232d2`. Prompts 2–5 remain separate follow-on work.
