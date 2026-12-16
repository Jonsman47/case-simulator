# Release audit 2 · Repeat play on a clean database

**16 December 2026** · New compiled client and server catalog, a different origin, new browser storage and a new memory-only database. The roles of the two test players were reversed. This was an independent run by the same reviewer. It was not a second human assessment.

## What changed in play

The fresh $100 wallet now reconciled immediately. The first opening showed $1.15 paid and $3 in rewards. The next screen explained $1.15 in opening funds. Blue, red, yellow and green boxes yielded exactly one $20 payout. There was one exit while working and one on completion. The second opening charged no cash, consumed $1.15 of funds and paid $2. A sale preview and confirmation both showed $0.10. The wallet moved to $123.95. I switched to Revolution, unlocked Quests at three, reached Case Licenses at five and followed Explore Home. Community led to Online play.

On PixelQA, I picked 10, 81, undid the second choice and finished with 10, 38, 62, 64, 81. One shift paid $5. A $1.69 case advertised and delivered 16 XP. A fresh MapleQA could see PixelQA at 26 XP. Back restored both the board and a filtered search for “ixel”. I returned to PixelQA, previewed a $0.03 sale, settled it, checked the ledger and verified the sold design remained in the book. I claimed $3, opened an $0.08 capsule and two $1.86 cases, reached level two and saw four book entries but only three held. The next shift required 97, 77, 31, 26, 22. Finishing once left $7.54 and 73 XP, also visible on the public board.

## Checks and newly observed problems

The first automated pass found one test error. A search result omits the numeric rank, so the assertion now compares the same public profile and XP after accounting for the prefix. The rerun passed nine scenarios including all six entry languages, cloud recovery, stale network handling, saved settings, color controls and reset cancellation. The focused save and player-experience run passed 32 assertions grouped as tests. The first API run passed ten tests including its subtests.

| ID | Priority | Finding | Correction and follow-up |
| --- | --- | --- | --- |
| B1 | P2 | After Start, a two-minute clock briefly read 121 s. A cooldown showed 61 s. Switching tabs restarted interpolation from an old snapshot. | Anchor time to the receipt of the server response, carry it across tabs, and test the upper bound. The server alone controls settlement. |
| B2 | P1 | Inventory search was conditional on having over 12 items. Selling down from 13 could leave a filter active with no input to clear it. | Keep an active filter visible. Exercise the transition with real component state. |
| B3 | P2 | The ledger showed raw operation keys and $-1.69. Rarity exposed MilSpec. Empty trophies were unexplained. | Format negative amounts, name common actions, humanize rarities and explain automatic trophy selection. |
| B4 | P2 | Level two was easy to miss. In a long catalog the reveal can land above the visible area. | Announce newly unlocked choices, reveal within the viewport and preserve selection while switching between cases and capsules. |
| B5 | P2 | Six unread indicators followed the short introduction, although only one needed action. | Keep passive updates in the inbox. During early guided play, reserve navigation badges for decisions or claims. |
| B6 | P1 | An administrator inspection was capped at the latest 1,000 items including sold records. A long-term holder could lose access to their oldest item in the panel. | Prefer held items and offer exact serial lookup through authorized inspection. Exercise with a long account history. |

A paid-membership sandbox remains out of scope while checkout is deferred. This run checked the entitlement path separately from any purchase. Remaining launch conditions and final reruns belong in the [release report](03-release.md).
