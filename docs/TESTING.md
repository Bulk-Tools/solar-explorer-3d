# Testing Strategy

## Android unit tests

Run from android/:

    ./gradlew testDebugUnitTest

Physics tests validate equations against independently calculated reference values and document units and tolerances.

## Android emulator tests

Run from android/:

    ./gradlew connectedDebugAndroidTest

The emulator suite verifies application startup, local WebView loading, both spacecraft selectors and all five camera controls.

## Web engine and simulation tests

Run from android/web-engine/:

    npm test
    npm run build

The deterministic flight test suite uses Node.js 22's built-in test runner and TypeScript type stripping. It validates forward thrust, three-axis translation, three-axis attitude control, quaternion normalization, fuel consumption, fuel exhaustion, inertial motion and fixed-step determinism.

The production web build runs strict TypeScript checking before Vite bundles the simulation and Three.js into Android assets.

## Required future suites

- Gravity and orbital dynamics.
- Numerical convergence and conservation properties.
- Astronomy reference comparisons (JPL/SPICE, with frames and epochs).
- Relativity and speed-of-light invariants.
- Rendering, LOD, culling and GPU resource disposal.
- UI, camera, touch input and cockpit telemetry.
- Offline database and asset integrity.
- Device performance: frame time, memory, thermal state, storage and battery.

Never weaken a scientific tolerance merely to make CI pass.
