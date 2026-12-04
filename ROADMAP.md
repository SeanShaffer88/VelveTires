# VelveTires Beta Readiness Roadmap

The recommended motorcycle game is feature-complete. This roadmap qualifies the existing game for `0.5.0-beta.1`; it does not convert optional brainstorm ideas into commitments.

## Completed Game Content

| Milestone | Status | Canonical specification |
| --- | --- | --- |
| First playable motorcycle, manual/autodrive/rest controls, offline portable package | Complete | [SPEC.md](SPEC.md) |
| Detailed gothic scenery, cockpit, crimson sky, bounded wet-road reflection | Complete | [Graphics upgrade](docs/graphics-upgrade-spec.md) |
| Seeded continuous roads, eight districts, floating origin, preserved legacy saves | Complete | [Endless journey](docs/endless-spec.md) |
| Emotional passages, original adaptive music, actual resident-landmark reveals | Complete | [Journey design](docs/journey-design.md) |
| Gentle weather, explicit free look, local photos, bounded postcard journal | Complete | [Serene Ride Tools](docs/serene-spec.md) |
| Safe cached browser return, retained dialogs, explicit resume | Complete | [Browser return](docs/browser-return-spec.md) |

These milestones were delivered through `0.4.1-alpha.1`. Their recorded evidence does not substitute for checks on the final beta candidate.

## Required Beta Gates

All beta gates are complete as of qualified runtime commit `4d14a2913aaec7d05baadd1247ecbb690d47e9e1`. Results are summarized in [qualification evidence](docs/beta-readiness-evidence.md). Refreshed delivery archives, checksums, and their audit are recorded in the external delivery report.

| Gate | Status | Required evidence |
| --- | --- | --- |
| B1: Repeatable checks | Complete | 78 unit checks, static checks for twenty JavaScript files, production build, committed installed-Chrome browser suite |
| B2: Core browser behavior | Complete on recorded setups | All 49 native extracted-package cases passed in 45.2 seconds; all 49 hosted functional cases passed |
| B3: Observed blocker fixes | Complete | Named Settings dialog and pause-overlay keyboard containment; targeted/full checks and independent review passed |
| B4: Extended cruise | Complete on recorded setup | Independent 600.294-second actual Chrome cruise; 8.361 km, eight districts, bounded graphics/audio resources |
| B5: Documentation and provenance | Complete | Support/testing/rollback docs, pinned dependencies, shipped Three.js license, point-in-time advisory review; inventory evidence limits disclosed |
| B6: Portable and source correspondence | Complete | Portable/source correspondence independently checked; refreshed delivery archives and checksums recorded in the external delivery report |
| B7: Independent sign-off and CI | Complete | Independent source/artifact/evidence review; [PR CI](https://github.com/SeanShaffer88/VelveTires/actions/runs/47400682628) and [merged-main CI](https://github.com/SeanShaffer88/VelveTires/actions/runs/47402078463) passed |

`0.5.0-beta.1` identifies the qualified beta application. This documentation-only closeout preserves the application payload and follows the normal CI gate; no future closeout CI result is claimed here. No stable release or tag is claimed.

## Qualification Boundaries

- Target: verified Windows desktop Chrome with WebGL 2 and installed Node.js 22.12 or newer.
- Experimental: mobile/touch viewport emulation, which does not establish physical-device behavior.
- Unqualified: other browsers/operating systems, physical mobile devices, speaker quality, screen-reader certification, universal FPS/GPU-duration performance, and subjective relaxation.

Record exact OS, Chrome, Node, viewport, quality, graphics backend, source commit, and artifact hashes. Software rendering is functional evidence, not hardware performance qualification.

Retain the existing budgets: high at most 200 submitted draw calls, low at most 100, at most 500,000 submitted triangles, one reflection target at most 768×512, pixel ratio at most 1.5, and eleven reused audio voices. Geometry, textures, voices, and pending work must not keep growing after warmup.

## Testing and Delivery

Follow [beta testing instructions](docs/beta-testing.md). Preserve core world, vehicle behavior, and save formats unless a reproduced blocker requires a narrow correction. Back up browser-owned data before rollback. Keep failed-check evidence and qualification limits with the final results.
