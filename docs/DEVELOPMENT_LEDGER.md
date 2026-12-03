# Development Ledger

## Milestone status

- Milestone 1 — Android foundation, local Three.js delivery and repeatable CI: complete, reviewed and merged.
- Milestone 2 — spacecraft visual systems, cockpit and camera suite: complete, reviewed and merged.
- Milestone 3 — deterministic 6DOF dynamics and propulsion: complete; PR #3 merged.
- Milestone 4 — gravity, orbital mechanics, Earth flight and phone usability: implementation complete; PR #4 open.
- Milestone 5 — JPL Horizons / NAIF SPICE / NASA PDS4 ingestion and offline SQLite cache: first-run JPL ephemeris seeding and a database-backed flight HUD consumer are integrated; verification follows this commit.
- Milestone 6 — extensible celestial catalogue, hierarchical gravity and lazy-loaded body visuals: in progress; flight-step SOI selection and lazy preview tests are present.
- Milestone 7: not started and out of scope.
- Current branch: feature/milestones-4-5-6.
- Milestone 4 PR: https://github.com/Bulk-Tools/solar-explorer-3d/pull/4
- Muse review is intentionally deferred until Milestone 6 is complete.

## Milestone 4 summary

- Earth point-mass gravity, orbital elements/propagation, transfer helpers, CR3BP Lagrange points, flyby and linearized rendezvous helpers.
- US Standard Atmosphere 1976 through 220 km and bounded NASA-TM-111566 drag/lift.
- Sutton–Graves stagnation heat-flux estimate; calculation-driven surface, orbital-decay and informational heating indicators.
- Fuel and TPS-limit warnings remain unwired because no real burn plan or sourced vehicle TPS limit exists; the safety HUD is not complete.
- Android WebView is constrained to native system-bar/cutout insets; CSS viewport-fit/safe-area constraints remain as a second guard.
- Dock collapsed by default, expandable and scrollable; drag-to-look works in all five camera modes; chase framing and ship fill lighting updated.
- CI run 47106415520 passed for the M4 mobile safe-area instrumentation/documentation commit c318513.
- Owner runs the physical Galaxy A16 five-minute 30 FPS benchmark. No physical-device result is claimed here.

## Milestone 5 implementation

- Complete dataset passport validation with source URI, retrieval time, frame, time scale, source units, TDB validity, uncertainty, version, attribution and SHA-256 when available.
- JPL Horizons API client verifies the JSON signature/version and imports geometric ICRF/TDB vectors, converts km and km/s to SI, and preserves formal per-axis 1-sigma uncertainties when available.
- Ceres regression fixture uses a real JPL Horizons response (API signature 1.2; solution JPL#48 / DE441) and asserts the parsed vector matches within the published 1-sigma position uncertainty.
- NAIF meta-kernel inventory parser plus CSPICE-export state-vector CSV importer; ET conversion follows NAIF's J2000 TDB epoch definition.
- PDS4 XML label metadata parser and product metadata persistence.
- SQLite v2 adds state vectors, SPICE kernel inventory and PDS product tables; v3 expands the celestial catalogue schema. Offline cache reads never call the network.
- First-run offline seeding persists verified JPL Horizons ICRF/TDB barycentric state vectors for Sun, Earth, Moon and Ceres at TDB JD 2451544.5. A read-only Android JavaScript bridge supplies those SI vectors to the TypeScript flight HUD.
- Kotlin and TypeScript load one bundled coordinate/time contract. Horizons/SPICE km, km/s and ET conversions are centralized in Kotlin; TypeScript validates ICRF/TDB and consumes SI without re-conversion.
- Explicit limitation: no native CSPICE/SPK binary reader or JNI is bundled. CSPICE-generated state exports are imported. PDS4 parser extracts core labels but is not a complete schema/Schematron or binary-array decoder.

## Milestone 5 verification

- CI run 47119099186 passed on commit 584fd59803e0f754b078a7fd72056423680ca710: expanded npm test, Android build/unit tests and emulator smoke test all succeeded.
- Startup catalogue migration, four-body Horizons seed idempotency, Ceres SI/uncertainty values and shared ICRF/TDB contract are covered by instrumented tests.
- Muse's separate local test/build results are not visible in this chat; do not claim them as independently verified.

## Milestone 6 implementation

- The flight integrator now selects one gravity source by descending the Sun → Earth → Moon/Ceres parent hierarchy at every fixed physics step. Sphere-of-influence radii use a = a_parent-child × (GM_child/GM_parent)^(2/5); tests verify Earth, Moon and Ceres source selection across nested boundaries.
- The live candidate source set is built from the first-run JPL Horizons database snapshot (Sun, Earth, Moon and Ceres), transformed from the common SSB ICRF state into the Earth-centred inertial frame used by the flight integrator.
- Source positions are advanced from the common TDB JD 2451544.5 epoch using their cached inertial velocities (first-order constant-velocity drift). This is a short-interval local approximation, not a full SPICE/Horizons propagation or N-body integration.
- Celestial visual previews are loaded only on demand. The LRU cache is capped at two meshes and disposes evicted GPU resources; the catalogue tests are included in npm test.
- The 30-second warm-up / five-minute device benchmark reports minimum rolling five-second average FPS and maximum rolling p95 frame time. The owner must run it on the Galaxy A16; no physical-device FPS number is claimed by this work.
- Milestone 6 code acceptance is covered by lazy-load/LRU tests, step-integrator SOI source-switch tests and the Android build/emulator CI. The handset 30 FPS measurement remains an owner-run acceptance item.

