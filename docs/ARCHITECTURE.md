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


## Milestone 4 — Earth gravity and orbital kernel

- The TypeScript simulation remains authoritative for spacecraft state.
- `simulation/gravity.ts` superposes selected point-mass sources whose position
  vectors must share a documented inertial frame and epoch.
- `simulation/orbitalMechanics.ts` converts Cartesian states and osculating
  Keplerian elements, propagates two-body conics, and calculates escape,
  circularization and Hohmann-transfer quantities.
- The initial interactive scenario is a 400 km circular, equatorial Earth orbit (inclination 0°) in an
  Earth-centred inertial frame with J2000-aligned axes. The initial state is
  derived from the JPL DE440 Earth GM and the circular-orbit equation.
- Earth is the sole active gravity source in this initial scenario. Other
  bodies require a common-epoch ephemeris before they can be added.
- The visual Earth rotation is about the aligned local `rotation.y` axis after the globe's `rotation.x = PI/2` pole alignment; this is presentation-only and never rotates the ECI physics frame.
- The Earth sphere uses a render radius of 8 scene units. Spacecraft geometry
  is intentionally presentation-scaled and is not physically proportional to
  Earth; physical state vectors remain SI. This is a known visual limitation.
- `simulation/earthAtmosphere.ts` implements the US Standard Atmosphere 1976
  lower-atmosphere layers through 86 km geopotential altitude, drag and lift
  acceleration helpers, and a Sutton–Graves stagnation heating correlation.
  It does not extrapolate thermospheric density.
- `simulation/flightSafety.ts` evaluates osculating surface-intersection risk,
  planned-burn fuel margin and configured thermal-limit exceedance. The HUD
  currently displays the geometric orbit warning only.
- The Space Shuttle configuration couples axial drag into the fixed-step integrator only in the NASA TM-111566 hypersonic-continuum envelope (Mach 15–30 and 35–45° angle of attack). It uses the report's 249.9 m² reference area and equation (3) coefficient fit. Angle of attack is computed from body -Z forward transformed by the attitude quaternion; unsupported Mach/AoA/altitude states are not extrapolated. This is not a complete entry aerodynamics model.


### Earth surface rendering status

The globe now uses deterministic procedural continent and cloud textures plus
an atmosphere-glow shell. These are explicitly labelled procedural
illustrations, not NASA PDS observations or geographically authoritative maps.


- The Earth render pole is aligned with the physical ECI +Z axis. The globe's
  visual spin uses the nominal Earth angular rate; it is presentation-only and
  does not rotate the inertial physics frame.
- Close-range rendezvous planning uses Clohessy–Wiltshire equations in the
  radial/transverse/normal (RTN) frame for a circular reference orbit. It is a
  linearized two-impulse targeting model, not docking contact simulation.

## Milestone 5 — astronomy data ingestion

- `astronomy/DatasetPassport` validates source URI, retrieval time, frame,
  time scale, source units, TDB validity interval, uncertainty description,
  version, attribution and optional SHA-256.
- `HorizonsApiClient` requests geometric ICRF/TDB state vectors and checks the
  API signature. `HorizonsVectorParser` converts KM-S to SI, preserves formal
  uncertainties where supplied, and hashes the response text.
- `SpiceKernelManifestParser` inventories NAIF meta-kernel dependencies.
  `SpiceStateVectorCsvParser` imports state exports generated by CSPICE and
  converts ET seconds past J2000 TDB to TDB Julian dates.
- `Pds4LabelParser` extracts core PDS4 identity, citation and file metadata.
- `AstronomyDatasetRepository` persists datasets and state vectors in SQLite
  v2. Local reads do not invoke network access; explicit refresh is separate.
- Binary SPK decoding/CSPICE JNI and full PDS4 schema/binary-array validation
  are not included and are documented as external-tool/validation limits.
