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


## Milestone 4 web tests

The Node built-in test suite now includes:
- Earth and solar point-mass acceleration against GM/r².
- Linear superposition and low-Earth-orbit source ranking.
- Escape velocity, Cartesian/Keplerian conversion, circular propagation,
  circularization delta-v and Hohmann transfer checks.
- US Standard Atmosphere sea-level density, altitude trend and bounded domain.
- Drag direction and integration of Earth gravity into the flight state.

Run with `cd android/web-engine && npm test`. The physical Samsung Galaxy A16
30 FPS target and visual Earth validation are not established by CI tests.


Additional Milestone 4 tests cover:
- Full-revolution numerical circular-orbit propagation with RK4.
- Parabolic trajectory classification and propagation.
- L1/L2/L3 ordering in the Earth–Moon circular restricted three-body model.
- Patched-conic flyby speed conservation.
- Orbital surface-intersection, rocket-equation fuel and configured thermal
  limit warnings.
- Lift direction and Sutton–Graves heating-correlation velocity scaling.

- Clohessy–Wiltshire rendezvous tests verify that the planned departure and
  arrival impulses drive relative position and velocity to the target state
  under the model's circular-reference-orbit assumptions.

## Milestone 5 astronomy ingestion tests

- Dataset passport validation rejects missing source URI, reversed validity,
  missing uncertainty description and missing attribution.
- Horizons parser tests use a real JPL Ceres VECTORS response with formal
  uncertainty and a major-body response without formal uncertainty.
- SPICE tests cover meta-kernel path inventory, path traversal rejection,
  ET-to-TDB conversion and km/km-s to SI conversion.
- PDS4 tests cover logical identifier, version, modification date, citation
  and file metadata extraction.
- Android instrumentation tests cover version-1 to version-2 additive
  migration and cache-only ephemeris reads.
