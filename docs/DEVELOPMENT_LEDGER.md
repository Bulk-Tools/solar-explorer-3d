# Development Ledger

## Milestone status

- Milestone 1 — Android foundation, local Three.js delivery and repeatable CI: complete, reviewed and merged.
- Milestone 2 — spacecraft visual systems, cockpit and camera suite: complete, reviewed and merged.
- Milestone 3 — deterministic 6DOF dynamics and propulsion: complete; PR #3 merged.
- Milestone 4 — gravity, orbital mechanics, Earth flight and requested phone usability fixes: implementation complete; PR #4 open for review.
- Milestone 5 — JPL Horizons / NAIF SPICE / NASA PDS data pipeline: not started.
- Milestone 6 — extensible celestial catalogue, hierarchical gravity and lazy-loaded body visuals: not started.
- Milestone 7: not started and out of scope for this batch.
- Current branch: feature/milestones-4-5-6.
- Milestone 4 PR: https://github.com/Bulk-Tools/solar-explorer-3d/pull/4
- Batch base: c508fc308ee3960c45f3d32756aba7ece1c34762.

## Milestone 4 implementation

- Earth point-mass gravity and source-selection helpers; Earth is currently the only connected live gravity source.
- Earth-centred equatorial circular 400 km initial state; Kepler elements/propagation, escape and circular velocities, circularization impulse, Hohmann transfer and RK4 validation.
- CR3BP Lagrange points, patched-conic flyby velocity and linearized Clohessy–Wiltshire rendezvous helper.
- Earth mean/equatorial radii are separately named; L4/L5 coordinates are documented in the barycentric rotating frame.
- US Standard Atmosphere 1976 lower atmosphere and Table II upper-atmosphere interpolation through 220 km.
- NASA-TM-111566 continuum, free-molecular and Knudsen-transition coefficient functions. The flight integrator applies flow-aligned drag and lift when the source model domain is satisfied; unsupported transitional states are flagged rather than extrapolated.
- Sutton–Graves stagnation heating estimate is displayed only within its continuum/hypersonic domain. It is not a TPS limit.
- Calculation-driven surface-intersection, orbital-decay and informational heating-active indicators are wired. Fuel and TPS-limit warnings remain unwired because there is no real burn plan or sourced TPS limit; the safety HUD is not complete.
- Five-minute frame-cadence benchmark is implemented for owner-run Galaxy A16 validation.
- Android WebView is laid out inside native system-bar and display-cutout insets. CSS viewport-fit/safe-area constraints remain as an additional web-layer guard.
- The control dock is collapsed by default, expands on request, scrolls internally and is limited to 38vh. Canvas drag adjusts camera yaw/pitch in all five camera modes. Chase framing is closer and shifted above the dock; a spacecraft-attached fill light is present.

## Acceptance and verification

- Tests cover Earth/Sun GM/r², Earth escape speed, equatorial circular initial state, circularization impulse, full-period 400 km orbit hold, Earth–Moon L4/L5, atmosphere reference points, rarefied-flow coefficient regimes, drag/lift, heating and flight-computer indicators.
- Android instrumentation verifies the WebView safe-area margins, viewport-fit metadata, collapsed dock state, spacecraft selectors and five camera modes.
- CI run 47098843953 passed on the pre-phone-fix M4 head.
- CI run 47103474825 passed on commit 1bbc43312b468aa73384f3a443fbfad2fadc6d5a.
- CI run 47104357954 passed on commit e5ade62efbf2cb6bd4a7c0a405914191550422e6.
- CI run 47105178019 passed on commit 631249e7f1714cfaaa581dfa89f0653d29f989fd, including Android emulator instrumentation tests and screenshot evidence.
- Muse's local npm test/build results are not visible in this chat; do not claim them as independently verified.
- Galaxy A16 SM-A165F 30 FPS / five-minute physical benchmark is owner-run. No physical-device result is claimed by this implementation. In-app procedure: 30 s warm-up, five-minute foreground measurement, minimum rolling five-second average FPS and maximum rolling p95 frame time. Pass target: minimum average ≥30 FPS and maximum p95 ≤33.3 ms. Emulator results do not substitute for the handset measurement.
- No APK release delivered.

## Remaining Milestone 4 limitations

- Transitional aerodynamic cases outside the NASA continuum Mach/AoA fit remain unsupported; no coefficients are extrapolated. Upper-atmosphere speed of sound uses an approximate gamma interpolation.
- No atmospheric winds, control-surface deflections, full vehicle TPS thermal response, or solar-activity-driven thermosphere variation.
- Live gravity is spherical Earth point mass; J2 and Moon/Sun third-body ephemerides are not connected.
- Procedural Earth imagery is illustrative, not NASA PDS imagery.
- PR #4 is awaiting review. Do not merge it or request Muse review until Milestones 5 and 6 are complete.
