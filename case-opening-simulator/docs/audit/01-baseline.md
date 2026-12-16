# Release audit 1 · What goes wrong in play

**Scope** · Windows, Chromium, loopback production preview, 15 December 2026. Starting point was the working candidate on top of `9a27ea5`, including the unpublished onboarding and account changes. These observations precede the corrections in this branch.

**Verdict** · Hold. The solo game already has a distinct identity. The first collection entry, the decision to keep a low-value favorite, and a short job that pays reliably worked better than asking a novice to learn a market first. Online offers a much smaller collection loop. It needs to explain its boundaries, handle interruptions, and make the result of a decision easier to understand.

## Observed sessions

I drove the website with ordinary browser actions. A temporary API used an in-memory database. I used separate logins, then checked device separation with isolated browser contexts. No public player or payment account participated.

* Fresh solo. A $1.15 Kilowatt opening from $100 produced a design valued at $0.04. A sale preview offered $0.03. Cancel left the design intact. Keeping it, intentionally choosing the wrong dock, then sorting all four earned $20. The wallet moved from $101.85 to $121.85. I found the discovery in the book of 2,092 entries, returned home, and sold it once for $121.88.
* MapleQA. A wrong order earned nothing. After Reset, 32, 79, 83, 91 and 94 paid $5 and 10 XP. A daily claim added $3. One $0.08 capsule left $7.92 and 11 XP. Publication was opt-in.
* PixelQA. A new private player saw MapleQA at 11 XP. The public card showed a level, one opening, zero sales and one shift. The wallet, collection, session and recovery material were absent. Browser Back then returned to solo instead of the board.
* Earlier runs supplied a [browser inventory](../release-evidence/browser-results.json), [economy simulation](../release-evidence/simulations.json), [first screen](../release-evidence/first.png) and [account view](../release-evidence/profile.png). These are comparison material, separate from the final reruns.

## Findings and disposition criteria

P0 blocks public launch. P1 needs correction before recommending the candidate. P2 affects clarity or recovery. P3 is a remaining quality opportunity. Ratings are editorial judgments on a ten-point scale, not a percent of tests passed.

| Area | Score | Evidence and priority | Cause and correction to verify |
| --- | ---: | --- | --- |
| First minutes | 7 | A1 · P1. Paying $1.15 appeared to create $1.85. The next price could be $0. | The compact reveal discarded the opening receipt. Show actual cost, automatic awards and applied funds alongside the decision. |
| Work and return paths | 7 | A2 · P2. While sorting, the page still offered another Work link, items and exits. | Separate the active job from the discovery shelf. Preserve one obvious way to finish or leave. |
| Navigation | 5 | A3 · P1. Open a public row, then Back. The whole online view disappears. | The tab and selected ID lived only in component state. Route tabs and profiles, retain search, and test Forward and reload. |
| Online reliability | 5 | A4 · P1. Interrupt the status request after login. A green cloud indicator survives the failure. | The cached snapshot doubles as connection status. Distinguish stale information, disable uncertain actions and test reconnection. |
| Account isolation | 7 | A5 · P1. A delayed sign-out from another account can revoke the new session. | Logout consumes the current cookie without checking the initiating player. Bind intent to the account, including tab changes. |
| Ranked play | 6 | A6 · P2. Wrong tickets force a full restart. Every round has the same instruction. | Add a reversible last pick, a visible timer and varied objectives with the same server-enforced pay. Check fairness across case and capsule prices. |
| Administration | 7 | A7 · P2. A positive timestamp still reads as active after expiry. | The interface checks truthiness. Compare with authoritative time. Check recovery and item adjustments separately. |
| Saves and continuity | 7 | A8 · P1. A fractional version can select the wrong migration. An incompatible cloud copy can obstruct a future upload. | Reject malformed envelope versions, bound server uploads and provide a safe recovery path without silent overwrites. |
| Long-term solo economy | 7 | A9 · P3. A $1.15 case had a $0.05 median in the seed study. Five mastery tiers modeled 55.67 hours cumulatively. | Make risk, earning and discovery clear. Avoid a blanket increase in drops. Measure again and distinguish modeled hours from actual retention. |
| Launch and rights | 3 | A10 · P0. File checksums do not grant publication rights. Paid integration is intentionally absent. | Keep publication and checkout on hold. Separate operational prerequisites from software results. |

## Audiences and limits

A newcomer needs to see a cost and a consequence. A casual player benefits from reliable short earnings. A knowledgeable collector will want item details, exact odds, favorites and the freedom to skip guidance. Completionists benefit from permanent discoveries but may find rare series slow. Competitive players need ranks earned on the server and recovery that cannot grant currency. Mobile players need reachable actions, reflow and reliable Back. These are hypotheses informed by play, not a human research panel.

This assessment does not certify every random outcome, device, language nuance, third-party media right or production host. The next checks must include independent runs on fresh data, old saves, mobile input, failure recovery, a complete build and remote CI.
