# Skin inspection and sticker ownership

## Inspect an item

Open any inventory card, choose **Inspect in 3D**, then use the two viewer tabs. A CSWEAR thumbnail opens the same viewer in read-only mode.

- **3D model** loads [reskins.gg](https://reskins.gg/embed) inside an isolated frame. Its published embed terms permit website use with the credit visible. The frame receives cosmetic definition and paint indices, edition, seed, wear, and front sticker details. It does not receive player IDs, save data or wallet details. Like any remote media request, the connection is visible to the provider. Its controls, textures and availability depend on that service. The application stores no third-party model files.
- **Sticker studio** builds a closed WebGL mesh from the supplied catalog render. The alpha contour, holes, distance field and separate surface materials provide a lightweight working model. The two sides have independent decals. Reverse-side artwork is mirrored, depth and surface aging are estimates, and the local paint image is the catalog variant. Use the online model to check the actual paint seed. A missing legacy seed is previewed as zero without changing the saved skin.
- On the local model, drag to rotate, scroll or pinch to zoom and right-drag to pan. Click a loose sticker to preview it. Drag across the model to move it, choose a suggested center or flip sides, and use the slider to rotate. Switch to **Rotate view** to orbit while keeping a preview. The full model uses approximate offsets relative to the provider’s slots and displays front placements only. The studio and inventory art use the same normalized positions. WebGL failure falls back to the catalog view with preset placement controls.
- The [Three.js license](../public/licenses/three.txt), [CSFloat serializer license](../public/licenses/csfloat-inspect.txt), [CSGO-API notice](../public/licenses/CSGO-API.txt) and [sticker catalog sources](STICKER_CATALOG.md) accompany this implementation. Stickers load from Steam on first use. Vite development and preview supply the same-origin texture route. Static hosting needs an equivalent route for full local 3D decal support.

## Economy and persistence

A license costs 35 times the opening charge, using the same multiplier as cases. The charge is the higher of the reference ask and the cent-rounded-up expected payout divided by 0.75. This keeps the average reference value of a drop at or below 75% of the opening charge. The UI displays any adjustment. The grade odds normalize over the available tiers. The reducer settles the charge and one random sticker together before the animation starts, so skipping or leaving a reveal cannot issue extra items.

Each market tick updates loose quotes using correlated demand for a capsule and variation for each design. The same saved clock always yields the same quotes. A dealer adds a 5.5% spread with a one-cent minimum. Selling immediately pays 85% of the estimate. A revision counter rejects repeated purchases, openings and applications. A price change invalidates a stale quote.

Applying a sticker consumes one copy and adds a permanent placement to exactly one unlocked instance. The stack’s average acquisition cost moves to the skin’s known cost basis. A permanent craft uses reference prices to avoid minute-to-minute grade changes. Each sticker contributes at most 25% of its loose reference price. Grade, sets, repeats, side, centrality and overlaps affect the result. NPCs use this estimate in their asks, negotiations and buyer limits. The underlying clean skin estimate and the craft premium stay separate to avoid counting the latter twice.

Old saves load with no licenses or loose copies. The existing save envelope stores counts, stack costs, licenses, transaction revision and placements. Escrow, cancellation, purchase history, sales and vaulted skins retain the placements. Prestige resets loose copies and licenses. Crafts are protected from automatic duplicate disposal.

## Verification

Run the sticker and marketplace unit tests with `npx vitest run src/stickers src/data/marketplaceReducer.test.ts`. Browser regressions live in `e2e/sticker-capsules.spec.ts`, `e2e/sticker-cards.spec.ts`, `e2e/skin-studio.spec.ts` and `e2e/ux-polish.spec.ts`. Set `STUDIO_ONLINE=1` and `STUDIO_SHOTS=1` for the additional network-dependent model preview and screenshots. Test sessions use isolated browser storage.
