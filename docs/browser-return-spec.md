# Browser Return Recovery — 0.4.1-alpha.1

An actual `pageshow` with `persisted=true` reconciles retained browser-cache state. Ordinary initial `pageshow` is ignored. Persisted pagehide retains the existing scene/audio resources while stopping animation, clearing input and photo ownership, suspending sound, and invalidating both dialogs' automatic-resume intent. Nonpersisted pagehide retains its existing disposal behavior.

Riding or paused restores paused and silent, using the existing Resume surface. Retained Settings/Ride Tools remain open; closing them shows Resume and never resumes automatically. Original ready remains ready, including a dialog opened before beginning a ride. Hidden restoration defers focus and view reconciliation until visible without requesting animation frames. Lost/disposed graphics use the existing reload error; no scene recreation is attempted.

The small pure browser-return decision helper supports transition-table tests. Main owns the pending cached/visible reconciliation and clears stale dialog flags. Existing simulation/world/settings/save bytes, controls, appearance and audio implementation are unchanged. Root owns actual browser Back/Forward probes, production build and package verification.
