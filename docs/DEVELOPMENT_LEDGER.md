# Development Ledger

## Current milestone

Stage 1 — Android and rendering foundation.

## Repository baseline

- Repository: Bulk-Tools/solar-explorer-3d
- Base branch: main
- Implementation branch: feature/android-foundation
- Application ID: com.solar.explorer3d
- Initial version: versionCode 1, versionName 0.1.0
- Release signing identity and repository secret names are preserved.

## Stage 1 implementation

- Android Gradle project and wrapper bootstrap.
- Kotlin MainActivity with local-only WebViewAssetLoader.
- Locally bundled TypeScript / Three.js scene.
- SQLite metadata schema foundation.
- SI-unit Vector3 and point-mass Newtonian gravity.
- Unit and Android launch smoke tests.
- Architecture, roadmap and testing documentation.

## Verification

- Source files committed to the implementation branch.
- Build and emulator verification: pending GitHub Actions run.
- Physical Samsung Galaxy A16 validation: pending.
- No APK delivered.

## Known limitations

- Shuttle and Earth are visual placeholders.
- No validated ephemeris, flight dynamics, mission simulation or production
  celestial datasets are implemented in this milestone.
- Web dependency versions are pinned in package.json; npm lockfile is not yet
  committed. A lockfile should be generated and reviewed before release builds.
- The Gradle wrapper JAR is stored as base64 text and decoded locally by
  gradlew, because the repository write interface accepts text files.

## Next action

Run CI on this branch, resolve build/test failures, then request Muse review
before starting the next major implementation milestone.
