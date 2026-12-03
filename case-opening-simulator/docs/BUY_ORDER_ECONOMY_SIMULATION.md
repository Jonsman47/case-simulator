# Buy Order economy simulation

Run with `npx vitest run src/simulation/buyOrderEconomy.test.ts --reporter=verbose`. The fixed virtual-market epoch and seed use real deterministic CSWEAR listings and the production reducer. This is a bounded regression sample, not a population-wide liquidity forecast.

| Strategy / scenario | Sample | Filled on first online tick | Cash reserved afterward | Actual spend | Finding |
| --- | ---: | ---: | ---: | ---: | --- |
| Low ceiling ($0.01) | 1 order, 3 requested | 0 | $0.03 | $0 | A seller above the ceiling is not bought. |
| Ceiling at one listing's asking price | 1 order, 3 requested | 1 | $8.64 | $2.48 | The fill paid the actual listing price, below the maximum. |
| Generous $100 ceiling | 1 order, 3 requested | 1 | $200.00 | $2.48 | Higher ceiling did not raise the price or create extra fills. |
| Ten simultaneous orders | 10 orders, 20 requested | 10 | $1,000.00 after matching | $25.29 | All acquired instance IDs were distinct; average paid was $2.529. One online tick took 185 ms in the latest sampled Vitest process. |
| Rare exact pattern mismatch | 1 order, 1 requested | 0 | $100.00 | $0 | An ordinary pattern was rejected. |
| Offline/reload replay | 1 order plus 1-hour offline state replacement | 0 offline | unchanged | $0 offline | No offline award; same processed tick after save/load did not add items. |
| Cancellation | 10 open orders after one tick | 10 retained | $0 after cancellation | $25.29 retained | Remaining reserve returned; acquired items and actual expense remained. |

The existing Career and early-game simulations cover common beginner purchases, experienced trading, employee behavior and long-run progression separately. The new simulation tests the buy-order cash invariant after every tested strategy: **available cash + reserved cash = starting cash − actual purchase prices**. The assertions also check distinct item instance IDs and a fill price at or below each order ceiling. The existing 24-hour resale hold and seller fee rules mean buying cannot be immediately flipped for guaranteed profit. No new NPC supply, fee, discount or case odds were introduced.

The sampled ten-order tick is below the ten-active-order cap. A 100-order benchmark is inapplicable because the command rejects the eleventh active order. Actual tick time varies with hardware and catalog state. The bounded 24-listing search window may underfill rare pattern orders; its exact distribution and long-term fill rate are not yet statistically established. Repeatable self-trading through buy orders is unavailable because matching examines NPC virtual listings and negotiated NPC overrides, not player-owned listings. Cross-tab cash growth remains an architectural risk where independent local saves fork; see the implementation report.
