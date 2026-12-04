# VelveTires Specification

## Objective
Create a relaxing, offline-capable browser motorcycle game inspired by the supplied seven-second aesthetic reference and the endless driving concept. The user approved this direction by requesting creation under the name VelveTires. The approved content is implemented. The current scope qualifies the existing game for `0.5.0-beta.1` through [ROADMAP.md](ROADMAP.md). It does not add mechanics or authorize a stable release/tag.

## Design Contract
Real first-person 3D road motion through a gothic city; crimson horizon, blue moon, amber windows, cyan/red road ribbons, analog motorcycle cockpit. The view fills the viewport; sparse HTML controls remain legible. The design mockup was shown before gameplay implementation. Motion is gentle, collision-free and forgiving. No countdown, score pressure or required objectives.

## Boundaries and Interfaces
- `simulation.js`: pure vehicle state, deterministic fixed-step update, unwrapped absolute road coordinate, continuous seeded road center and district identity. `world.js` owns deterministic generation and floating-origin conversion.
- `scene.js`: Three.js renderer owns reusable instanced geometry, bounded city window, procedural sky, GPU disposal and WebGL-loss reporting.
- `audio.js`: gesture-created Web Audio owns engine, wind and ambient tones; pause suspends context; dispose stops nodes.
- `settings.js`: versioned whitelist validation, bounded checkpoints and denied/corrupt storage recovery.
- `main.js`: DOM, keyboard/touch holds, lifecycle, fixed-step accumulator, settings, checkpoint cadence.
- `server.mjs`: local files only, binds 127.0.0.1, serves built assets only, rejects traversal and writes no state.
Dependencies flow app to reusable logic/platform modules. No backend, telemetry, CDN, accounts or runtime downloads. Three.js is bundled; Node is required only to serve local files. Vite/Playwright remain development dependencies.

## Acceptance
1. Begin Ride starts a moving procedural 3D city. Manual WASD/arrows, Space braking, C autodrive, R scenic rest, P/Escape pause, M audio and H HUD work.
2. The continuously generated seeded road never resets at 2.4 km. Eight district families use changing seeded orders and smooth transitions. Recycled fixed-capacity geometry remains bounded and uses chunk-relative coordinates.
3. Pause, hidden page and blur clear held input and stop simulation/audio; resume starts without a time jump.
4. Settings expose volume, sound, reduced motion, glow and quality; valid settings/checkpoint survive reload; corrupt or denied storage never prevents riding.
5. Touch controls capture pointers and clear on up/cancel/lost capture. Mobile layouts and keyboard-accessible HTML controls remain reachable.
6. WebGL initialization/context errors display recovery guidance. Failed audio does not block gameplay.
7. Build uses locally installed Node, produces a bundled dist and portable launcher/server package. Unit, static and real-browser verification are recorded honestly.

## Commands
With pinned dependencies and Chrome already installed: `npm run check`; `npm test`; `npm run build`; `npm run test:browser`; `npm run package`; `node server.mjs --no-open --port 4173`.

## Implementation Order
Pure simulation/settings; renderer and cockpit; app lifecycle/audio; build/package; independent browser and artifact audit. No new service, installer, native wrapper or release tag.

## Graphics Upgrade
The approved 0.2.0-alpha.1 visual upgrade is specified in [docs/graphics-upgrade-spec.md](docs/graphics-upgrade-spec.md). The original graphics mockup was shown before implementation. Gameplay/audio/save interfaces are preserved.

## Endless Journey
The approved 0.3.0-alpha.1 upgrade is specified in [docs/endless-spec.md](docs/endless-spec.md). Existing driving rates and comfort behavior remain unchanged. Version-1 progress/preferences are preserved during migration; future records and failed recovery evidence remain read-only.

## Serene Ride Tools
The approved 0.4.0-alpha.1 scope is in [docs/serene-spec.md](docs/serene-spec.md). It integrates only the reviewed eight-file Journey feature patch, calm weather, explicit bounded free look/local photos, and a recent metadata-only postcard journal. Core world/simulation/settings remain unchanged. The original desktop/mobile Ride Tools mockup was shown before visual implementation.

## Browser Return Recovery
The 0.4.1-alpha.1 lifecycle correction follows [docs/browser-return-spec.md](docs/browser-return-spec.md). Actual cached restoration never resumes simulation or audio automatically, including closing retained dialogs. Existing appearance, world, physics, storage formats and audio engine remain unchanged.

## Beta Readiness

[ROADMAP.md](ROADMAP.md) is the canonical status record. [Beta testing](docs/beta-testing.md) defines launch, repeatable checks, the independent ten-minute cruise, defect reports, and browser-data backup/rollback. Later specifications supersede earlier route and lifecycle details.

Qualification targets verified Windows desktop Chrome/WebGL 2 with installed Node.js 22.12 or newer. Mobile viewport/touch emulation is experimental. Other browsers, physical devices, speaker quality, screen-reader certification, universal FPS/GPU duration, and subjective relaxation remain unqualified. No new dependency, engine migration, runtime service, telemetry, or mechanic belongs to this pass.

Beta qualification completed for `0.5.0-beta.1` as of runtime commit `4d14a2913aaec7d05baadd1247ecbb690d47e9e1`: 78 unit checks, twenty static-checked JavaScript files, all 49 browser cases, demonstrated blocker fixes, a 600.294-second bounded-resource cruise, documented provenance/support limits, independently checked portable/source correspondence, independent review, and passing [PR CI](https://github.com/SeanShaffer88/VelveTires/actions/runs/47400682628) and [merged-main CI](https://github.com/SeanShaffer88/VelveTires/actions/runs/47402078463). The native extracted-package suite passed in 45.2 seconds; merged-main software CI passed all 49 cases in 10.3 minutes. Refreshed delivery archives and checksums are recorded in the external delivery report.

Windows CI builds/packages and transfers its exact hashed assets to same-SHA Ubuntu installed Chrome for functional verification, without rebuilding. Software defaults to 800×600; native remains 1440×900 and explicit layout cases retain their dimensions. Each action/poll remains eight seconds and each case forty-five seconds, with zero retries. The aggregate limit is eight minutes locally and twelve minutes only in CI. This does not qualify Linux user support or hardware performance. Documentation-only closeout must still pass its normal CI gate; its result is not claimed in advance.
