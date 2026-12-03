# Development Ledger

## Milestone status

- Milestone 1 — Android foundation, local Three.js delivery and repeatable CI: complete, reviewed and merged.
- Milestone 2 — Spacecraft visual systems, cockpit and camera suite: complete, reviewed and merged.
- Milestone 3 — Deterministic 6DOF flight dynamics and propulsion: complete; PR #3 merged.
- Milestone 4 — Gravity, orbital mechanics and Earth flight: implementation pushed for CI; full acceptance and target-device validation pending.
- Milestones 5–6 — not started.
- Current branch: `feature/milestones-4-5-6`.
- Batch base: merge commit `c508fc308ee3960c45f3d32756aba7ece1c34762`.

## Repository and provenance baseline

- Repository: Bulk-Tools/solar-explorer-3d.
- Application ID: `com.solar.explorer3d`; release signing identity and secret names preserved.
- Web dependency lockfile remains committed; no new dependency added.
- Earth GM and equatorial radius are from JPL DE440 / JPL Planetary Physical Parameters pages; see ASTRONOMY_DATA_POLICY.md.

## Milestone 4 implementation

- Added point-mass gravity superposition and configurable acceleration-based gravity-source selection.
- Connected selected gravity sources to the authoritative fixed-step flight simulation.
- Added Earth-centred inertial initial state at 400 km altitude with circular velocity from JPL Earth GM.
- Added elliptic, parabolic and hyperbolic Keplerian element conversion and two-body propagation.
- Added escape velocity, circular velocity, tangential circularization burn, Hohmann transfer and triangular CR3BP L4/L5 helpers.
- Added US Standard Atmosphere 1976 geopotential layers through 86 km and an aerodynamic drag helper. The model refuses out-of-range extrapolation.
- Added computed HUD values for altitude, periapsis, apoapsis, inclination and eccentricity.

## Files created or modified for Milestone 4

- Created: `android/web-engine/src/simulation/gravity.ts`
- Created: `android/web-engine/src/simulation/orbitalMechanics.ts`
- Created: `android/web-engine/src/simulation/earthAtmosphere.ts`
- Created: `android/web-engine/src/simulation/gravity.test.mjs`
- Created: `android/web-engine/src/simulation/orbitalMechanics.test.mjs`
- Created: `android/web-engine/src/simulation/earthAtmosphere.test.mjs`
- Created: `android/web-engine/src/simulation/flightSafety.ts`
- Created: `android/web-engine/src/simulation/flightSafety.test.mjs`
- Modified: `android/web-engine/src/simulation/flightDynamics.ts`
- Modified: `android/web-engine/src/simulation/flightDynamics.test.mjs`
- Modified: `android/web-engine/src/main.ts`
- Modified: `android/web-engine/index.html`
- Modified: README and all required engineering documents.

## Verification and limitations

- Equatorial initial-state and barycentric Earth–Moon L4/L5 coordinate tests were added. A 400 km one-period fixed-step orbit-hold acceptance test was added; its first CI attempt exposed a test constant typo, corrected in commit `47f6a9415213808b4ecf722db914f4d58f5f8be1`. CI for that correction is not yet observed.
- Physical Galaxy A16 performance target: not measured; 30 FPS not yet established.
- Earth uses procedural illustrative continents/clouds and a simple atmosphere-glow shell; these are not NASA PDS observations or authoritative geography.
- The interactive gravity scenario is Earth-only and spherical point-mass; no J2, Moon or solar third-body terms are connected.
- Shuttle axial drag is now coupled to the flight integrator within a bounded NASA flight-model envelope (Mach 15–30, AoA 35–45°), using NASA TM-111566 equation (3) and its 249.9 m² reference area. Lift, rarefied-flow bridging, control-surface effects and the full entry corridor remain unimplemented.
- Hohmann and circularization helpers are ideal two-body calculations. L1/L2/L3, full gravity assists, Lambert rendezvous and docking guidance are not implemented.
- No claim of full Milestone 4 acceptance is made until remaining scope and validation are complete.
- No APK delivered.

- Additional Milestone 4 refinement pushed: explicit flyby-plane normal, Clohessy–Wiltshire rendezvous targeting, equatorial ECI initial orbit, procedural Earth textures, and visual spin about local `rotation.y` after pole alignment. CI is required for every subsequent change.


## 2026-12-03 follow-up

- Pushed Earth visual pole-axis spin correction and removed dead orbital-elements code.
- Documented the barycentric rotating frame for triangular Lagrange coordinates and added Earth–Moon L4/L5 coordinate checks within 1 m.
- Added explicit equatorial circular initial-state checks and distinguished Earth mean radius (6,371,008.8 m) from equatorial radius (6,378,136.6 m) in the safety calculation.
- Added full-period fixed-step orbit-hold test. First CI run failed because the test referenced the wrong fixed-step constant; corrected in the next commit. Do not treat the test suite as green until CI for the corrected branch head completes.
- Fuel and thermal HUD warnings remain intentionally unwired: there is no configured mission burn plan or sourced TPS limit. The HUD is not described as a complete safety system.
- Atmospheric drag is coupled only for the published NASA TM-111566 hypersonic-continuum envelope; no coefficients are extrapolated beyond Mach 15–30 and 35–45° AoA.

- Added an attitude-dependent Shuttle axial-drag integration test; unsupported AoA/Mach states deliberately do not extrapolate the NASA coefficient fit. Commit `e44e69f` contains this coupling; CI for the final drag commit must complete before acceptance.
