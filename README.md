# VelveTires

An endless midnight motorcycle daydream. Ride through lantern streets beneath a crimson sky and a blue moon. No timer, crashes, score, traffic or finish line.

## Play
Requires **Node.js 22.12 or newer** and a current **WebGL 2** browser such as Chrome, Edge or Firefox. No npm install is needed for the prepared portable package. Unzip the package, then double-click **Start-VelveTires.cmd** on Windows. Keep its console open while playing; close it or press Ctrl+C to stop the local server. Alternatively run `node server.mjs` on any supported desktop OS.

The local server listens only on `127.0.0.1:4173`. If occupied, run `node server.mjs --port 4174`. This game requires a local HTTP server; opening index.html directly is unsupported. No Internet connection is needed after downloading the package and Node. The package does not bundle Node or a browser.

## Endless Journey — 0.3.0-alpha.1
Each ride has a saved route seed. New roads and scenery are generated from that seed and the absolute chunk index instead of recycling a 2.4 km loop. Gentle smooth curves continue through shuffled gothic districts: Lantern Quarter, Moonwater Canal, Cathedral Heights, Glasshouse Gardens, Clockwork Borough, Ember Viaducts, Starfall Observatory, and Quiet Necropolis. District boundaries blend over 180 metres; the fixed-capacity scene window follows the rider. Start a New Ride creates a fresh seed; reloading continues the same saved journey.

## Graphics
The city uses original procedural stone and slate surfaces, pointed arch windows with frames and mullions, cornices, buttresses, roof dormers, chimneys, finials, cathedral twin spires and rose windows, clocktowers, and overhead lantern garlands. Districts vary building height and atmosphere. A saturated crimson cloud sky and cyan-blue moon frame the street.

High graphics adds a real planar reflection of the current city on the curved wet road. A single reflection target is capped at 768 × 512 pixels with no multisampling; rippled asphalt shading softens the result. Reflections remain active with Light Glow set to zero. This renders the city an extra time and costs CPU/GPU work. Gentle on GPU mode disables the reflection pass and bloom, caps pixel ratio at 1, and retains procedural road highlights. High caps pixel ratio at 1.5. Switching quality reuses the same reflection target; geometry and texture pools remain bounded. Final measured results belong in the validation evidence, not these design targets.

## Controls
| Action | Control |
| --- | --- |
| Accelerate / take manual control | W / Up |
| Steer | A, D / Left, Right |
| Brake | Space / S / Down |
| Toggle Autodrive | C or Autodrive button |
| Scenic Rest / leave overlook | R or Scenic Rest button |
| Pause / resume | P / Escape or Pause button |
| Sound | M or Sound button |
| Hide / show HUD | H or HUD button |

Autodrive starts enabled. Steering temporarily offsets your lane while autodrive gently centers when released. Accelerating takes manual control. Scenic Rest slows the bike and moves to a roadside viewpoint; leave it when ready. Touch devices have steering, brake and ride buttons. Pause/blur clears all held inputs. Settings include reduced motion, sound/volume, glow and a lower GPU load mode.

## Storage and Privacy
All assets, geometry, sky and sound are local or generated. There are no runtime requests to external services, accounts, ads, analytics or telemetry. Browser storage key `velvetires.v2` contains the version-2 settings/checkpoint record, including its route seed and absolute distance. It is saved about every ten riding seconds and on pause/exit. Only when the new primary is absent, version-1 preferences and travelled distance (or a transitional version-2 record) are imported from `velvetires.v1`; the exact source snapshot is retained under `velvetires.v2.recovery` before the first new-primary write. Both `velvetires.v1` and its existing `.recovery` record remain untouched. Late writes from older builds therefore cannot overwrite the new primary. Small corrupt originals use that same bounded recovery slot. If preservation fails, the slot is occupied by different evidence, the input is oversized, or a future version is found, riding continues in memory and primary writes are blocked. A newer format is never silently replaced. Parsing is capped at 32 KiB. Use your browser's site-data controls to inspect/export or clear these app-owned keys. This browser-managed data is outside the unpacked portable folder. A raw-value comparison detects other new-version tabs changing `velvetires.v2` before saving on a best-effort basis; localStorage has no atomic compare-and-swap. Existing `velvetires.v2` always takes priority, including unsupported future versions: the game does not fall back to an older legacy record to bypass that protection. The server does not write app data or registry entries.

## Develop
```sh
npm ci --ignore-scripts
npm run check
npm test
npm run build
npm run package
node server.mjs --no-open
```
Use `npm run dev` for development. Installed Node v26.14.0/npm11.21.3 was used for this first build. Dependency versions are pinned by package.json/package-lock.json. The project uses native JavaScript, Three.js0.187.0 (bundled runtime), Vite8.4.1 (build only), and Playwright1.65.2 (development verification only).

## Limits
This remains an alpha. The road has no fixed repeating route; district families and modular assets recur in new seeded arrangements. Rendering uses chunk-relative coordinates to preserve precision at long distances. Save/import validation supports up to 1 trillion metres; this is a numerical safety horizon, not a route wrap or ordinary gameplay stop. Travel beyond that horizon cannot be checkpointed by this format. Finite computer arithmetic is not mathematical infinity. It is a scenic road game, without traffic AI, open-world navigation, route junctions, true cockpit mirrors, ray-traced reflections, photo export or progression. Wet asphalt uses a bounded planar city reflection, not a physically exact rough-surface simulation. Cockpit mirrors and gauges are stylized overlays. Sound is generated ambience and an engine/wind bed. Performance depends on browser/GPU; reduced quality and motion controls help. Automated browser checks do not establish physical device performance, screen-reader qualification or subjective relaxation.

All art/geometry/code/sound are original to this project. The supplied reference video informed the art direction and is not redistributed. See THIRD_PARTY_NOTICES.md.
