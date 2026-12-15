# Career upgrades

The [live catalog](../src/career/careerUpgrades.ts) has 23 purchasable upgrades. Choose any combination of paths. Activity XP and level qualify a player for purchases and are never spent. Only the first level of a prerequisite is required. Each purchase costs the base price multiplied by 1.55 to the power of the current upgrade level, rounded to cents. The totals below include every level before transition credits.

| Upgrade | Career level | Path XP | Requires | Levels | First | Total |
|---|---:|---:|---|---:|---:|---:|
| Quick Opening (`case-opening.presentation-drive`) | 2 | 0 | — | 3 | $12 | $59.43 |
| Larger Case Batches (`case-opening.batch-controls`) | 3 | 0 | — | 4 | $28 | $242.94 |
| License Saver (`case-opening.capacity-brake`) | 5 | 120 | — | 3 | $24 | $118.86 |
| Operator Batching (`case-opening.operator-batching`) | 15 | 350 | case-opening.batch-controls | 3 | $90 | $445.73 |
| Fee Desk (`trading.fee-desk`) | 3 | 0 | — | 5 | $2 | $28.90 |
| Listing Capacity (`trading.listing-capacity`) | 15 | 30 | — | 5 | $48 | $693.53 |
| Scout Watchlists (`trading.scout-watchlists`) | 35 | 100 | — | 5 | $100 | $1444.84 |
| Scout Coverage (`trading.scout-coverage`) | 35 | 150 | — | 5 | $120 | $1733.81 |
| Storage Cases (`collecting.storage-cases`) | 4 | 80 | — | 5 | $36 | $520.14 |
| Trophy Expansion (`collecting.trophy-expansion`) | 6 | 150 | — | 5 | $32 | $462.34 |
| Specialist Throughput (`trade-ups.specialist-throughput`) | 35 | 90 | — | 4 | $115 | $997.79 |
| Candidate Scanning (`trade-ups.candidate-scanning`) | 35 | 90 | — | 4 | $90 | $780.88 |
| Safe Auto-Execution (`trade-ups.safe-execution`) | 40 | 350 | — | 3 | $175 | $866.69 |
| Training Plans (`business.training-plans`) | 15 | 0 | — | 5 | $14 | $202.28 |
| Operations Scheduler (`business.scheduler`) | 16 | 20 | — | 5 | $55 | $794.66 |
| Operation Batching (`business.operation-batching`) | 18 | 60 | — | 4 | $48 | $416.47 |
| Warehouse Racks (`business.warehouse-racks`) | 20 | 100 | — | 5 | $130 | $1878.29 |
| Listing Infrastructure (`business.listing-infrastructure`) | 23 | 140 | — | 5 | $80 | $1155.87 |
| Overhead Controls (`business.overhead-controls`) | 25 | 160 | — | 5 | $8 | $115.59 |
| Operating Desk (`business.operating-desk`) | 35 | 0 | — | 3 | $120 | $594.30 |
| Scout Network (`business.scout-network`) | 39 | 200 | — | 4 | $180 | $1561.75 |
| Contract Lab (`business.contract-lab`) | 42 | 250 | — | 4 | $200 | $1735.28 |
| Junior Trader Desk (`business.junior-desk`) | 55 | 300 | — | 4 | $240 | $2082.33 |

The older 95-entry registry remains in code for save compatibility. Retired investments on eligible old saves use their original 1.72 growth factor to compute a one-time purchase credit. Existing batch levels still increase the limit by five. The former capacity reserve now reduces license costs. See [progression and playtest notes](PROGRESSION_PLAYTEST.md) for the reasoning and measurements.
