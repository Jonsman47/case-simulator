# Progression, prices and playtest results

## What a player can do next

Home uses the actual collection, wallet, incoming offers, available inventory space and eligible upgrades to suggest two actions. The player can ignore both. A first opening introduces optional goals. The first skin starts the Collection Book. Checking prices unlocks after a sale, three owned items or level 3. CSWEAR opens at level 3. Trade-Ups open when the inventory can form a real contract, with an alternate five-item threshold for eligible Covert sets.

The opening lesson uses the player's real drop. Keeping it and reviewing a sale are both valid choices. Later guides use actual searches, selections and negotiation controls. The first visit to a newly available page explains its use. A group of simultaneous unlocks gets one announcement on Home.

## Balance decisions

For level L, let n = L − 1. Cumulative XP is `300n + 17n² + 3 max(0, n − 54)²`. Work pay is multiplied by `1 + 0.08 min(50, n)`. The first 50 increments help players recover from an unlucky opening without selling favorite items. The 5× ceiling bounds repeatable income. Long manual opening sessions still earn at least 40% of base opening XP from level 25. Automation has a separate lower award.

| Level | XP | Base Sort Boxes pay | Milestone |
|---:|---:|---:|---|
| 1 | 0 | $20.00 | Two starter cases, Work, 10 per opening |
| 3 | 668 | $23.20 | Trading and affordable batch controls |
| 15 | 7,532 | $42.40 | Case Operator, Sales Assistant |
| 20 | 11,837 | $50.40 | Preview Prestige and its requirements |
| 25 | 16,992 | $58.40 | Earliest first Prestige with a qualifying run |
| 35 | 29,852 | $74.40 | Market Scout and Trade-Up Specialist |
| 55 | 65,772 | $100.00 | Junior Trader |
| 100 | 202,392 | $100.00 | Optional top rank |

The player earns $3 in opening funds at level 3 and $4–$10 every five levels, up to the $20 balance limit. These funds pay for manual openings first. Goals can be completed across paths. A batch that satisfies consecutive stages receives the earned rewards once. Nonweekly goals originally gated at levels 8–14 pay 1.5× XP and funds, those at 15+ pay 2×. A first customization per skin design awards 40 XP. The first rediscovery per later run counts toward that run with roughly a third of first-discovery XP. Ordinary repeat copies earn no rediscovery XP.

### Price checks

- A base license costs 12 openings. License Saver costs $24 for 10% off, breaking even after $240 of additional base licenses. Players who stick to free starters can put the same money toward opening, storage or a fee reduction.
- The first batch upgrade costs $28 and raises the limit from 10 to 15. Each of four levels adds five places. Skipping spins remains free. There is no odds or per-item price advantage to batching.
- Instant sales pay 85% of the estimate. Selling at the same price on CSWEAR yields 99% before fee upgrades, with a wait for a buyer. The first $2 Fee Desk level saves 0.1 percentage points and breaks even on about $2,000 of sales before cent rounding. Penny listings may show no fee difference.
- The first $14 Training Plans level saves 3%, breaking even at roughly $467 of future training. The first $8 payroll reduction saves 2%, or $8 per $400 of wages. These purchases suit active employers. The first two hires cost $120 and $198, equivalent to about three or five successful level-15 sorting jobs before running costs.
- Each capsule uses the higher of the catalog price and the expected reference drop value divided by 0.75, rounded up to cents. The maximum reference return is 75%, or about 63.75% after an instant sale before cent rounding. Market movement and credits change the realized numbers. The same inventory, price ticks, trading fees and operating limits apply across both catalogs.

See the [full upgrade table](CAREER_UPGRADE_SYSTEM.md) and [sticker ownership notes](SKIN_STUDIO.md).

## Measured runs

The [playthrough test](../src/simulation/careerEconomy/playthrough.test.ts) drives the game reducer with the generated catalog and seeds 47, 408 and 2026. It begins with the default $100, alternates the two cheapest free-license cases, plays singles to 10 openings and batches of 10 thereafter. At 20 items it sells all but the newest ten. It uses Sort Boxes when the wallet and opening funds cannot cover a batch. No cash or XP is injected. Simulated time advances 20 seconds per loop and 20 minutes per job, so these are counts of actions, not estimates of real playtime.

| Openings | Previous level | Revised level | Revised jobs completed |
|---:|---:|---:|---:|
| 5 | 1 | 3 | 0 |
| 10 | 2 | 5–6 | 0 |
| 50 | 3 | 13 | 0 |
| 100 | 4 | 15–16 | 0–2 |
| 400 | 6–7 | 25–28 | 6–13 |
| 1,000 | 10 | 36–38 | 24–29 |
| 2,000 | — | 48–49 | 38–51 |
| 3,000 | — | 57–58 | 55–68 |

The previous build required 79, 90 and 91 jobs at 1,000 openings. The revised build required 24, 29 and 28. The older benchmark checked cash alone when deciding to work. The revised test accounts for opening funds and uses a fixed local start date. These runs compare the overall experience, including that change in player behavior. A first late-game trial stopped at level 51 after 3,000 openings. Smoothing the curve above level 25, adjusting long-session XP and crediting sequential quests brought all three runs past 55.

A separate 10,000-roll sample per starter, including wear and pattern outcomes, returned mean estimated drop values of $0.97 on a $2.65 Kilowatt opening and $0.99 on a $2.72 Revolution opening. Both medians were $0.05. Rare drops skew the average, so the tutorial explains the downside before spending and Home suggests free Work when money is low. This sample cannot predict a particular player's returns.

## Verification

Run `node node_modules/vitest/vitest.mjs run src/simulation/careerEconomy/playthrough.test.ts --mode simulation` for the full catalog. Ordinary unit tests use a small fixture and a shorter playthrough.

Fresh isolated Chromium sessions covered onboarding through sale, opening cases and capsules, buying the first batch upgrade, applying a sticker on a mobile viewport, comparing prices, negotiating, claiming a purchase and creating a listing. Separate fixtures tested legacy sticker migration, 3D positioning, persistence and Prestige recovery. The economic simulation models one conservative strategy. It does not measure human enjoyment, full-catalog completion time or a market dominated by expert traders.
