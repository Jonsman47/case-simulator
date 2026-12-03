# Player-facing copy implemented in Prompts 2 and 3

## Prompt 3 selling copy

The product owner's Prompt 3 brief supplies the visible strings for the case results, instant-sale confirmation, Auto-Sell control and introduction, Market and CSWEAR descriptions, listing form, and three Help articles. The implemented labels include **Your Case Results**, **Estimated Value**, **Instant Sale Total**, **Cash You'll Receive**, **Auto-Sell On/Off**, **Recent Auto-Sales**, **List a Skin for Sale**, **Estimated Seller Fee**, and **Estimated Cash After Fees**. The full approved article bodies appear in `src/views/HelpCenter.tsx`.

The following mechanically necessary strings were added beyond the templates and remain for copy review: “Instant Sale Total changed. Review the new amount before selling.”, protected/resale-hold selection feedback, and partial-sale failure reporting. All amounts use committed game quotes or transactions.

### Approved Prompt 3 strings

| Surface | Approved text |
| --- | --- |
| Results | “Your Case Results”; “Choose which skins to keep, sell or list.”; “Select All”; “Deselect All”; “Select Unprotected”; “Inspect”; “[SELECTED] of [TOTAL] Selected”; “Selected Skins: [COUNT]”; “Estimated Value: [VALUE]”; “Instant Sale Total: [NET TOTAL]”; “Instant Sale Total is the cash you'll receive if you sell these skins now.” |
| Result actions | “Sell Selected”; “List on CSWEAR”; “Keep Selected”; “Continue”; “Open Another [COUNT]” |
| Sale review | “Sell [COUNT] Skins?”; “You'll receive [NET AMOUNT] immediately. These skins will be removed from your inventory.”; “Skins Selected: [COUNT]”; “Cash You'll Receive: [NET AMOUNT]”; “Cancel”; “Sell [COUNT] Skins”; “Sold [COUNT] skins for [ACTUAL AMOUNT].” |
| Inventory | “Manage Skins”; “Select skins to sell, protect or inspect.”; “Select Skins”; “Select All Visible”; “Clear Selection”; “Sell Selected”; “List Selected”; “Protect Selected” (last two are displayed only where supported) |
| Auto-Sell control | “Auto-Sell”; “Automatically sell skins that match the rules you choose.”; “Auto-Sell Off”; “Auto-Sell On”; “Set Up Auto-Sell”; “Change Rules”; “Turn On Auto-Sell”; “Turn Off Auto-Sell” |
| Auto-Sell introduction | “Spend Less Time Selling”; “Auto-Sell can automatically sell unwanted skins after you receive them. You choose which skins qualify. Protected skins stay safe.”; “Choose My Rules”; “Not Now” |
| Auto-Sell rules | “Automatically Sell”; “Keep These Skins”; “Minimum Rarity to Keep”; “Maximum Value to Auto-Sell”; “Keep StatTrak Skins”; “Keep Souvenir Skins”; “Keep New Discoveries”; “Always Keep Protected Skins”; “Preview Matching Skins”; “Recent Auto-Sales”; “Choose which skins Auto-Sell is allowed to sell. Anything outside your rules stays in your inventory.”; “Protected skins are never sold by Auto-Sell.” |
| Auto-Sell preview and activation | “Would Auto-Sell”; “Would Keep”; “Protected”; “Value Too High”; “Rule Doesn't Match”; “Turn On Auto-Sell?”; “Newly received skins that match your rules may be sold automatically. Review your rules before continuing.”; “Cancel”; “Turn On Auto-Sell” |
| Auto-Sell history and results | “Auto-Sold”; “Kept in Inventory”; “Auto-Sell Proceeds”; “Recent Auto-Sales”; “See which skins were sold automatically and how much cash you received.”; “Skin”; “Sale Price”; “Date”; “Reason”; “No automatic sales yet.” |
| Market | “Market”; “Check skin prices and compare what different items are worth.”; “Use the Market to research skins before buying, selling or collecting them.”; “Search Skins”; “How Are Prices Calculated?” |
| CSWEAR | “CSWEAR”; “Trade skins through a simulated marketplace.”; “Browse listings from simulated sellers, make offers and list your own skins for sale.”; “Unlike an instant sale, a listing might take time to find a buyer.” |
| Comparison | “Where Should I Sell?”; “Instant Sale”; “Get cash immediately for the amount shown.”; “CSWEAR”; “Choose an asking price and wait for a simulated buyer. Your final proceeds depend on the sale price and fees.” |
| Listing | “List a Skin for Sale”; “Skin”; “Estimated Value”; “Your Asking Price”; “Estimated Seller Fee”; “Estimated Cash After Fees”; “Listing Duration”; “You'll receive cash only when the listing sells.”; “While listed, this skin can't be used in a Trade-Up or sold elsewhere.”; “Create This Listing?”; “You're listing [ITEM NAME] for [ASKING PRICE]. You'll receive approximately [NET AMOUNT] after fees if it sells.”; “Cancel”; “Create Listing”; “Listing created.”; “Your skin is now available to simulated buyers.” |
| Buyer offers | “Buyer Offer”; “A simulated buyer offered [OFFER PRICE] for your skin.”; “Cash After Fees: [NET AMOUNT]”; “Accept Offer”; “Decline Offer”; “Counteroffer” (only supported actions are displayed) |
| Price terms | “Estimated Value”; “What this skin is estimated to be worth. It isn't a guaranteed selling price.”; “Instant Sale”; “The amount of cash you can receive immediately by selling this skin.”; “Listing Price”; “The price you're asking buyers to pay for your skin.”; “Buyer Offer”; “The amount a simulated buyer is currently offering.”; “Seller Fee”; “The amount deducted from a completed sale.”; “Net Proceeds”; “The cash you actually receive after applicable fees.” |

