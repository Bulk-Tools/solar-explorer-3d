# Development Ledger

## Milestone status

- Milestone 1 — Android foundation, local Three.js delivery and repeatable CI: complete, reviewed and merged.
- Milestone 2 — Spacecraft visual systems, cockpit and camera suite: implementation in progress.
- Current branch: \`feature/milestone-2-cockpit\`.
- Main branch baseline: merge commit \`6aa8d677dc62700077a18598840fe8607c81a982\`.

## Repository baseline

- Repository: Bulk-Tools/solar-explorer-3d
- Application ID: \`com.solar.explorer3d\`
- Initial version: versionCode 1, versionName 0.1.0
- Release signing identity and repository secret names are preserved.
- Web dependency lockfile: \`android/web-engine/package-lock.json\` is committed.

## Milestone 1 implementation and verification

- Android Gradle project and wrapper bootstrap.
- Kotlin MainActivity with local-only WebViewAssetLoader.
- Locally bundled TypeScript / Three.js scene.
- SQLite metadata schema foundation.
- SI-unit Vector3 and point-mass Newtonian gravity.
- Unit and Android launch smoke tests.
- CI run \`47061768461\`: Android build, unit tests, emulator instrumentation tests and artifact upload passed.
- Muse approved commit \`825a10e23173b0e336d155cafdc285e09ee43264\`.
- PR #1 merged to main; merge commit \`6aa8d677dc62700077a18598840fe8607c81a982\`.

## Milestone 2 scope

- Separate historical Space Shuttle-inspired and fictional Deep Space Shuttle visual configurations.
- Procedural fuselage, nose, wings, tail, cockpit glazing, payload bay details,
  engines, OMS pods, landing gear and thermal tile detailing.
- Deep-space-only visual additions: external tanks, radiators, solar arrays,
  shielding and communications hardware.
- Cockpit interior with instrument panels that clearly mark simulation telemetry inactive.
- Five camera modes: cockpit, third-person chase, spacecraft inspection,
  free exploration and surface view.
- Pointer/touch drag and wheel zoom for orbit-capable camera modes.
- Camera switching remains independent of authoritative physics state.

## Files changed for Milestone 2

- \`android/web-engine/src/main.ts\`
- \`android/web-engine/index.html\`
- \`android/web-engine/src/spacecraft/spacecraftFactory.ts\`
- \`android/web-engine/src/cameras/cameraController.ts\`
- \`docs/ARCHITECTURE.md\`
- \`docs/DEVELOPMENT_LEDGER.md\`
- \`docs/CHANGELOG.md\`

## Verification

- TypeScript strict compilation and Vite bundle: pending CI.
- Android debug build and unit tests: pending CI.
- Android emulator instrumentation tests include a WebView assertion for the rendered canvas, both spacecraft selectors and all five camera modes: pending CI.
- Physical Samsung Galaxy A16 visual/performance validation: pending.
- No APK delivered.

## Known limitations and next tasks

- Procedural spacecraft are visual approximations, not CAD models.
- Camera mode switching hides the external mesh while cockpit geometry is shown, so the cockpit view is not occluded by the exterior hull.
- The surface camera is a view mode, not a landing or terrain system.
- Cockpit displays do not yet receive simulation telemetry; no values are invented.
- Flight dynamics, propulsion and authoritative spacecraft state belong to Milestone 3.
- Run CI, inspect the build and test results, fix any defects, then stop for Muse review.
