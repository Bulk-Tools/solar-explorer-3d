# solar-explorer-3d
Solar Explorer 3D — interactive, physics-driven 3D spaceflight and Solar System exploration simulator for Android.

## Project docs

- [Master Engineering Specification](docs/MASTER_SPEC.md) — the full Parts 1–20 spec for Solar Explorer 3D.
- [Android CI workflow](.github/workflows/android-ci.yml) — builds the debug APK, runs unit tests, then emulator tests; signs the release APK on main.
- [Muse repair workflow](.github/workflows/muse-repair.yml) — manual dispatch only; repairs `feature/*` and `muse/*` branches, never `main`. Needs the `META_API_KEY` secret (paid Meta API key) before it can run.
