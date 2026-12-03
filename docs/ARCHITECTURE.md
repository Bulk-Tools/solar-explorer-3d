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
- Simulation: authoritative physical state and deterministic fixed-step updates.
- Astronomy: source-controlled ephemerides, frames, time scales and provenance.
- Data: versioned local catalogue and downloaded asset metadata.

## Coordinate and unit policy

- Physics uses SI units.
- Rendering uses a documented scene-scale conversion; Three.js world units
  must never be mistaken for metres without an explicit scale transform.
- Reference frames and epochs must accompany astronomical state vectors.
- Camera changes must not mutate physical state.

## Current visual limitation

The initial shuttle and Earth are explicitly visual placeholders. They are not
engineering-grade models, terrain data or scientifically validated ephemerides.
The current scene is an application/rendering foundation, not a completed
spaceflight simulator.
