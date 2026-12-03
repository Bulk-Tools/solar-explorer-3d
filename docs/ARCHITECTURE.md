# Solar Explorer 3D — Architecture

## Current foundation

- Android host: Kotlin Activity and Android WebView.
- Local web delivery: AndroidX WebViewAssetLoader using the reserved appassets.androidplatform.net HTTPS origin.
- 3D renderer: Three.js / WebGL 2, bundled locally by Vite.
- Web language: strict TypeScript.
- Structured local metadata: SQLite through Android SQLiteOpenHelper.
- Physics foundation: pure Kotlin SI-unit vector and point-mass Newtonian gravity.
- Flight simulation: deterministic TypeScript 6DOF rigid-body model with a fixed 120 Hz timestep.

## Trust boundaries

- WebView loads only packaged local assets. File/content URL access and cleartext traffic remain disabled.
- Do not add arbitrary JavaScript-to-native execution.
- Any future Kotlin–JavaScript bridge must be versioned, narrow, validated and restricted to the packaged origin.

## Module ownership

- Native Android: lifecycle, WebView, local database, storage and platform APIs.
- Web engine: 3D scene, camera, visual objects and cockpit presentation.
- Spacecraft visuals: historical Space Shuttle-inspired orbiter and fictional Deep Space Shuttle.
- Camera suite: cockpit, chase, inspection, free exploration and surface-view camera transforms.
- Flight simulation: \`src/simulation/flightDynamics.ts\` owns SI-unit state, quaternion attitude, forces, torques, propulsion and propellant flow. It has no Three.js dependency.
- Rendering consumes interpolated simulation state and never advances physics.
- Astronomy: source-controlled ephemerides, frames, time scales and provenance.
- Data: versioned local catalogue and downloaded asset metadata.

## Flight dynamics contract

- Inertial position and velocity: m and m/s.
- Inertial acceleration: m/s².
- Body angular velocity/acceleration: rad/s and rad/s².
- Body axes: +X starboard, +Y up, -Z forward.
- Unit quaternion maps body vectors into the inertial frame.
- Diagonal body moments of inertia: kg·m².
- Mass and propellant: kg; thrust: N; torque: N·m; specific impulse: s.
- Main and RCS forces are transformed from body to inertial coordinates.
- Rotational dynamics use \`I ω_dot = τ - ω × (I ω)\`.
- Main/RCS propellant flow uses \`mdot = thrust / (Isp × g0)\`.
- Semi-implicit Euler advances at a deterministic fixed 120 Hz.
- Rendering interpolates previous/current states; it never mutates authoritative state.

## Configuration and scientific integrity

Historical Space Shuttle OMS/RCS parameters are simulator estimates, not certified flight-hardware data. The Deep Space Shuttle and its propulsion are fictional. Parameters are isolated in immutable configurations.

Cockpit and HUD values are derived from the authoritative simulation state. Altitude is unavailable until a reference body and gravity/ephemeris system exist. Engine temperature and radiation dose are not modelled yet and are labelled accordingly.

## Current limitations

- Gravity, orbital mechanics, atmospheric forces, collisions, thermal effects, radiation and landing are not implemented in this milestone.
- Scene scale is a presentation conversion; Three.js world units are not SI.
- Spacecraft geometry is procedural, not CAD-accurate.
