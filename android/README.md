# VelveTires Android Debug Wrapper

This is a native Java Activity hosting the unchanged qualified `0.5.0-beta.1` browser payload in Android WebView. Package: `com.seanshaffer.velvetires.debug`; launcher label: **VelveTires Debug**. Minimum Android 8.0/API 26; compile/target API 36. The APK is debuggable and normally sideloadable, without `testOnly`. It has no permissions, Internet access, native ABI libraries, JavaScript/native bridge, Gradle, runtime downloads, or third-party wrapper dependency.

## Build with installed tools

Use PowerShell 7, JDK 21 and an already installed Android SDK platform 36 plus build-tools 36.0.0. Start from the repository root with the qualified three-file `dist/` already present. The script rejects any path or hash differing from the exact three-file qualified HTML/JS/CSS payload. It does not run the web build or install tools.

```powershell
pwsh -NoProfile -File ./android/Build.ps1 `
  -SdkRoot "$env:LOCALAPPDATA/Android/Sdk" `
  -JavaHome 'C:/Program Files/Microsoft/jdk-21.0.13.103-hotspot' `
  -BuildToolsVersion '36.0.0' `
  -OutputDirectory './artifacts/android-debug'
```

Every invocation creates a unique retained build directory and prints the APK/evidence paths. Commands use selected native executables with argument arrays and two-minute per-tool bounds. Stages are Java 8 bytecode compilation, classes JAR, D8, AAPT2, DEX insertion, zipalign, debug signing and independent signature/alignment verification. No recursive cleanup runs. Logs and `build-result.json` retain actual tool exit codes and asset provenance. The APK includes original game/Three.js MIT licenses, notices and production asset hashes.

`android/.local/debug.keystore` is project-owned and ignored by Git; the script creates it only when absent. Keep that debug key private and stable for same-package updates. Deleting or changing it prevents in-place updates of a copy signed with the old key; uninstalling the app clears its app-owned saves. No home/global keystore is created or modified. This debug build is not a store release or production signing system.

The Activity uses single-task launch mode so the process owns one WebView; its process-wide WebView timer suspension cannot freeze another game Activity.

## Offline and lifecycle boundaries

WebView loads only `https://appassets.androidplatform.net/index.html` and the exact packaged JS/CSS paths generated into the wrapper at build time. Every intercepted unknown host, scheme, method, encoded/traversal path or missing asset gets an explicit denied response; there is no network fallback. File/content access, mixed content, popups, permission requests and geolocation are disabled or denied. SSL errors are cancelled. Response CSP matches the existing local server. The manifest declares no permissions.

Backgrounding dispatches the game's existing retained `pagehide` protocol and immediately pauses the native WebView. Timers stop only after the page acknowledges a non-riding mode and disabled audio intent. If acknowledgement is missing after 750 ms while still backgrounded, the wrapper destroys only its owned WebView; returning recreates it ready from the saved checkpoint. This fallback can lose unpersisted progress. Returning to a responsive view resumes native processing and dispatches retained `pagehide` then `pageshow`; a begun ride stays paused and silent until **Resume**. Dialogs remain open and lose stale resume intent after a background return. Back first closes an HTML dialog through its normal close handler; otherwise it pauses a riding game, or exits a ready/paused game. Native epochs and matching WebView identity reject stale scripts/callbacks after rapid return or destruction. A new Activity/process reloads the saved checkpoint ready; no live renderer state is serialized. Sensor-landscape is requested; system bars/cutouts remain outside the game view through native insets. Actual device audio/lifecycle behavior is unperformed.

Android WebView owns settings/journal storage in this package's private app data, separate from desktop Chrome. Normal app updates with the same debug key preserve that data; uninstall/clear-data removes it. Photos can be previewed in the existing UI, but Blob download/export is unsupported by this bridge-free debug wrapper. No storage permission, download service, file picker or native photo bridge is added. Use desktop VelveTires to export PNGs. Fullscreen behavior depends on WebView/system policy; the landscape game already fills its safe content area.

## Verification limits

Pure JVM URI-policy checks cover the exact entry/asset allowlist and rejection cases. Offline APK manifest/assets/alignment/signature checks establish packaging, not gameplay on Android. Physical device/emulator launch, touch, WebGL 2, sound, background/Back behavior, cutouts, rotation, photo preview, storage, thermal behavior and performance remain unperformed until an explicitly selected device is tested. Android support is experimental; the Windows browser beta qualification does not qualify Android WebView.

No ADB, emulator, device installation, global device setting or SDK download is part of this build. Official API references: [local WebView content](https://developer.android.com/develop/ui/views/layout/webapps/load-local-content), [WebViewClient](https://developer.android.com/reference/android/webkit/WebViewClient), [WebView](https://developer.android.com/reference/android/webkit/WebView).
