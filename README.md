# Solar Explorer 3D

Solar Explorer 3D is an interactive, physics-driven 3D spaceflight and Solar
System exploration simulator for Android.

## Project specification

- [Master Engineering Specification](docs/MASTER_SPEC.md) — authoritative
  product, physics, astronomy, rendering, performance and validation requirements.
- [Architecture](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [Testing strategy](docs/TESTING.md)
- [Development ledger](docs/DEVELOPMENT_LEDGER.md)

## Android project

The Android Gradle project is in `android/`. The native host is Kotlin. The
offline web engine is strict TypeScript with Three.js, bundled into Android
assets by Vite. SQLite stores structured local metadata.

### Requirements

- JDK 17
- Android SDK with API 35
- Node.js 22 or later
- Android platform tools for emulator/device testing

### Build

    cd android
    chmod +x ./gradlew
    ./gradlew testDebugUnitTest assembleDebug

The Gradle build installs pinned web-engine dependencies, type-checks
TypeScript and bundles the local Three.js application before Android packaging.

### Emulator tests

    ./gradlew connectedDebugAndroidTest

## Security and signing

The application ID is permanently `com.solar.explorer3d`. The release signing
identity is managed through GitHub Actions Secrets. Never commit a keystore,
password, token, local.properties file or secret value.

## Development status

Milestones 1–3 are merged. Milestone 4 is under implementation on
`feature/milestones-4-5-6`: Earth-centred Newtonian gravity, Keplerian orbit
calculations and a bounded US Standard Atmosphere model are being added.
The Earth rendering and spacecraft visual scale remain approximations; target-
phone performance and complete Earth re-entry validation are still pending.
No user release APK is available.
