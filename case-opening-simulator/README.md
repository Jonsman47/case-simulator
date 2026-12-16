# CS2 Case Opening Simulator

**Release candidate for private testing.** Read the [release decision and findings](docs/audit/03-release.md), [gameplay and service overview](docs/PUBLIC_RELEASE.md) and [setup, enrollment and restore instructions](docs/ONLINE_SETUP.md). Use Node.js 24.12 or newer. Run `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort` and visit `http://127.0.0.1:5173/online` for account play. Keep that origin for local saves. Static hosting alone cannot run account play.

The solo game includes 42 cases, 2,092 skins, 57 sticker capsules, trade-ups, inventory, collection tracking and CSWEAR. All CSWEAR sellers, buyers and negotiations are simulated. Players cannot send each other money, items or gifts.

## Saves and global rankings

- In Settings use **Download Save** to make a local JSON copy and **Load Save File** to restore one. Import replaces the solo career. Make a backup first. Weekly backup reminders and pre-prestige recovery are available.
- Solo play autosaves in this browser. Sign into an online account and use **Check cloud progress** in Settings to save or resume one private solo copy on another device. Choose which version to keep when there is a conflict.
- Account play at `/online` saves automatically on the server. Global rankings at `/leaderboards` use only server-recorded account XP. Public profiles are opt-in. Editing, importing or syncing a solo save cannot change these scores, balances or collections.
- VIP is cosmetic and credits are opt-in. There is no checkout. Administration requires an enrolled account ID and a separate secret for changes.

## Requirements

- Node.js 24.12 or newer
- npm 11 (the repository uses `package-lock.json` as its authoritative lockfile)
- About 220 MB of free space for generated CS2 images plus build output

## Clean installation

The large generated image set is intentionally not committed. A small checksummed manifest is committed instead, so a clean checkout can reproduce the exact required files. One 61 KB image whose original CDN object became regionally unavailable is committed as a documented bootstrap exception; the other 2,133 images remain generated.

```bash
npm ci
npm run assets:sync
npm run dev
```

Open the URL printed by Vite, normally `http://127.0.0.1:5173/`.

`assets:sync` downloads only missing or corrupt files and verifies all 2,134 images against their recorded sizes and SHA-256 checksums. Development and production builds run `assets:verify` first and stop with an actionable error if the image set is incomplete.

## Development commands

```bash
npm run dev                 # Verify assets, then run Vite with HMR
npm test                    # Run the Vitest suite
npm run typecheck           # Run TypeScript project checks
npm run lint                # Run ESLint
npx playwright install chromium
npm run test:online         # Compile the account catalog and run HTTP and database tests
npm run test:e2e            # Run Chromium critical-flow and responsive tests
npm run assets:verify       # Verify all generated case and skin images
npm run generate:pattern-lookups # Rebuild compact pattern lookup data
npm run update:pattern-prices -- --item "AK-47 | Case Hardened (Field-Tested)" --skin-id skin-5fd3ee42a6c4 --wear FieldTested
npm run build               # Verify assets, type-check, bundle, and generate the PWA
npm run verify:pwa          # Inspect the completed release output
npm run test:operator       # Exercise the built administration and supporter interface
npm run test:offline        # Confirm offline reload, one opening, persistence and reconnect on the built client
npm run test:built          # Run Playwright on the production bundle with temporary accounts
npm run verify:release      # Lint, test, build, and verify the PWA
npm run preview:prod        # Preview the production build locally
```

## Sticker capsules and inspection

Open **Cases → Sticker Capsules** for capsule licenses, loose stickers and the simulated market. **Inventory → Inspect in 3D** opens the model viewer and the sticker studio. CSWEAR offers read-only inspection and a stickered-only listing filter.

The [catalog notes](docs/STICKER_CATALOG.md) cover the 57 capsule pools, 1,196 sticker IDs, reference prices and odds. The [studio notes](docs/SKIN_STUDIO.md) explain the embedded model, local reconstruction, valuation, save compatibility and test coverage.

## CS2 catalog and assets

Runtime catalog data is generated into `src/data/generated/`. The corresponding binaries live in ignored `public/assets/cs2/` directories to avoid adding roughly 197 MiB of images to normal Git history.

The committed `src/data/generated/cs2-assets.manifest.json` contains each public path, source URL, byte size, and SHA-256 checksum. The sync tool retries Steam's equivalent CDN hostname where applicable, and the one regionally unavailable source is backed by its committed checksum-verified file. This gives clean installations and deployment jobs a reproducible image step without committing thousands of binaries.

To reproduce the current assets:

```bash
npm run assets:sync
```

