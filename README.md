# VelveTires

An endless midnight motorcycle daydream. Ride through lantern streets beneath a crimson sky and a blue moon. No timer, crashes, score, traffic or finish line.

## Play
Requires **Node.js 22.12 or newer** and a current **WebGL 2** browser such as Chrome, Edge or Firefox. No npm install is needed for the prepared portable package. Unzip the package, then double-click **Start-VelveTires.cmd** on Windows. Keep its console open while playing; close it or press Ctrl+C to stop the local server. Alternatively run `node server.mjs` on any supported desktop OS.

The local server listens only on `127.0.0.1:4173`. If occupied, run `node server.mjs --port 4174`. This game requires a local HTTP server; opening index.html directly is unsupported. No Internet connection is needed after downloading the package and Node. The package does not bundle Node or a browser.

## Graphics Preview — 0.2.0-alpha.1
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
All assets, geometry, sky and sound are local or generated. There are no runtime requests to external services, accounts, ads, analytics or telemetry. Browser storage key `velvetires.v1` contains settings and a bounded route checkpoint, saved about every ten riding seconds and on pause/exit. Use your browser's site-data controls to clear it. This browser-managed data is outside the unpacked portable folder. Corrupt/blocked storage falls back safely. The server does not write app data or registry entries.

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
This is a first playable alpha. The three districts share a procedural architecture system with varied silhouettes and atmosphere; the route repeats after 2.4 km. It is a scenic road game, without traffic AI, open-world navigation, route junctions, true cockpit mirrors, ray-traced reflections, photo export or progression. Wet asphalt uses a bounded planar city reflection, not a physically exact rough-surface simulation. Cockpit mirrors and gauges are stylized overlays. Sound is generated ambience and an engine/wind bed. Performance depends on browser/GPU; reduced quality and motion controls help. Automated browser checks do not establish physical device performance, screen-reader qualification or subjective relaxation.

All art/geometry/code/sound are original to this project. The supplied reference video informed the art direction and is not redistributed. See THIRD_PARTY_NOTICES.md.
