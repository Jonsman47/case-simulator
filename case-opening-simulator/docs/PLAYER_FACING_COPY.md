# Player-facing copy implemented in Prompt 2

The approved source is the product owner's Prompt 2 brief. The UI currently implements these introductions:

| Feature | Purpose sentence |
| --- | --- |
| Home | Continue opening cases, earn money and work toward your next unlock. |
| Cases | Spend money to open cases and receive random skins. |
| Inventory | View, inspect, sell and manage the skins you own. |
| Work | Play short minigames to earn cash without spending money. |
| Collection Book | Discover skins and track how much of each collection you've completed. |
| Market | Explore skins and check their estimated prices. |
| CSWEAR | Buy and sell skins through the simulated player marketplace. |
| Events | Temporary events can change prices, rewards or other gameplay conditions. |
| Business | Hire employees to handle repetitive tasks while you focus on playing. |
| Career & Upgrades | Earn experience, level up and improve the way you play. |
| Quests | Complete gameplay objectives to earn rewards and unlock new opportunities. |
| Trade-Ups | Exchange 10 compatible skins for one skin of a higher rarity. |
| Prestige | Start a new career run to earn permanent progression benefits. |
| Achievements | Track milestones you've reached throughout your career. |
| Trophy Room | Showcase your favorite and most valuable skins. |
| Statistics | See how much you've earned, spent, opened and collected. |
| Help | Learn how the game works, from your first case to advanced trading. |

The tutorial uses the approved welcome, money, case, result, inventory, selling, quest and Work text in `src/components/OnboardingTutorial.tsx`. Practice lessons and illustrative values are in `src/components/TradeUpPractice.tsx`. The float explanation is in `src/components/FloatScale.tsx`; wear thresholds come from `src/utils/wear.ts`. Glossary definitions remain centralized in `src/data/glossary.ts`.

This is an inventory of implemented copy, not an assertion that the full supplied copy has been applied.
