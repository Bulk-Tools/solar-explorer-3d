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
