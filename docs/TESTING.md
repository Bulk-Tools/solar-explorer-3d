# Testing Strategy

## Android unit tests

Run from android/:

    ./gradlew testDebugUnitTest

Physics tests validate equations against independently calculated reference
values and document units and tolerances.

## Android emulator tests

Run from android/:

    ./gradlew connectedDebugAndroidTest

The emulator suite currently verifies that MainActivity launches and creates
the local WebView. Expand it to cover WebView asset loading, offline operation,
bridge validation, database migrations, save/restore and installation updates.

## Web engine

The Android Gradle build invokes the web-engine build. The web build runs
TypeScript strict type-checking before Vite bundles Three.js into Android assets.

## Required future suites

- Physics and numerical stability.
- Astronomy reference comparisons (JPL/SPICE, with frames and epochs).
- Relativity and speed-of-light invariants.
- Rendering, LOD, culling and GPU resource disposal.
- UI, camera, touch input and cockpit telemetry.
- Offline database and asset integrity.
- Device performance: frame time, memory, thermal state, storage and battery.

Visual regression tests must use deterministic scenes. Never weaken a
scientific tolerance merely to make CI pass.
