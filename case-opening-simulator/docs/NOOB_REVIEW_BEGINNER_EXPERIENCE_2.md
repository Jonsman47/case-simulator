# Beginner experience, Prompt 2

Status: locally verified; GitHub CI confirmation pending. Remaining product-owner copy decisions are recorded separately.

## Implemented

At least 50 discrete core descriptions were added or revised: 17 page purpose sentences, 13 tutorial steps, six practice lessons, three quest descriptions, six Work instructions and five specialization descriptions. Help articles, action labels, upgrade-card labels and contextual explanations add further changes beyond that conservative count.

- Rewrote the existing spotlight tutorial's welcome, cash, case, result, inventory, quest and Work steps with the supplied beginner copy. The selling step points at the real instant-sale action and confirmation quote; selling or choosing Keep My Skin advances the guide. Existing event gates, replay, pause, skip and saved progress remain.
- Added a reusable float scale to skin inspection. It uses the authoritative wear ranges in `src/utils/wear.ts`, shows the owned item's float and wear label, and explains that float is not ongoing damage. Static artwork is not presented as a true wear comparison.
- Added an isolated, replayable six-step Trade-Up practice with illustrative $10 inputs and $18/$4 results. It has no game-state dispatch and can be entered through Help before the real Trade-Up unlock.
- Changed the real Trade-Up page's first sentence and actions to explain the purpose and lead to practice or the contract. The existing real odds, analysis, negative-return choice and exact-once transaction path are unchanged.
- Added three early quests: Earn Your Way, Back for More and Growing Collection. They use existing authoritative Work, manual-opening and discovery counters and existing exact-once claiming.
- Expanded Help and added a practice link. Added the approved short purpose sentence to all 17 main feature pages, with longer explanations behind How It Works where appropriate. Career upgrade cards now expose current, next, cost and requirements without expanding each card.
- Cases now shows the approved low-cash guidance and direct Work and Inventory routes when no currently available case can be afforded. Market, Career and real Trade-Up filters gained visible labels.

## Economy and save safety

No case odds, item values, trade-up formula or save schema were changed. The three new lifetime quests use existing reward mechanics, with 45/70/70 Career XP and 0.5/1/1 Opening Funds respectively: at most 185 Career XP and $2.50 restricted Opening Funds once per lifetime. Practice items, prices and results are illustrative and never enter the save. The 500-run-per-playstyle early-game simulation passed its six scenarios; at 15 minutes its fresh-beginner average was 7 cases, $105.68 cash, 5.75 discoveries and 4.06 available quests, with no bankruptcy or repeated rewards. The separate large Career simulation passed 300,000 sampled careers and 500,000 case samples; those model results are regression evidence, not a human first-hour observation.

## CI dependency audit follow-up

The first push passed 568 CI unit tests but stopped at the production dependency audit because the lockfile resolved React Router 7.18.4. The upstream advisories identify 7.18.5 as the patched 7.x release. `react-router-dom` and `react-router` now resolve to 7.18.7; the local `npm audit --omit=dev --audit-level=high` reports zero vulnerabilities. The release and browser gates are being rerun on this dependency-only change before the follow-up push.

## Knife odds

The authoritative standard weapon-case weights in `src/data/officialDropOdds.ts` are 125:25:5:1:0.4. Rare Special probability is `0.4 / 156.4`, or about 0.25575%. `officialDropOdds.test.ts` checks all 42 imported standard cases and 500,000 seeded openings within 4.5 standard deviations. A separate 200,000-opening seeded run observed 471 Rare Specials from the knife-only CS:GO Weapon Case and 521 from the glove-only Glove Case, against 511.5 expected for each (within statistical variation). This confirms both pools can produce their respective rare items. Display parity across every opening mode and event interaction still requires verification.

## Verification and limitations

The final full Chromium run passed 76/76 journeys. The last source change widened the 320px and 375px practice cards; its focused browser rerun passed 2/2 tests. The final `verify:release` gate passed 568/568 unit tests in 101 files, lint, production build and PWA verification of all 2,134 CS2 images. TypeScript also passed standalone. Career and six-playstyle economy simulations passed. The 390px Work screenshot at `e2e/responsive.spec.ts-snapshots/main-mobile-390-chromium-win32.png` was inspected and shows a readable heading, purpose and eight job cards without clipped controls. The 320px and 375px practice screenshots were refreshed and inspected after the final layout change; the saved-state browser test confirms practice did not change inventory, money, Career, quests, achievements or statistics. GitHub CI is pending.

Some input labels, the real Trade-Up's dense analysis area, and descriptions without approved templates still need product-owner review; they are itemized in `COPY_REVIEW_REQUIRED.md`. The 95-upgrade factual review is recorded in `UPGRADE_COPY_REVIEW.md`; descriptions without approved templates have not been independently rewritten. The nine requested journeys have automated coverage as mapped below, but no human beginner comprehension playtest has been run for this update.

## Responsive evidence

Trade-Up practice was captured at 320×568, 375×812, 768×1024, 1280×720, 1366×768 and 1920×1080 in `docs/screenshots/trade-up-practice-<width>.png`. The saved images were inspected at 320, 375, 768 and 1920 pixels. All six captures showed the action buttons and complete explanatory text without horizontal overflow. The full Chromium regression also checks Work, Cases and Trade-Ups at those six sizes; its card-layout tests cover standard and Large Text. A 320px installed Firefox smoke check confirmed that practice rendered without horizontal overflow. Light Mode and reduced-motion behavior are covered by the existing mobile notification browser journey. This is a functional and visual browser review, not a physical-device or human beginner playtest.

## Beginner journey coverage

| Requested journey | Automated evidence |
| --- | --- |
| A — First 10 Minutes | `first-session-audit.spec.ts` and the real-opening tutorial journey in `home-tutorial-unlocks.spec.ts`. |
| B — Keep the First Skin | The tutorial offers Keep My Skin; `home-tutorial-unlocks.spec.ts` follows this path. |
| C — Earn More Money | The new zero-cash case-page journey checks Work and Inventory routes; the first-session journey completes a Work round. |
| D — Trade-Up Practice | `beginner-practice.spec.ts` completes and replays the demo and compares saved inventory, cash, Career, quests, achievements and statistics. |
| E — Real Trade-Up | `core.spec.ts` executes an actual ten-item Trade-Up and verifies result, history and persistence. |
| F — Early Quests | Quest unit tests and `core.spec.ts` verify progress and exact-once claims; the early-game simulation tracks available quests and repeated rewards. |
| G — Upgrade Understanding | The Career browser journey buys and persists an upgrade; cards display current and next values, cost and requirements. This does not substitute for a human comprehension check. |
| H — Help | Help search, article display, contextual Float help and the practice route have browser coverage. |
| I — Existing Player | Legacy save, quest, Prestige and feature-unlock browser journeys verify continued access and progress. |
