# Emotional Passages: Integrated Design

The original isolated candidate was integrated into `0.4.0-alpha.1` as part of [Serene Ride Tools](serene-spec.md). It is part of the current game. [Beta readiness](../ROADMAP.md) tracks current qualification separately. All music and artwork are original; no Journey assets or music are used.

Pure distance/seed profiles create smooth chapters of quiet, intimacy, anticipation, wonder, and repose. Chapters have seeded timing/voicing variations and continue indefinitely with the existing world. They do not alter route generation, vehicle dynamics, saves, or controls.

The renderer applies restrained fog/exposure transitions. Three fixed reveal slots provide soft illumination around actual resident landmarks, with continuous distance envelopes, no quest markers, no camera steering, no flashing or bobbing, and shared floating-origin coordinates. Reveals intersect target IDs with the immutable resident registry and use actual geometry anchors. Nonresident targets remain hidden. Resources are owned and disposed explicitly.

Web Audio uses a bounded set of original synthesized pad, shimmer, and bell voices. Layers follow the chapter, district, speed, and scenic rest. Scheduling uses the existing active update call, without timers. The existing sound/volume, pause, hidden-page, startup recovery, and teardown contracts remain in force.

Acceptance: deterministic/continuous profiles, retained endless route and simulation bytes, same seed/reload matching, bounded reveal/voice resources, safe audio start/suspend/dispose, no outbound requests, existing controls and mobile layouts intact, and real production-browser validation. GPU/physical audio quality and subjective relaxation must be reported separately from functional checks.
