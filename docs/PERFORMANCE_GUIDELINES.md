# Performance Guidelines

Baseline target: stable 30 FPS on the Samsung Galaxy A16 where achievable; 60 FPS is an optimization goal, not a guarantee. Measure frame time, memory, GPU resource use where available, storage, asset latency, battery and thermal throttling.

The rendering and physics object managers must be independent. Use four LOD levels, frustum culling, practical occlusion culling, asynchronous loading, texture streaming, cancellation, pooling and explicit GPU resource disposal.


## Gravity and orbital workloads

Gravity source selection is independent of render visibility. Keep source
positions and GM data separate from Three.js objects. The selector ranks
point-mass acceleration magnitudes and applies a configurable relative
threshold and source cap; the current Earth-only interactive scenario avoids
unvalidated mixed-frame source data. Target-device frame-time profiling for
the 120 Hz physics update remains required.


The procedural Earth surface and cloud textures are 1024×512 CanvasTextures
created once at startup. The current Earth scene is small and does not stream
imagery. Measure GPU frame time and memory on the physical baseline handset
before increasing texture resolution or enabling additional celestial bodies.

## Galaxy A16 physical-device benchmark

The app's performance HUD measures requestAnimationFrame callback cadence, not a
GPU-only timer. It applies a 30-second warm-up, then records a five-minute
foreground session using rolling five-second windows. It reports the minimum
five-second average FPS and maximum five-second 95th-percentile frame time.

Pass criteria for the Samsung Galaxy A16 SM-A165F are: minimum rolling average
at least 30.0 FPS and maximum rolling p95 frame time no greater than 33.3 ms.
Run on the physical handset with Battery Saver off, the display kept awake, the
default Earth-flight scene loaded, and no app switching during the measurement.
Capture the final HUD result. Emulator CI is not a substitute for this device
measurement. Current physical result: N/A — not measured. Do not claim 30 FPS
until the handset run produces a result.

## Android viewport and dock safety

The Android host runs edge-to-edge but constrains the WebView to the native
system-bar and display-cutout insets using a FrameLayout margin. This is needed
because WebView CSS safe-area values may be zero on some Android builds even
when system bars overlay the activity. The HTML layer also uses
`viewport-fit=cover` and safe-area-aware topbar/dock offsets.

The flight-control dock starts collapsed. When expanded it has a 38vh maximum
height and an independently scrollable content region. The camera controller
accepts pointer drags in all five views. The chase target is intentionally
shifted upward in the rendered viewport so the spacecraft remains visible
above the lower dock. Validate final placement on the owner's Galaxy A16; the
emulator screenshot is not a physical-device certification.
