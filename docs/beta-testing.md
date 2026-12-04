# Test the VelveTires Beta Candidate

Use this guide to check the game, report a defect, or change versions without overwriting saved data. [ROADMAP.md](../ROADMAP.md) records the required gate status.

## Supported Test Setup

The qualification target is Windows desktop Chrome with WebGL 2 and installed Node.js 22.12 or newer. Record exact versions and the graphics backend. Mobile viewport/touch emulation is experimental. Other browsers, operating systems, and physical mobile devices are unqualified.

Use an isolated browser profile for automation, not a signed-in personal profile. Do not access unrelated site data or introduce external requests, camera, microphone, screen capture, or uploads.

## Launch a Portable Copy

1. Extract the supplied archive into a new folder and check its supplied SHA256 checksum.
2. Double-click **Start-VelveTires.cmd**. Keep the server console open.
3. Open its printed local address, normally `http://127.0.0.1:4173`.
4. Choose **Begin Your Ride**, test manual controls, then return to Autodrive.
5. Close the console or press Ctrl+C when finished.

If the port is occupied, run `node server.mjs --port 4174` from the extracted folder. A different port has separate browser storage; an empty save there does not mean the original was lost. Do not open `index.html` directly. The package needs no npm install or Internet connection once Node and Chrome are available.

## Run Repeatable Checks

Use the checkout's pinned, installed dependencies and installed Chrome. Run from the repository root:

```sh
npm run check
npm test
npm run build
npm run test:browser
npm run package
```

The browser suite owns a production-build server at `127.0.0.1:4276` and isolated browser contexts. `VELVETIRES_TEST_PORT` selects another test port. An occupied server is not reused. Missing Chrome, WebGL, or `dist/index.html` is a setup failure. Do not run a browser installer or change dependency versions to bypass a failure.

Keep exit codes, failed assertions, and environment details. Deliberately induced failures need separate labels. A synthetic lifecycle event does not prove a real cached return.

The aggregate suite budget is twelve minutes in CI and eight minutes locally, reflecting measured hosted-runner collection cost. This CI-only aggregate exception supersedes the earlier eight-minute CI budget. Each case still has 45 seconds, actions and assertion polling still have eight seconds, retries remain zero, and CI stops at its first failure; all 49 cases must pass.

### Reproduce the Software CI Backend

CI builds and packages on Windows 2025, then transfers that exact `dist/` to Ubuntu 24.04 for all 49 functional browser cases. Both jobs check out the same event SHA. An outside-payload manifest verifies the complete asset paths, sizes, SHA256 hashes, source SHA, and version before browser execution; Ubuntu never rebuilds the assets. Installed Chrome is used without a browser installer. This Linux software-rendering job provides functional evidence only; Windows Chrome with the recorded RTX backend, extracted-package checks, and ten-minute cruise remains the qualification target. Linux user support and hardware performance are not established by this job.

`VELVETIRES_TEST_SOFTWARE=1` selects CI's explicit ANGLE/SwiftShader CPU backend in installed Chrome with an 800×600 default raster profile. Native runs retain 1440×900; explicit layout cases keep their declared sizes, and actual viewport/backend evidence is recorded. In PowerShell, preserve your previous environment value:

```powershell
$velveTiresPreviousSoftwareMode = $env:VELVETIRES_TEST_SOFTWARE
try {
    $env:VELVETIRES_TEST_SOFTWARE = '1'
    npm run test:browser
} finally {
    $env:VELVETIRES_TEST_SOFTWARE = $velveTiresPreviousSoftwareMode
}
```

POSIX shell syntax is `VELVETIRES_TEST_SOFTWARE=1 npm run test:browser`; this does not extend the supported-platform statement.

The suite records actual renderer proof and raw console locations/counts. Only the narrowly matched native ReadPixels diagnostic qualifies for the bounded graphics-diagnostic policy, with verified SwiftShader ownership and zero JavaScript arguments. One actual cached-return fixture also requires matching original document/context ownership and native restoration proof before attributing delayed logs. Raw diagnostics remain in the report; a passing software run does not mean zero console warnings. Other warnings, errors, failed requests, 404s, missing provenance, or exceeded diagnostic bounds still fail. CPU rendering provides functional evidence, not hardware performance qualification.

