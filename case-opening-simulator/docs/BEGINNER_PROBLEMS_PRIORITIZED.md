# Preserved beginner findings — simulation canceled

All five problems below were observed during about 20 minutes of browser use from a preexisting save. The six-hour review and full prioritization were canceled. No playtest finding was automatically redesigned or fixed.

## BEGINNER-001 — Session statistics contradict observed play

Time: ~20 minutes. Location: Statistics & Career History. Severity: HIGH. Category: BUG. The player wanted to understand progress after seven case openings and eight Work games. The UI showed `ACTIVE THIS SESSION 0m`, `SESSION CASES 0`, `SESSION NET $0.00`, `AVERAGE PACE 600/h` and `AVG NET / HOUR $13,090.20`. This made the session numbers untrustworthy. Browser observation is supported by final visible totals of 10 lifetime cases, $131.31 Work income and 1,722 XP; the save was preexisting. Developer root cause is unverified. Reproduce with a clean save, then correct session counters and zero-duration rate handling. Confidence: LIKELY, pending controlled reproduction.

## BEGINNER-002 — Case result cost omits Opening Funds

Time: ~5 and ~15 minutes. Location: case result summary. Severity: MEDIUM. Category: UNDERSTANDING. The player wanted to see the cost of opening. `OPENING COST $0.00` appeared after $2.72 Opening Funds paid; later `$2.47` appeared for five cases costing $13.25, with $10.78 Opening Funds applied. The player could read this as the total case price. The label appears to use wallet cash cost only; developer diagnosis needs source confirmation. Show total cost, funds used and wallet cost separately after owner review. Confidence: CONFIRMED UI observation; impact needs human validation.

## BEGINNER-003 — CSWEAR exposes implementation text

Time: ~8 minutes. Location: CSWEAR skin page. Severity: MEDIUM. Category: UI. While comparing offers, the player saw: `Visible rows are generated from the deterministic full-population index and virtualized. The complete offer population is never allocated in memory.` This did not help a newcomer judge an offer. Root cause is untraced. Replace with player guidance after owner copy review. Confidence: CONFIRMED visible text; impact is a simulated judgment.

## BEGINNER-004 — Memory Circuit completion message is stale

Time: ~10 minutes. Location: Work > Memory Circuit. Severity: LOW. Category: UI. After the final round, the game said `CORRECT! ONE MORE STEP HAS BEEN ADDED.` while the job had ended and cooldown began. The player expected another step. Root cause is untraced. Show completion text on the final round. Confidence: CONFIRMED visible text.

## BEGINNER-005 — Tutorial quest target briefly misses

Time: first five minutes. Location: Inventory tutorial quest step. Severity: LOW. Category: UI. The UI briefly said `Can't find this button? The screen may have changed. Try opening the highlighted section again, or skip this step.` The `Go to quests` fallback worked. Root cause is untraced. Reproduce on a fresh save and make the target reliable. Confidence: NEEDS HUMAN VALIDATION.

## Browser action blocker

Automatic approval review rejected confirmation of an instant sale because it considered simulated item removal irreversible and insufficiently authorized. The player canceled and retained the item; there was no retry. This is a review limitation, not a game defect.