To refresh the catalog from a newer ByMykel CSGO-API dataset:

1. Place the source JSON files in `../CSGO-API/public/api/en`, or update the ignored `asset-import.config.json`.
2. Optionally provide `../CounterStrike2Skins/images` as an image-only fallback.
3. Run `npm run import:cs2-assets`.
4. Review `src/data/generated/import-report.txt` and the regenerated asset manifest.
5. Run `npm run verify:release`.

The importer writes images into `public/assets/cs2`, regenerates skin/case/rarity modules, and records a manifest for later clean-checkout recovery. At runtime, the shared image component retries once and displays `public/assets/placeholder.png` if an individual image cannot load.

Public image and sound URLs are resolved through Vite’s base path. Root hosting and subpath hosting such as GitHub Pages therefore use the same generated catalog safely.

## Game mechanics notes

- New saves start at `$100`.
- Kilowatt and Revolution are open by default. Other priced cases require a one-time license.
- Case opening commits its economic transaction once, then runs an independent UI animation session. Notification clearing, route changes, cloud merges, and unrelated settings updates do not interrupt the active roll.
- The Collection Book opens to a two-page spread on desktop and a single page on phones. Browse skins, stickers or pinned goals, sort the cards, filter by source or rarity, and inspect any slot. A new discovery links directly from the opening results to its card. Selling a copy leaves its discovery in the book.
- **Guess the Music Kit** plays five MVP anthems from the player's installed CS2 music kits. Search by kit or artist to practice. Each correct answer increases the payout. Remaining Circuit Repair cooldowns transfer automatically. **Sort Boxes** supports dragging, tap-to-match and keyboard selection.
- On a static site, choose the local `Counter-Strike Global Offensive/game/csgo` folder when prompted. The game reads the music and artwork in this tab only. It never uploads the folder or stores media in the save. The quiz needs a compatible CS2 installation and folder access.
- For local Vite development, optionally set `CS2_GAME_DIR` in the ignored `.env.development.local` file to the absolute path of that same folder, then restart Vite. Use forward slashes on Windows. The optional reader accepts same-origin requests over HTTP on loopback only. See [music sources and verification](docs/ASSET_SOURCES.md#cs2-music-kit-playback).
- Work includes **Which Skin Costs More?** Each round compares two finishes of the same model at the market prices shown at the start of the round, without wear or pattern premiums. The fifth answer settles the job automatically. Returning players keep their Memory Circuit record in Stats and any remaining cooldown transfers to the new job.
- Market rows open a wear/edition price table and a paginated Pattern ID explorer. Cached provider observations are labeled as active listings; unsupported combinations remain clearly labeled simulator estimates.
- Market is the dedicated 2,092-skin price checker. CSWEAR is a separate simulated marketplace with live per-skin supply links, continuous virtualized listings, seven-day expiry, buying, negotiation, escrow, NPC offers, history, and shared acquisition reveals. Stable virtual identities, transaction state, bounded authoritative economic accounting, and bounded Career XP/rank state persist in v35 saves without storing the global offer population. Pre-v34 financial counters remain an explicitly incomplete baseline; transactions are never fabricated.
- Instant Sell pays 85% of each current estimate. CSWEAR charges a 1% seller fee on the agreed price. Career’s Fee Desk reduces it to 0.5% over five levels. Duplicate auto-sell can keep a custom number of highest-value copies while protected and exceptional items remain untouched.
- Settings expose implemented sound effects, animation, accessibility, market, save, cloud, theme, and notification behavior. Six language packs are available. See the release report for remaining language checks.
- Trade-ups validate current ten-item ordinary contracts and October 2025 five-Covert knife/glove contracts, use normalized float mapping and source-weighted outcomes, and intentionally allow value-negative attempts.
- Open 1, 2, 3, 5 or 10 cases by default. Career’s Larger Case Batches upgrade unlocks 15, 20, 25 and 30. Each case gets its own reel and values appear only at the reveal.
- Account play saves through the same-origin game server. Solo play stays separate, with a private cloud slot in Settings. Existing Supabase and mock accounts use the legacy solo sync path.

## Legacy solo environment variables

Leave Supabase keys unset on a new installation. They are only for older solo saves. See [Account setup](docs/ONLINE_SETUP.md) for the current service.

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
VITE_BASE_PATH=/case-opening-simulator/
```

See [Static solo hosting](docs/release-deployment.md), [performance budgets](docs/performance-budget.md), [Work rewards](docs/work-economy.md), [pattern sources](docs/pattern-reference-sources.md), [economy simulation](docs/economy-balance.md) and [legacy solo sync](docs/supabase-cloud-setup.md).