The approved Help articles “How Do I Sell Skins?”, “How Does Auto-Sell Work?” and “Market or CSWEAR?” are reproduced in `src/views/HelpCenter.tsx`. Their full bodies are kept there as the live source of truth.

### Approved Help articles

**How Do I Sell Skins?**

> Open Inventory and select a skin you want to sell.
>
> Sell Instantly gives you cash right away for the amount shown.
>
> You can also select multiple skins and sell them together.
>
> If you've just opened cases, you can select unwanted results and sell them without leaving the result screen.
>
> Auto-Sell can handle unwanted skins automatically according to rules you choose.
>
> After unlocking CSWEAR, you can list skins for sale and wait for simulated buyers.

**How Does Auto-Sell Work?**

> Auto-Sell automatically sells newly received skins that match your rules.
>
> You can choose which skins to keep and which ones to sell.
>
> Protected skins stay safe.
>
> Turn Auto-Sell on or off from Inventory or Cases.
>
> Check Recent Auto-Sales to see what happened.

**Market or CSWEAR?**

> Market helps you check and compare skin prices.
>
> CSWEAR is where simulated trading happens. You can browse listings, buy skins and list your own skins.
>
> Instant selling gives you cash immediately, while a CSWEAR listing may take time to sell.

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

## Prompt 4 approved copy now used

| Surface | Player-facing text |
| --- | --- |
| Rewards | “Collect Available Rewards”; “Collected [COUNT] rewards.”; “Quest Complete”; “You earned [REWARD].”; “Achievement Unlocked”; “Achievement Complete”; “Reward Added”; “Collect Reward”; “View Completed Achievements” |
| Notifications | “Notifications”; “Dismiss All”; “You're All Caught Up”; “No new notifications right now.”; “View Details” |
| Memory Circuit | “Watch the lights, remember the order and repeat the sequence.”; “Round [ROUND] of 3”; “Watch the sequence.”; “Your turn! Repeat the same order.”; “Correct! One more step has been added.”; “Not quite. The sequence was [ACTUAL SEQUENCE].”; “All 3 rounds complete!” |
| Diamond Miner | “Dig through the mine and collect valuable materials before your swings run out.”; “Break nearby blocks to explore the mine.”; “You can dig downward or sideways to reach new areas.”; “Plan your route — every swing counts.”; “Swings Left: [COUNT]”; “Current Earnings: [AMOUNT]” |
| Warehouse Rush | “Sort each box into the matching bin before time runs out.”; “Check the symbol on the box.”; “Drag it into the bin with the same symbol.”; “You can also use the keyboard controls shown on screen.”; “Correct!”; “Wrong Bin — Try the Matching Symbol” |
| Case licenses | “Unlock [CASE NAME]”; “Buy this license to unlock [CASE NAME]. You'll still pay for each case opening.”; “License Price: [PRICE]”; “Cash After Purchase: [AMOUNT]”; “Opening Cost: [PRICE PER OPENING]”; “Buy License”; “Not Now”; “New Case Unlocked!”; “You can now open [CASE NAME].”; “Open This Case”; “Explore Cases” |
| Reveals and upgrades | “Rare Drop Highlight”; “A rare item from this opening received a special reveal animation.”; “Quick Opening”; “Spend less time repeating opening animations.” |

Mechanically necessary status strings for individual upgrade levels and nondismissible action notifications remain listed in `COPY_REVIEW_REQUIRED.md` for owner wording review.

## Prompt 5: CSWEAR buying and buy orders

The new CSWEAR tabs use the approved **Buy Now** and **Buy Orders** names. The introduction reads: “Buy skins that are available now, or place an order and wait for a seller.” Its help text distinguishes immediate purchases from a waiting order with reserved money. Buy Now uses **Buy Available Skins**, **Quantity**, **Maximum Price Per Skin**, **Matching Listings**, **Total Cost**, **Cash After Purchase**, **Review Purchase**, and an itemized **Buy [COUNT] Skins?** confirmation. Fewer available listings are reported with the actual count and a **Create Buy Order for [COUNT] More** link.

Buy Orders uses the approved **Create a Buy Order**, **Skin to Buy**, **Quantity Wanted**, **Maximum Price Per Skin**, **Condition**, **Edition**, **Pattern Requirements**, **Cash to Reserve**, **Available Cash After Reservation**, and **Place This Buy Order?** labels and copy. Its management section uses **My Buy Orders**, **Active**, **Completed**, **Cancelled**, **Partially Filled**, **View Details**, **Average Price Paid**, **Reserved Cash Remaining**, **Cancel This Buy Order?**, and the release receipt. The six approved beginner steps from “Two Ways to Buy” through “Track or Cancel” are replayable. Help and the glossary use the approved buying and reserve descriptions. Values shown in production derive from committed prices and order state. Additional mechanics-specific strings requiring owner review are listed in `COPY_REVIEW_REQUIRED.md`.
