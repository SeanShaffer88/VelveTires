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

The controller records results against frozen source and delivered artifacts. Local results are summarized in [qualification evidence](docs/beta-readiness-evidence.md). Hosted CI and final delivery gates remain pending; the candidate is not yet beta-qualified.

| Gate | Status | Required evidence |
| --- | --- | --- |
| B1: Repeatable checks | Local pass; hosted CI pending | 73 unit checks, static checks for 19 JavaScript files, production build, committed browser suite using installed Chrome |
| B2: Core browser behavior | Local pass; hosted CI pending | All 46 native browser cases and all 46 explicit-software cases passed locally; hosted software profile still pending |
| B3: Observed blocker fixes | Local pass; final review pending | Named Settings dialog and pause-overlay keyboard containment; targeted checks and full local suite passed |
| B4: Extended cruise | Complete on recorded setup | Independent 600.294-second actual Chrome cruise; 8.361 km, eight districts, bounded graphics/audio resources |
| B5: Documentation and provenance | Local pass; final artifact review pending | Support/testing/rollback docs, pinned dependencies, shipped Three.js license, point-in-time advisory review; inventory evidence limits disclosed |
| B6: Final portable and source artifacts | Pending | Candidate version, independent extraction/launch, source snapshot, hashes, and source correspondence |
| B7: Independent sign-off and CI | Pending | Final source/artifact/evidence review, passing PR and merged-main CI |

Mark beta readiness complete only after every gate passes. `0.5.0-beta.1` metadata identifies the candidate under qualification, not a passed gate or stable release. No tag or public release is part of this implementation pass.

## Qualification Boundaries

- Target: verified Windows desktop Chrome with WebGL 2 and installed Node.js 22.12 or newer.
- Experimental: mobile/touch viewport emulation, which does not establish physical-device behavior.
- Unqualified: other browsers/operating systems, physical mobile devices, speaker quality, screen-reader certification, universal FPS/GPU-duration performance, and subjective relaxation.

Record exact OS, Chrome, Node, viewport, quality, graphics backend, source commit, and artifact hashes. Software rendering is functional evidence, not hardware performance qualification.

Retain the existing budgets: high at most 200 submitted draw calls, low at most 100, at most 500,000 submitted triangles, one reflection target at most 768×512, pixel ratio at most 1.5, and eleven reused audio voices. Geometry, textures, voices, and pending work must not keep growing after warmup.

## Testing and Delivery

Follow [beta testing instructions](docs/beta-testing.md). Preserve core world, vehicle behavior, and save formats unless a reproduced blocker requires a narrow correction. Back up browser-owned data before rollback. Keep failed-check evidence and qualification limits with the final results.
