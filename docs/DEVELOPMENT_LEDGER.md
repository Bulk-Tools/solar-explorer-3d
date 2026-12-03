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

- CI for this Milestone 4 push: pending.
- Physical Galaxy A16 performance target: not measured; 30 FPS not yet established.
- Earth rendering remains a plain blue placeholder; continents, clouds and atmospheric scattering are not yet implemented.
- The interactive gravity scenario is Earth-only and spherical point-mass; no J2, Moon or solar third-body terms are connected.
- Atmospheric density and drag helpers are tested, but drag, lift and aerodynamic heating are not coupled to flight dynamics.
- Hohmann and circularization helpers are ideal two-body calculations. L1/L2/L3, full gravity assists, Lambert rendezvous and docking guidance are not implemented.
- No claim of full Milestone 4 acceptance is made until remaining scope and validation are complete.
- No APK delivered.

- Additional Milestone 4 refinement staged: explicit flyby-plane normal, Clohessy–Wiltshire rendezvous targeting, equatorial ECI initial orbit and Earth rendering spin-rate correction. CI run pending for this follow-up.
