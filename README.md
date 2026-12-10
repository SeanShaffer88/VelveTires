# VelveTires

Take an endless nighttime motorcycle ride without traffic, score, or a timer.

**On this page:** [Start here](#start-here) · [Guide](#help-and-reference)

## Start here

Beta tested with desktop Chrome on Windows. The public repository provides source; the local launch needs Node.js. No GitHub Release is posted.

## Play
Use Windows desktop Chrome with WebGL 2 and installed **Node.js 22.12 or newer**. No npm install is needed for the prepared portable package. Unzip the package, then double-click **Start-VelveTires.cmd** on Windows. Keep its console open while playing; close it or press Ctrl+C to stop the local server.

The local server listens only on `127.0.0.1:4173`. If occupied, run `node server.mjs --port 4174`. This game requires a local HTTP server; opening index.html directly is unsupported. No Internet connection is needed after downloading the package and Node. The package does not bundle Node or a browser.

Windows desktop Chrome is the beta qualification target. Touch/mobile viewport emulation is experimental; other browsers, operating systems, and physical mobile devices are unqualified. Exact tested versions and graphics conditions belong in the final verification report.

## Help and reference

<details>
<summary>Usage and troubleshooting</summary>

An endless midnight motorcycle daydream. Ride through lantern streets beneath a crimson sky and a blue moon. No timer, crashes, score, traffic or finish line.

The recommended game is beta-qualified as `0.5.0-beta.1` as of runtime commit `4d14a2913aaec7d05baadd1247ecbb690d47e9e1`. All 78 unit checks, static checks for twenty JavaScript files, 49 browser cases, independent portable/source correspondence checks, and a 600.294-second actual Chrome cruise passed. PR and merged-main CI passed. All gates in [ROADMAP.md](ROADMAP.md) are complete; see [qualification evidence](docs/beta-readiness-evidence.md) and [beta testing](docs/beta-testing.md). Refreshed delivery archives and checksums are recorded in the external delivery report. This is beta qualification, not a stable-release claim.

## Endless Journey — 0.3.0-alpha.1
Each ride has a saved route seed. New roads and scenery are generated from that seed and the absolute chunk index instead of recycling a 2.4 km loop. Gentle smooth curves continue through shuffled gothic districts: Lantern Quarter, Moonwater Canal, Cathedral Heights, Glasshouse Gardens, Clockwork Borough, Ember Viaducts, Starfall Observatory, and Quiet Necropolis. District boundaries blend over 180 metres; the fixed-capacity scene window follows the rider. Start a New Ride creates a fresh seed; reloading continues the same saved journey.

## Graphics
The city uses original procedural stone and slate surfaces, pointed arch windows with frames and mullions, cornices, buttresses, roof dormers, chimneys, finials, cathedral twin spires and rose windows, clocktowers, and overhead lantern garlands. Districts vary building height and atmosphere. A saturated crimson cloud sky and cyan-blue moon frame the street.

High graphics adds a real planar reflection of the current city on the curved wet road. A single reflection target is capped at 768 × 512 pixels with no multisampling; rippled asphalt shading softens the result. Reflections remain active with Light Glow set to zero. This renders the city an extra time and costs CPU/GPU work. Gentle on GPU mode disables the reflection pass and bloom, caps pixel ratio at 1, and retains procedural road highlights. High caps pixel ratio at 1.5. Switching quality reuses the same reflection target; geometry and texture pools remain bounded. Final measured results belong in the validation evidence, not these design targets.

## Serene Ride Tools — 0.4.0-alpha.1
This pass keeps the motorcycle and adds four focused features: gentle emotional passages with original adaptive music and resident-landmark reveals; calm rain/fog/light snow; optional free look and local world photos; and a recent postcard journal. It does not add challenges, collectibles, voice, forks, convoys, unlocks, or motorcycle replacement.

**Ride Tools** pauses the ride and provides two compact pages: Atmosphere & View, and Postcards. Close/Back or Escape restores the prior ready/riding/paused state. Existing Settings and all driving controls remain available. Auto weather changes smoothly by route distance; Clear, Rain, Fog, and Light Snow can also be chosen. Weather affects visuals and sound only, never the road physics. Reduced Motion removes moving precipitation and keeps a steady camera.

Enable **Look Around** with Autodrive on and Reduced Motion off. Drag the world view, use I/J/K/L while riding, or use the explicit Look Left/Right/Up/Down buttons. Yaw is bounded to ±60° and pitch to ±20°. Recenter View centers the camera. Any manual driving input, disabling Autodrive, or Reduced Motion disables look and centers it.

**Take Photo** creates a local PNG of the world view, no larger than 1920×1080. The cockpit and UI are not included. Choose **Download Photo** to keep it. No camera, microphone, screen-capture permission, or upload is used. One preview URL exists at most, and it is revoked on replacement, tools close, and page hide. One actual PNG encoding job can be in flight even if the panel closes/reopens.

The **Postcard Journal** keeps metadata for the recent 96 nearby resident landmarks, with original seeded SVG sketches. It records only while riding within 70 m of an actually resident landmark, never by scanning skipped route history. IDs are `routeSeed:chunk`; captions say **At ... km**, the actual landmark anchor position, rather than claiming an exact discovery odometer. Photos are not stored in the journal. New rides retain recent cards.

Journal key `velvetires.journal.v1` is separate from world settings/checkpoints. Its version-1 record contains `preferences.weatherMode` and at most 96 bounded cards, capped at 64 KiB UTF-8. Unsupported, malformed, oversized, denied, or externally changed records remain read-only and untouched; the in-memory journal and weather controls still work for the session. Read-only status is visible on the Postcards page. This uses best-effort raw-value conflict detection, not an atomic compare-and-swap. Browser site-data controls can inspect/export or clear this app-owned key.

Music uses eleven reused Web Audio sources, including the engine/wind bed. Passage sampling is shared once per rendered frame by scene and audio; there are no music scheduling timers. The existing mute/volume, pause/hidden suspension, asynchronous-start reconciliation, and partial-start cleanup remain in place. Weather reuses the wind/filter nodes rather than creating extra audio sources.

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
All assets, geometry, sky and sound are local or generated. There are no runtime requests to external services, accounts, ads, analytics or telemetry. Browser storage key `velvetires.v2` contains the version-2 settings/checkpoint record, including its route seed and absolute distance. It is saved about every ten riding seconds and on pause/exit. Only when the new primary is absent, version-1 preferences and travelled distance (or a transitional version-2 record) are imported from `velvetires.v1`; the exact source snapshot is retained under `velvetires.v2.recovery` before the first new-primary write. Both `velvetires.v1` and its existing `.recovery` record remain untouched. Late writes from older builds therefore cannot overwrite the new primary. Small corrupt originals use that same bounded recovery slot. If preservation fails, the slot is occupied by different evidence, the input is oversized, or a future version is found, riding continues in memory and primary writes are blocked. A newer format is never silently replaced. Parsing is capped at 32 KiB. Use your browser's site-data controls to inspect/export or clear these app-owned keys. This browser-managed data is outside the unpacked portable folder. A raw-value comparison detects other new-version tabs changing `velvetires.v2` before saving on a best-effort basis; localStorage has no atomic compare-and-swap. Existing `velvetires.v2` always takes priority, including unsupported future versions: the game does not fall back to an older legacy record to bypass that protection. The server does not write app data or registry entries. Storage belongs to the exact local origin and browser profile; changing the port or profile changes the save location. [Back up browser data before changing versions](docs/beta-testing.md#back-up-and-roll-back).

## Develop
```sh
npm run check
npm test
npm run build
npm run test:browser
npm run package
node server.mjs --no-open
```
Use the checkout's pinned, installed dependencies and installed Chrome. `npm run test:browser` starts its own production server and isolated browser contexts; it does not download a browser. Missing Chrome or WebGL is a setup failure. Use `npm run dev` for development. Dependency versions are pinned by package.json/package-lock.json: Three.js 0.187.0 is bundled, while Vite 8.4.1 and Playwright 1.65.2 are development tools.

## Limits
The road has no fixed repeating route; district families and modular assets recur in new seeded arrangements. Rendering uses chunk-relative coordinates to preserve precision at long distances. Save/import validation supports up to 1 trillion metres; this is a numerical safety horizon, not a route wrap or ordinary gameplay stop. Travel beyond that horizon cannot be checkpointed by this format. Finite computer arithmetic is not mathematical infinity. It is a scenic road game, without traffic AI, open-world navigation, route junctions, true cockpit mirrors, ray-traced reflections or progression. Wet asphalt uses a bounded planar city reflection, not a physically exact rough-surface simulation. Cockpit mirrors and gauges are stylized overlays. Sound is generated ambience and an engine/wind bed. Performance depends on browser/GPU; reduced quality and motion controls help. Automated browser checks do not establish physical device performance, screen-reader qualification or subjective relaxation.

All art/geometry/code/sound are original to this project. The supplied reference video informed the art direction and is not redistributed. See THIRD_PARTY_NOTICES.md.

## Returning from Another Page
If the browser restores VelveTires from its back/forward cache, an active or paused ride returns paused and silent. Choose Resume to continue. Retained Settings or Ride Tools dialogs stay open; closing them shows Resume instead of restarting the ride. A ride that had not begun remains ready. Hidden returns defer focus and view reconciliation until visible. If retained graphics are unavailable, reload the page.

</details>
