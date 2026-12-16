# Visual asset sources

Initial source inventory, 15 November 2026. Targeted review, 16 December 2026.

All assets listed here are stored locally under `public/assets/work/` or `public/assets/business/`; the game does not hotlink them and they remain available offline. Files were selected from the original publisher pages, not from image-search mirrors. No attribution is required for CC0 material, but the sources are recorded for provenance and future maintenance.

## Kenney CC0 packs

Kenney's asset pages and the included `License.txt` files identify these packs as **CC0 1.0 Universal / public domain**. Commercial use, modification, and redistribution are permitted without attribution.

| Source pack | Original URL | Local use |
| --- | --- | --- |
| Sokoban | <https://kenney.nl/assets/sokoban> | Colored crates, packages, and sorting docks for Sort Boxes and Warehouse Rush |
| Pixel Platformer | <https://kenney.nl/assets/pixel-platformer> | Dirt/stone blocks and pickaxe art for Diamond Miner |
| Tiny Factory | <https://kenney.nl/assets/tiny-factory> | Horizontal and vertical conveyor tiles for Warehouse Rush |
| Racing Pack | <https://kenney.nl/assets/racing-pack> | Delivery van and road tiles for Package Delivery |
| Crosshair Pack | <https://kenney.nl/assets/crosshair-pack> | Precision Strike target artwork |
| UI Pack: Sci-Fi | <https://kenney.nl/assets/ui-pack-sci-fi> | Illuminated red, green, blue, and yellow Memory Circuit pads |
| Toon Characters | <https://kenney.nl/assets/toon-characters> | Five employee portraits on the Business page |

Selected Kenney files were renamed descriptively and retained as compact PNGs. The committed selection is approximately 35 KiB rather than the full source archives.

## OpenGameArt CC0 assets

| Asset | Creator | Original URL | License | Local use |
| --- | --- | --- | --- | --- |
| Trash can | ItzNinjaFool / Christopher Smith | <https://opengameart.org/content/trash-can-0> | CC0 (the page also offers GPL; this project uses the CC0 grant) | Poop Cleaning disposal target |
| Circuit Tileset | eugeneloza | <https://opengameart.org/content/circuit-tileset> | CC0 | `circuit-01.png` through `circuit-17.png` and Circuit Repair pieces |
| Ore Tileset — Eight Ores | DavoltC | <https://opengameart.org/content/ore-tileset-eight-ores> | CC0 | Coal, iron, gold, diamond, and stone tiles in Diamond Miner |

## Integration and performance policy

- Only the required sprites are committed; source ZIP files and the temporary download staging directory are excluded.
- Assets are loaded from same-origin `/assets/...` paths and are included by the PWA's runtime asset caching rules.
- Images use intrinsic aspect ratios and `object-contain` to avoid stretching and layout shift.
- Pixel sprites use nearest-neighbor rendering where appropriate; employee portraits remain small transparent PNGs.
- `src/utils/visualAssets.test.ts` verifies that representative required files exist and are non-empty.
- If a source is replaced, update this file and keep evidence of an equally permissive license. Assets with unclear licensing must not enter the repository.

## CS2 music kit playback

The quiz is a local player for an installed copy of CS2. [Valve's introduction to music kits](https://blog.counter-strike.net/2014/10/10432/) describes their in-game role. [Steam's agreement](https://store.steampowered.com/subscriber_agreement/#2) describes personal, non-commercial use. This project has no distribution licence for the recordings. Do not commit the media or serve it to other players. [Spotify's policy](https://developer.spotify.com/policy) excludes trivia games and [Apple's preview terms](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/) limit use to promotion. Neither service is used.

The game reads the player's own Steam app 730 files in place. The archive index comes from `game/csgo/pak01_dir.vpk`. The item numbers, internal IDs and image references come from all `music_definitions` sections in `scripts/items/items_game.txt`. Artist and title are the displayed English in-game credit in `resource/csgo_english.txt`, including franchise credits on crossover kits.

- [Valve added an MVP preview to the in-game store](https://store.steampowered.com/news/app/730/view/687522235410286587). For each kit, the December 2026 check compared `Music.MVPPreview.<id>` with `Music.MVPAnthem.<id>` in `soundevents/music/<id>/game_sounds_music.vsndevts_c`. Both referenced the same `vsnd_files`. The player reads the entire matching `sounds/music/<id>/roundmvpanthem_01.vsnd_c` or `_02.vsnd_c` cue from the start. It uses the decoded recording's own duration, since two variants can have different lengths. The image is `panorama/images/econ/music_kits/<id>_png.vtex_c`.
- Of 132 candidate files, 125 were referenced in both events. Seven kits use an 80/20 split and eight choose either variant with equal probability. `alternateOdds` in `musicVpk.ts` lists these 15 kits. Recheck both events and their weights before adding another alternate. Practice and replay keep the same version throughout a game.
- The 125 verified anthems belong to 110 kit entries with 109 distinct titles. Valve’s entries 2 and 70 have separate recordings. Entry 2 lacks its own English label and uses the original CS:GO label, consistent with the [independent catalogue](https://betrefs.gg/cs2-music-kits/valve-cs-go). Both can play. No title appears twice in one answer list or as the correct answer twice in a game. The two titles containing commas use Valve's colon separator.
- In the production build the browser reads ranges of the selected files directly, without a media server. The optional local Vite reader is opt-in and limited to the configured library, loopback and same-origin requests. No music or cover files enter the build, service worker, cloud save or repository.
- To exercise the complete library in Playwright, set the shell variable `CS2_GAME_DIR` to the installed `game/csgo` folder and run `npm run test:e2e -- e2e/work-studio.spec.ts --trace off`. This checks the previews, identities, decoded samples, covers, answer reveal, payment and persistence. Without local media the test checks the folder prompt and absence of substitute audio.

## Simulator effects

The ten bundled effects now come from the deterministic oscillator, envelope and noise generator in [generateSounds.mjs](../scripts/generateSounds.mjs). No source recordings, game kits or samples enter these files. Run `node scripts/generateSounds.mjs` to recreate them and `npm run sounds:verify` to compare every byte. The previous MP3 and nine effects with incomplete provenance were removed from the release. The service worker uses a new sound cache. The [media inventory](release-evidence/media-review.json) records stream types, duration and hashes. The 39 guide clips have no audio. Their visual contents still need rights clearance.

The crates are original SVG drawings in `SortBoxes.tsx`. The trade and cargo effects are synthesized at playback in `studioSound.ts`.

The [numbered emblems](../src/stickers/fallbackArt.ts) use original SVG shapes, a palette and the numeric sticker or capsule ID. The release build uses these when no [approved local art](STICKER_CATALOG.md) is supplied. This covers the market, older inventory URLs and 3D placement. Review all other third-party visuals, metadata, trademarks and clips separately.
