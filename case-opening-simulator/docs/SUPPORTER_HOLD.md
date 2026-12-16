# Supporter payments are on hold

The current release contains **no purchase option**. There is no checkout, paid package, payment endpoint, billing credential, subscription webhook, Discord grant or background billing job. A privileged operator can assign a time-limited cosmetic entitlement for testing. This is separate from billing. The default profile and credits settings are private.

## Decision before engineering

The proposal is a fixed $4.99 per month for nontransferable cosmetics. Do not sell cases, random outcomes, entry to random draws, virtual items, currency, storage, XP, reduced cooldowns, fees or improved odds. Never allow real-money exchange, cash-out or Steam asset transfers.

The [Tebex acceptable use policy](https://www.tebex.io/terms-creator-agreement/acceptable-use-policy) addresses rights, chance-based purchases, cash-convertible rewards and packages with no deliverable. A cosmetics-only plan does **not** establish eligibility for a case simulator. There is no written eligibility determination. No one has been contacted.

If the owner decides to revisit payments, prepare the game URL, screenshots, price, exact benefits, free currency sources, odds disclosure, simulated CSWEAR economy, absence of player transfers and no-cash-out rules. Ask Tebex in writing whether this exact game and plan can be accepted. Include the asset permissions and ask about any jurisdictional limits. Stop if eligibility is denied or unclear.

Under section 11 of the [creator agreement](https://www.tebex.io/terms-creator-agreement), an individual needs contractual capacity and must be at least 18. If those conditions are unmet, an eligible person must enter into the agreement on the creator’s behalf. A parent or guardian may need to handle this. Use only accurate ownership, tax, identification and payout details through the official [compliance process](https://www.tebex.io/terms-creator-agreement/compliance-policy). Do not share identity documents or keys in chat.

## Future implementation checklist, after approval

1. Recheck current policy, regional availability and platform support. Obtain written game eligibility and the owner's explicit authorization. Complete account verification. Configure a test-only [recurring package](https://docs.tebex.io/creators/tebex-control-panel/payments-overview/recurring-payments), a clear renewal and cancellation policy, tax display, support contact and privacy disclosures.
2. Use the [official checkout API](https://docs.tebex.io/developers/headless-api/endpoints) on the server. Create a purchase intent bound to a logged-in immutable account UUID. Store a random, single-use reference, package ID, price, currency and provider basket ID. Ignore names, URLs and client claims as proof of purchase. A return page cannot grant access.
3. Isolate billing credentials and records from public game responses. Implement the [documented webhook validation](https://docs.tebex.io/developers/webhooks/overview) with raw bytes, SHA-256, HMAC-SHA256 of the hexadecimal digest, constant-time signature comparison, validation responses, provider origin checks and event-ID deduplication. Reconcile package, paid state, amount and account binding on the server before entitlement changes. Recheck provider requirements at implementation time.
4. Record provider payments and operator grants separately. Project the valid paid-through date from verified events. A cancellation request stops renewal while valid paid time remains. Handle refund, dispute, chargeback, reversal and expiration with reconciliation for delayed and out-of-order events. Never add currency or modify game inventory. Provide the authenticated customer with the official management flow.
5. Exercise test-mode activation, duplicate delivery, wrong account, delayed events, recovery, renewal, cancellation, refund, dispute, end of term and support overrides. Recheck that credits are opt-in and contain only usernames. Discord would require a separately consented account link and role removal on expiry.
6. Obtain a fresh explicit decision before switching any credentials, publishing a store or enabling live checkout. No credentials or payment setup are required for the current game.
