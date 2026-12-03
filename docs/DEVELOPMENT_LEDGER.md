# Development Ledger

## Milestone status

- Milestone 1 — Android foundation, local Three.js delivery and repeatable CI: complete, reviewed and merged.
- Milestone 2 — spacecraft visual systems, cockpit and camera suite: complete, reviewed and merged.
- Milestone 3 — deterministic 6DOF dynamics and propulsion: complete; PR #3 merged.
- Milestone 4 — gravity, orbital mechanics and Earth flight: implementation in progress; software acceptance coverage expanded, physical Galaxy A16 performance result pending.
- Milestones 5–6: not started.
- Current branch: feature/milestones-4-5-6; do not merge this batch branch.
- Batch base: c508fc308ee3960c45f3d32756aba7ece1c34762.

## Milestone 4 implementation

- Earth point-mass gravity and source-selection helpers; Earth is currently the only connected live gravity source.
- Earth-centred equatorial circular 400 km initial state; Kepler elements/propagation, escape and circular velocities, circularization impulse, Hohmann transfer and RK4 validation.
- CR3BP Lagrange points, patched-conic flyby velocity and linearized Clohessy–Wiltshire rendezvous helper.
- Earth mean/equatorial radii are separately named; L4/L5 coordinates are documented in the barycentric rotating frame.
- US Standard Atmosphere 1976 lower atmosphere and Table II upper-atmosphere interpolation through 220 km.
- NASA-TM-111566 continuum, free-molecular and Knudsen-transition coefficient functions. The flight integrator applies flow-aligned drag and lift when the source model domain is satisfied; unsupported transitional states are flagged rather than extrapolated.
- Sutton–Graves stagnation heating estimate is displayed only within its continuum/hypersonic domain. It is not a TPS limit.
- Calculation-driven surface-intersection, orbital-decay and informational heating-active indicators are wired. Fuel and TPS-limit warnings remain unwired because there is no real burn plan or sourced TPS limit.
- Added in-app five-minute frame-cadence benchmark for physical Galaxy A16 validation.

## Acceptance and verification

- Tests cover Earth/Sun GM/r², Earth escape speed, equatorial circular initial state, circularization impulse, full-period 400 km orbit hold, Earth–Moon L4/L5, atmosphere reference points, rarefied-flow coefficient regimes, drag/lift, heating and flight-computer indicators.
- Latest branch CI is tracked by commit SHA; do not mark this milestone green until the run for the exact current head concludes success.
- Muse's local npm test/build results are not visible in this chat; do not claim them as independently verified.
- Galaxy A16 SM-A165F physical benchmark: N/A — not measured. In-app procedure: 30 s warm-up, five-minute foreground measurement, minimum rolling five-second average FPS and maximum rolling p95 frame time. Pass target: minimum average ≥30 FPS and maximum p95 ≤33.3 ms. Emulator results do not substitute for the handset measurement.
- No APK delivered.

## Remaining Milestone 4 limitations

- Transitional aerodynamic cases outside the NASA continuum Mach/AoA fit remain unsupported; no coefficients are extrapolated. Upper-atmosphere speed of sound uses an approximate gamma interpolation.
- No atmospheric winds, control-surface deflections, full vehicle TPS thermal response, or solar-activity-driven thermosphere variation.
- Live gravity is spherical Earth point mass; J2 and Moon/Sun third-body ephemerides are not connected.
- Procedural Earth imagery is illustrative, not NASA PDS imagery.
- Milestone 4 is not declared complete until CI, Muse review, and the physical Galaxy A16 benchmark are all accepted.
