# Solar Explorer 3D — Roadmap

The product scope remains the complete simulator described in MASTER_SPEC.md.
The milestones organize implementation and verification; they do not reduce
the final feature scope.

1. Android foundation, local Three.js delivery and repeatable CI.
2. Spacecraft visual systems, cockpit and camera suite.
3. Deterministic 6DOF flight dynamics and propulsion.
4. Gravity, orbital mechanics and Earth flight — implementation in progress; Earth point-mass gravity and two-body orbital kernel added, full atmospheric flight and target-device validation pending.
5. JPL Horizons / SPICE data pipeline and coordinate/time framework.
6. Solar System catalogue and hierarchical gravity sources.
7. Deep-space navigation, interplanetary propulsion and mission planning.
8. Relativistic models with strict physical/fictional mode separation.
9. Thermal, radiation and atmospheric environment models.
10. Landing, terrain contact and surface exploration on eligible bodies.
11. LOD, culling, asset streaming and mobile performance controls.
12. Mission persistence, offline data and scientific information UI.
13. Scientific validation, device performance, compatibility and release readiness.

No feature is complete until its acceptance criteria and tests pass.
No APK is delivered to the user before the complete product is accepted.