No browser, tool, or dependency installation is part of this mode. On Windows, the test process normalizes only its own PATH for installed server-cleanup tools; it does not change the host/system PATH.

## Check the Ride

Verify these behaviors in the prepared artifact:

- Begin, manual throttle/steering/brake, Autodrive, Scenic Rest, pause/resume, sound, and HUD work.
- Pausing or hiding freezes travel and sound. Resume does not jump or retain held input.
- Settings and Ride Tools are keyboard reachable, have meaningful names, keep visible focus, and close with Escape. Paused controls must not tab behind their overlay.
- A real cached Back/Forward return has `pageshow.persisted=true` and requires **Resume**. Closing retained dialogs does not restart the ride.
- Clear/Rain/Fog/Light Snow change view and ambience without changing handling. Reduced Motion stops moving precipitation and recenters look.
- Look stays bounded and recenters on manual control. Touch driving and look gestures remain separate.
- Photo export creates a decoded, nonblank PNG within 1920×1080. Download is explicit; cockpit/UI are excluded.
- Nearby actual resident landmarks enter the journal once. Reload retains cards, weather preference, route seed, and checkpoint.
- Unsupported/future saves remain untouched. Denied/conflicting storage leaves the ride usable and explains that it cannot save.
- The old 2,400 m boundary stays continuous. Far-distance checks keep finite local coordinates and aligned road/reflection geometry.

Inspect desktop and small/short layouts. Viewport emulation does not establish physical touch hardware, speaker quality, or screen-reader compatibility.

## Extended Cruise Gate

Run an independent ten-minute actual Chrome cruise on the candidate game payload. Record its source inputs and bundle hash. The result may be reused when later changes affect only tests, CI configuration, documentation, or reviewed ARIA/keyboard focus handling, with unchanged rendering/world/audio behavior. Record that comparison rather than claiming a new graphics run. Do not replace wall-clock riding with simulated time jumps. Keep the browser active and record elapsed time, route progress, quality, and graphics backend.

After warmup, sample geometry/texture counts, submitted calls/triangles, audio voices, and pending work. Switch high/low quality. Pause and confirm that travel/render/audio scheduling freeze, then explicitly resume. Inspect console/network results. Resources should plateau instead of growing with distance.

Budgets remain: high at most 200 submitted calls, low at most 100, at most 500,000 submitted triangles, eleven audio voices, one reflection target at most 768×512, and pixel ratio at most 1.5. Report timing conditions; automated/software-rendered results do not qualify universal FPS or hardware GPU duration.

## Back Up and Roll Back

Saved state belongs to the browser profile and exact local origin, outside the extracted folder. Close other game tabs before exporting or changing versions. In Chrome developer tools, open **Application > Local Storage**, select only the VelveTires origin, and privately copy existing values for these keys:

- `velvetires.v2`
- `velvetires.v2.recovery`
- `velvetires.v1`
- `velvetires.v1.recovery`
- `velvetires.journal.v1`

Keep key names, raw values, origin, and build version together. Missing keys are allowed; do not create them for backup. Do not export other site data, cookies, or credentials. Backups can reveal route history/preferences; do not attach them to public reports by default.

Keep the previous portable folder/archive intact. To roll back, stop the current server, close its game tabs, and launch the previous copy. Use a separate browser profile or port when compatibility is uncertain. Do not automatically restore old values, clear newer saves, rewrite future schemas, or run old/new builds against the same live data. Preserve originals and seek a targeted recovery plan if the older build cannot read them.

## Report a Defect

Copy this template with relevant, nonprivate evidence:

```text
Build/version and source commit, if known:
Portable ZIP SHA256, if known:
Windows / Chrome / Node versions:
Viewport, quality, Reduced Motion, graphics backend:
Steps to reproduce:
Expected behavior:
Actual behavior:
Always reproducible or intermittent:
Relevant redacted error text:
```

Mention whether the issue survives a fresh isolated profile. Do not clear your ordinary save to test this. Screenshots, exported photos, complete storage backups, and personal audio are not required. Remove private content before sharing evidence.

## Qualification Limits

Beta readiness means the recorded functional, integration, packaging, and bounded-soak gates pass on the stated setup. It does not certify physical-device performance, speaker quality, screen readers, accessibility conformance, other browsers, subjective relaxation, or stable-release quality. No new mechanic, engine, account service, or telemetry belongs to this pass.
