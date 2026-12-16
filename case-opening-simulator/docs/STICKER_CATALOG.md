# Sticker catalog

The simulator includes 57 complete capsule pools with 1,196 distinct tradable stickers. The selected sets span the original Sticker Capsule, both EMS Katowice 2014 pools, community releases and several generations of tournament designs. Multiple tournament pools can award the same logo. This selection keeps each market ID in exactly one pool so a single sticker has one price and one saved identity.

## Metadata and artwork

The supplied [ByMykel CSGO-API](https://github.com/ByMykel/CSGO-API) snapshot at manifest `9084223690997339133` supplies IDs, names, rarities, pool membership, market hash names and Steam image references. [Sticker Capsule 2](https://csgoskins.gg/containers/sticker-capsule-2) and [EMS Katowice 2014 Legends](https://csgoskins.gg/containers/ems-katowice-2014-legends) are useful pool cross-checks. The [MIT notice](../public/licenses/CSGO-API.txt) covers the API software. Valve and the respective rights holders retain the artwork and marks.

The source snapshot retains its Steam image references. The Vite development server can fetch allowlisted PNGs on the same origin. Compiled releases make no sticker requests to Steam, including for old saves that stored those URLs. A build checks public/sticker-art for supplied, rights-cleared PNG files named by catalog ID, such as sticker-37.png and crate-4015.png. Run the build again whenever this set changes. Without a local file the catalog, market and inspector render original numbered emblems. Capsule details and the inspector identify the substitutes. Display art does not enter the serialized inventory, affect odds or produce rewards.

For NPC artwork placements, the 1,422 compatible local PNGs were sampled inside their tight alpha ≥ 32 bounds. Each of the 35 families uses five separated centers on a 240 × 160 normalized grid. Every selected center was opaque at alpha ≥ 128 across that family's sampled finishes.

## Pricing and odds

The 14 December 2026 USD snapshot uses public [CSFloat](https://prices.csgotrader.app/latest/csfloat.json), [BUFF163](https://prices.csgotrader.app/latest/buff163.json) and [Skinport](https://prices.csgotrader.app/latest/skinport.json) listings aggregated by CSGO Trader. The reference price is the median of three positive asks or the lowest available ask when fewer than three exist. Prices can differ from completed trades, especially for infrequently listed collectibles. Gameplay simulates subsequent fluctuations locally. License and opening charges are separate simulator calculations.

The [capsule odds table](https://counterstrikewiki.com/Case_Odds) gives relative weights of 125, 25, 5 and 1 for High Grade through Extraordinary. A capsule uses only its available grades. In [Team Roles](https://cs2owl.gg/capsules/team-roles-capsule/simulator), for example, High Grade and Exotic retain a 25 to 1 ratio. Each sticker in a grade is equally likely.

## Refresh

With the source folder from `asset-import.config.json` available, run `node scripts/updateStickerCatalog.mjs` to refresh reference prices. The importer validates all pools and market quotes before writing `src/stickers/catalog.generated.json`. To replay saved quotes offline, pass a directory containing `sticker-prices-csfloat.json`, `sticker-prices-buff163.json` and `sticker-prices-skinport.json`. Run `npx vitest run src/stickers/catalog.test.ts` after refreshing. Keep sticker and capsule IDs stable for existing saves.
