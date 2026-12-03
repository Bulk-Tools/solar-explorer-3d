# Performance Guidelines

Baseline target: stable 30 FPS on the Samsung Galaxy A16 where achievable; 60 FPS is an optimization goal, not a guarantee. Measure frame time, memory, GPU resource use where available, storage, asset latency, battery and thermal throttling.

The rendering and physics object managers must be independent. Use four LOD levels, frustum culling, practical occlusion culling, asynchronous loading, texture streaming, cancellation, pooling and explicit GPU resource disposal.
