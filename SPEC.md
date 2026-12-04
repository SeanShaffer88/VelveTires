# VelveTires — First Playable Specification

## Objective
Create a relaxing, offline-capable browser motorcycle game inspired by the supplied seven-second aesthetic reference and the endless driving concept. The user approved this direction by requesting creation under the name VelveTires. This is an alpha prototype, not a tagged release.

## Design Contract
Real first-person 3D road motion through a gothic city; crimson horizon, blue moon, amber windows, cyan/red road ribbons, analog motorcycle cockpit. The view fills the viewport; sparse HTML controls remain legible. The design mockup was shown before gameplay implementation. Motion is gentle, collision-free and forgiving. No countdown, score pressure or required objectives.

## Boundaries and Interfaces
- `simulation.js`: pure vehicle state, deterministic fixed-step update, bounded route coordinate, continuous road center and district identity.
- `scene.js`: Three.js renderer owns reusable instanced geometry, bounded city window, procedural sky, GPU disposal and WebGL-loss reporting.
- `audio.js`: gesture-created Web Audio owns engine, wind and ambient tones; pause suspends context; dispose stops nodes.
- `settings.js`: versioned whitelist validation, bounded checkpoints and denied/corrupt storage recovery.
- `main.js`: DOM, keyboard/touch holds, lifecycle, fixed-step accumulator, settings, checkpoint cadence.
- `server.mjs`: local files only, binds 127.0.0.1, serves built assets only, rejects traversal and writes no state.
Dependencies flow app to reusable logic/platform modules. No backend, telemetry, CDN, accounts or runtime downloads. Three.js is bundled; Node is required only to serve local files. Vite/Playwright remain development dependencies.

## Acceptance
1. Begin Ride starts a moving procedural 3D city. Manual WASD/arrows, Space braking, C autodrive, R scenic rest, P/Escape pause, M audio and H HUD work.
2. Continuous curved route cycles through Lantern Quarter, Moonwater Canal and Cathedral Heights. Recycled fixed-capacity geometry remains bounded.
3. Pause, hidden page and blur clear held input and stop simulation/audio; resume starts without a time jump.
4. Settings expose volume, sound, reduced motion, glow and quality; valid settings/checkpoint survive reload; corrupt or denied storage never prevents riding.
5. Touch controls capture pointers and clear on up/cancel/lost capture. Mobile layouts and keyboard-accessible HTML controls remain reachable.
6. WebGL initialization/context errors display recovery guidance. Failed audio does not block gameplay.
7. Build uses locally installed Node, produces a bundled dist and portable launcher/server package. Unit, static and real-browser verification are recorded honestly.

## Commands
`npm ci --ignore-scripts`; `npm run check`; `npm test`; `npm run build`; `npm run package`; `node server.mjs --no-open --port 4173`.

## Implementation Order
Pure simulation/settings; renderer and cockpit; app lifecycle/audio; build/package; independent browser and artifact audit. No new service, installer, native wrapper or release tag.

## Graphics Upgrade
The approved 0.2.0-alpha.1 visual upgrade is specified in [docs/graphics-upgrade-spec.md](docs/graphics-upgrade-spec.md). The original graphics mockup was shown before implementation. Gameplay/audio/save interfaces are preserved.
