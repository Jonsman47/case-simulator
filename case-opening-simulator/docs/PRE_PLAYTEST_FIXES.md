# Pre-playtest fixes — work in progress

## Bulk CSWEAR listing

Inventory selection and single/multi-case result selection now carry exact instance IDs to a multi-skin editor. The editor uses current item valuation for suggested prices, shows each skin's condition, float, edition, fee and estimated proceeds, accepts individual asking prices and a percentage adjustment, and requires a review step. Listing is one atomic reducer action: duplicate request IDs are ignored; missing, duplicate, protected or held skins, invalid prices and over-capacity batches fail without partial escrow. A successful batch moves every selected instance into player listing escrow without crediting cash. Manual player listing capacity is now 100 active listings; this is a new cap and needs product review.

The single-item action delegates to the same authority. Existing player listing settlement remains responsible for seller fees and cash credit after a sale. The listing interface describes proceeds as estimates, not guaranteed cash.

Browser captures: [desktop editor](screenshots/bulk-listing-desktop.png) and [375px mobile editor](screenshots/bulk-listing-mobile.png), taken during a passing ten-case result journey with a test-only CSWEAR unlock fixture.

## Numerical upgrade UI

Career cards now use the approved labels Current Effect, Next Level, Maximum Level, Upgrade Cost and Unlock Requirement. No upgrade mechanics or purchased levels were changed.

## Performance fix

Feature-unlock checks previously copied a growing eligible trade-up group on every item. The grouping now appends to each local group. A matched 15-repetition Node/Vitest benchmark at 1,000 items fell from 1.838 ms median / 5.157 ms worst to 0.285 ms median / 0.542 ms worst. This is a narrow improvement; browser freezes remain uninvestigated. See PERFORMANCE_AUDIT_FINAL.md.

## Verification repairs

The optional Work guide's placement now reserves enough height for wrapped mobile copy; its 320×568 Playwright check passes. Sale unit fixtures now start with explicit empty daily challenges, avoiding date-dependent $4 rewards in tests that intend to measure only sale proceeds. Tests that exercise daily challenges still supply them explicitly. Gameplay challenge rewards were not changed.

## Verification completed

- TypeScript passed.
- ESLint passed.
- Vitest: 593 tests passed, including atomic ten-item listing, replay, stale selection, duplicate IDs, protection, resale hold, price and capacity checks.
- Production build and PWA release verification passed.
- A first-session Chromium Playwright journey and the ten-case bulk-listing journey passed using installed system Chrome. One full development-mode suite run produced 88 passes and two failures; the two failed journeys passed after targeted fixes. A later full rerun hit browser/server timeouts, and a production-build rerun was stopped after its first test timed out. The complete suite has **not** passed in one final run.
- Final targeted regression pass: 12 listing/feature-unlock unit tests, TypeScript, and the ten-case bulk-listing Playwright journey against the production preview. The large-inventory feature-unlock test checks that grouping leaves owned items unchanged. Full CI verification is pending the push.

## Known limitations and unfinished work

- The new 100-listing cap is not tied to Career upgrades; the existing Listing Capacity upgrade explicitly changes the Sales Assistant ceiling only.
- A browser production performance baseline and matched after traces have not been obtained; the measured grouping improvement does not explain the reported one to two second stalls.
- The 95-upgrade inventory found 72 definitions without an identified runtime consumer. The other 23 need individual gameplay and balance review; no upgrade effect has been changed.
- The owner canceled the six-hour beginner simulation. A shorter browser session's observations are preserved in the beginner documents.
- Playwright's bundled Chromium and Firefox could not be downloaded because `cdn.playwright.dev` did not resolve in this environment. System Chrome works with loopback access.
