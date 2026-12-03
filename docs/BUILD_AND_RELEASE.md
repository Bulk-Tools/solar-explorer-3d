# Build and Release

- Android project root: `android/`.
- Application ID: `com.solar.explorer3d` (must never change).
- Initial version: versionCode 1, versionName 0.1.0.
- JDK: 17; Android SDK: API 35; Node.js: 22.
- Debug build: `cd android && ./gradlew testDebugUnitTest assembleDebug`.
- Emulator tests: `cd android && ./gradlew connectedDebugAndroidTest`.
- Release signing identity is preserved and loaded only from repository Actions secrets. Never commit signing material or secret values.
- No APK is delivered until the complete application passes acceptance and device validation.


## Milestone 4 verification additions

The web-engine test command covers gravity, orbital mechanics and the bounded
Earth atmosphere helper. CI is required after each milestone push. Physical
Galaxy A16 frame-rate validation is a separate acceptance item and must not
be inferred from emulator success.
