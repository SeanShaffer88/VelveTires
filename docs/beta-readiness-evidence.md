# Beta Candidate Qualification Evidence

Status on December 4, 2026: `0.5.0-beta.1` is a candidate under qualification. Local functional checks and the extended cruise have passed. Hosted CI, final archives, final independent review, and merged-main CI remain pending. [ROADMAP.md](../ROADMAP.md) is the canonical gate record.

## Local Functional Checks

The local checks passed: 73 unit tests, recursive static checks for 19 JavaScript files, production compilation, all 46 native Chrome browser cases, and all 46 explicit SwiftShader browser cases at the earlier 1440×900 software profile. These are actual command results, not simulated builds. The browser suite uses existing Playwright and installed Chrome without a browser download.

Coverage includes driving/rest/pause, dialog focus and keyboard containment, weather/look/photo interactions, actual resident postcards, save compatibility/preservation, long-distance coordinates, and real cached browser returns. The demonstrated usability corrections name Settings and contain Tab/Shift+Tab within visible pause controls. They do not constitute screen-reader or accessibility-conformance certification.

## Independent Extended Cruise

The actual Chrome cruise ran for **600.294 seconds**, travelled **8.361 km**, and visited **all eight districts**. It used headless Chrome 158 on Windows at 1440×900, pixel ratio 1, with an ANGLE NVIDIA GeForce RTX 5050 backend.

Recorded graphics counters were 28 geometries, 19 textures, 99 submitted draw calls, and 189,882 submitted triangles. Eleven audio voices and the bounded reflection target remained within the existing resource contract. The cruise checked active progress, quality changes, resource plateau, pause freeze, and explicit resume, with no unexpected browser events recorded.

This is functional and bounded-resource evidence on that setup. It does not establish universal FPS, hardware GPU duration, physical speaker quality, or subjective relaxation. Reuse after test/docs/CI or reviewed ARIA/keyboard-only changes requires a recorded comparison confirming unchanged rendering/world/audio behavior. Final source inputs and payload hashes belong with the delivered artifact verification.

## Hosted Software CI Profile

Hosted Chrome uses explicit ANGLE/SwiftShader CPU rendering with an 800×600 default viewport. Native checks retain 1440×900. Explicit small/short/desktop layout cases retain their declared dimensions, including 1440-wide coverage. Functional assertions, physics, quality settings, and budgets remain unchanged. No timeout increase, retry, or skipped test replaces a required pass.

The software profile records actual renderer/viewport proof. Its narrow policy retains and counts known native ReadPixels diagnostics only when software ownership and provenance checks pass. Actual cached-return diagnostics require original document/context ownership and verified restoration before delayed logs qualify. Other warnings/errors, 404s, failed requests, missing provenance, and exceeded bounds remain failures. Passing software CI is not a claim of zero console warnings or hardware performance.

CI runs on PR heads and pushes to main. Fail-fast stops after one failure; a stopped run is a failure with remaining tests unrun. A green browser gate still requires all 46 tests to pass. Final hosted results are pending.

## Dependencies and Distribution

Pinned versions remain Three.js 0.187.0, Vite 8.4.1, and Playwright 1.65.2. Only Three.js is bundled as the third-party game runtime; its MIT license is included. Existing Node and Chrome remain external prerequisites. The source and portable artifacts must include current instructions and notices, with independently checked hashes.

The explicit lock-only npm advisory audit returned exit 0 with zero known vulnerabilities at every reported severity at that point in time. It made no dependency change and is not a guarantee against unknown or later advisories. The offline toolkit inventory found 46 components but returned exit 3, Unknown, because auxiliary license/advisory evidence was not supplied. Inventory presence does not establish complete license or advisory qualification.

The existing Vite minified-chunk advisory remains: the application JavaScript bundle is approximately 0.67 MB, above Vite's 500 kB advisory threshold. It is a documented nonblocking build advisory, not a runtime failure. No engine, dependency, or feature rewrite was introduced to silence it.

Final portable/source archives, checksums, source correspondence, independent artifact audit, and passing merged-main CI remain required before beta readiness is declared. No stable release or tag is claimed.
