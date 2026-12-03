# Development Ledger

## Milestone status

- Milestone 1 — Android foundation, local Three.js delivery and repeatable CI: complete, reviewed and merged.
- Milestone 2 — Spacecraft visual systems, cockpit and camera suite: complete, reviewed and merged.
- Milestone 3 — Deterministic 6DOF flight dynamics and propulsion: implementation pushed; awaiting CI and Muse review.
- Current branch: \`feature/milestone-3-flight\`.
- Main branch baseline: \`db91448476061f79166d482cd31cf7576d0e1729\`.

## Repository baseline

- Repository: Bulk-Tools/solar-explorer-3d.
- Application ID: \`com.solar.explorer3d\`.
- Initial version: versionCode 1, versionName 0.1.0.
- Release signing identity and secret names are preserved.
- Web dependency lockfile is committed.

## Milestone 1 verification

- Android foundation, local-only WebView, Three.js bundle, SQLite schema foundation and Kotlin physics primitives.
- CI run \`47061768461\` passed build, unit tests, emulator tests and artifact upload.
- Muse approved commit \`825a10e23173b0e336d155cafdc285e09ee43264\`.
- PR #1 merged; merge commit \`6aa8d677dc62700077a18598840fe8607c81a982\`.

## Milestone 2 verification

- Separate Space Shuttle-inspired and fictional Deep Space Shuttle visual configurations.
- Cockpit interior, instrument panels and five camera modes.
- Instrumentation test verifies WebGL canvas, both spacecraft selectors and all five camera modes.
- CI run \`47064520860\` passed build, unit tests, emulator tests and artifact upload.
- Muse approved Milestone 2.
- PR #2 merged; merge commit \`db91448476061f79166d482cd31cf7576d0e1729\`.

## Milestone 3 scope

- Deterministic 6DOF rigid-body state in SI units.
- Quaternion attitude integration and body-frame angular velocity.
- Main propulsion, three-axis RCS translation and three-axis attitude control.
- Configurable dry mass, propellant, thrust, specific impulse and diagonal inertia.
- Propellant consumption and variable spacecraft mass.
- Fixed 120 Hz simulation independent from rendering.
- Cockpit/HUD telemetry sourced from simulation state only.
- Touch and keyboard controls for six-axis operation.

## Files changed for Milestone 3

- \`android/web-engine/src/simulation/flightDynamics.ts\`
- \`android/web-engine/src/simulation/flightDynamics.test.mjs\`
- \`android/web-engine/src/main.ts\`
- \`android/web-engine/src/spacecraft/spacecraftFactory.ts\`
- \`android/web-engine/index.html\`
- \`android/web-engine/package.json\`
- \`.github/workflows/android-ci.yml\`
- \`docs/ARCHITECTURE.md\`
- \`docs/PHYSICS_SPECIFICATION.md\`
- \`docs/DEVELOPMENT_LEDGER.md\`
- \`docs/CHANGELOG.md\`
- \`docs/TESTING.md\`

## Verification

- Deterministic Node.js flight physics tests: pending CI.
- TypeScript strict compilation and Vite bundle: pending CI.
- Android debug build and Kotlin unit tests: pending CI.
- Android emulator instrumentation tests: pending CI.
- Physical Samsung Galaxy A16 control/performance validation: pending.
- No APK delivered.

## Known limitations and next tasks

- Gravity and orbital mechanics are Milestone 4.
- Historical OMS/RCS values are simulator estimates; Deep Space Shuttle parameters are fictional.
- No atmosphere, collision, thermal, radiation or landing model is active.
- Altitude, engine temperature and radiation dose are displayed as not modelled.
- Inspect CI, fix every failure, then stop for Muse review.

## Milestone 3 follow-up corrections

- Corrected HUD attitude display order to roll / pitch / yaw (Euler Z / X / Y), matching the cockpit instruments.
- Added additive-blended main-engine flame and glow visuals at all three modeled engine bells. The three bells and exhaust assemblies share one triangular engine-position definition; all three respond together to simulated main thrust, and zero thrust hides all exhaust.
- Window blur now resets throttle, translation and rotation; the slider and percentage label are synchronized to zero.
- Updated historical Space Shuttle Orbiter dry mass to 78,000 kg and retained the simulator-estimate / not-flight-certified label.
- Added a regression test for the Orbiter dry mass and parameter-status label.
- Follow-up CI and Muse review: pending.

- Added a regression test asserting the three main-engine bell positions form the intended triangular layout.
- Three-engine visual correction: pending CI and Muse review.
