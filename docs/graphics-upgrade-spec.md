# VelveTires Graphics Upgrade — 0.2.0-alpha.1

Historical design record. The graphics upgrade is implemented. [Endless Journey](endless-spec.md) supersedes this version's 2.4 km route wrapping with absolute chunk generation and a shared floating origin. [Serene Ride Tools](serene-spec.md) adds weather and resident-landmark metadata. [ROADMAP.md](../ROADMAP.md) records current beta qualification.

## Authorized Goal
Bring the first playable materially closer to the supplied style reference using original graphics. The controller approved this architecture and showed the original graphics mockup before implementation. This is an alpha source update; no release/tag is created.

## Renderer Boundaries
- `src/scene.js` retains the existing CityScene constructor/configure/render/diagnostics/dispose API. It composes scenery, sky and wet-road modules. Simulation, input, audio, settings and saves remain unchanged.
- `src/visuals/scenery.js` owns bounded shared geometry/material/texture pools, instanced varied gothic frontages, pointed arch windows and surrounds, mullions, buttresses/cornices/rooftop details, cathedral/clocktower landmarks and overhead lanterns.
- `src/visuals/sky.js` owns a procedural crimson cloud sky and blue moon. Reduced motion freezes cloud drift.
- `src/visuals/wet-road.js` owns one Three.js Reflector with the same curved sampled road strip in local XY, rotated -π/2 around X so its local +Z becomes world +Y. Its single target is capped at 768×512 pixels, samples=0. Custom shading uses real projected city reflections plus subtle asphalt grain/ripple/Fresnel blending. Low graphics hides the reflector, so the extra render is skipped.
- The cockpit implementer owns index.html/style.css/new cockpit assets. No renderer edit changes their files.

## Resource and Performance Contract
20 visible 40-meter chunks. This version originally wrapped building/detail seeds with its 2.4 km route; [Endless Journey](endless-spec.md) supersedes that rule with absolute-index generation. Fixed instance capacities reject overflow. No per-frame mesh/geometry/texture allocation. Chunk changes refill existing GPU attributes. Resize reuses the same reflection target, changing its size only when dimensions change. Every module disposes its own GPU geometry, materials, textures and render target exactly once; parent disposes composer/renderer.

Design budgets: High <=200 submitted draw calls and <=500,000 submitted triangles including main/reflection/post passes; Low <=100 calls. Pixel ratio caps remain 1.5 High / 1 Low. These are acceptance targets until measured in the final browser run. Reflections cost an extra city render, so low mode explicitly trades reflected architecture for lower GPU load.

## Verification Gates
Complete both renderer and cockpit before final build/probes. Then verify syntax including recursive visual-module checks, meaningful unchanged logic regressions, production compilation and packed runtime. Real browser evidence must show distinct reflected architecture with bloom zero, high/low reflection toggles, bounded resources after toggles/chunk changes, reported calls/triangles, continuous route-wrap details, motion/lifecycle unchanged, reachable readable UI at desktop/mobile/short sizes, and no unexpected runtime network requests or console errors. Subjective artistic fidelity and physical-device performance remain separately qualified.

## Diagnostics
Existing graphics fields remain. Added `triangles`, `buildings`, `instances`, `chunks`, `dpr`, and `reflection:{enabled,width,height,samples,passes,totalPasses}`. Renderer counters reset once before the entire composer frame, so totals include reflection/main/post draws. Reflection counters advance only when the reflector actually renders.
