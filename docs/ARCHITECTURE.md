# Solar Explorer 3D — Architecture

## Current foundation

- Android host: Kotlin Activity and Android WebView.
- Local web delivery: AndroidX WebViewAssetLoader using the reserved
  appassets.androidplatform.net HTTPS origin.
- 3D renderer: Three.js / WebGL 2, bundled locally by Vite.
- Web language: strict TypeScript.
- Structured local metadata: SQLite through Android SQLiteOpenHelper.
- Physics foundation: pure Kotlin SI-unit vector and Newtonian gravity code.

## Trust boundaries

- WebView loads only packaged local assets.
- File and content URL access are disabled.
- Cleartext traffic and mixed content are disabled.
- The application has no general Internet permission in this foundation.
- Do not add arbitrary JavaScript-to-native execution.
- Any future Kotlin–JavaScript bridge must be versioned, narrow, validated,
  and restricted to the packaged application origin.

## Module ownership

- Native Android: lifecycle, WebView, local database, storage and platform APIs.
- Web engine: 3D scene, camera, visual objects and cockpit presentation.
- Spacecraft visuals: \`src/spacecraft/spacecraftFactory.ts\` builds the historical
  Space Shuttle-inspired orbiter and the separate fictional Deep Space Shuttle.
- Camera suite: \`src/cameras/cameraController.ts\` owns cockpit, chase,
  inspection, free-exploration and surface-view camera transforms and gestures.
- Simulation: authoritative physical state and deterministic fixed-step updates.
- Astronomy: source-controlled ephemerides, frames, time scales and provenance.
- Data: versioned local catalogue and downloaded asset metadata.

## Camera and cockpit contract

Camera changes are presentation-only and do not mutate spacecraft state.
The camera controller consumes a Three.js spacecraft transform and computes
camera poses independently of any future physics integration.

Cockpit geometry and instrument screens are visual assets. Until the flight
computer and telemetry milestones are implemented, screens explicitly show
that simulation data is inactive. No speed, altitude, fuel, temperature or
radiation values are fabricated.

The surface camera is a camera mode only; it does not imply that terrain,
landing or surface physics already exist.

## Coordinate and unit policy

- Physics uses SI units.
- Rendering uses a documented scene-scale conversion; Three.js world units
  must never be mistaken for metres without an explicit scale transform.
- Reference frames and epochs must accompany astronomical state vectors.
- Camera changes must not mutate physical state.

## Current visual limitations

The two spacecraft are procedural visual models built from Three.js geometry.
The historical orbiter is inspired by the NASA Space Shuttle configuration;
the Deep Space Shuttle is explicitly fictional. These are not CAD-accurate
engineering models, certified spacecraft geometry or validated flight systems.
Earth and its atmosphere remain visual placeholders. No flight dynamics or
real-time telemetry is implemented in this milestone.
