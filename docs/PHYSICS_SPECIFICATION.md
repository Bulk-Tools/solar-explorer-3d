# Physics Specification

The authoritative requirements are in `MASTER_SPEC.md`, Parts 4–6 and Part 5. Physics uses SI units and must be independently testable from rendering.

Initial implementation: immutable `Vector3` and point-mass Newtonian gravity using gravitational parameter μ in m³/s². This is a mathematical foundation only; full six-degree-of-freedom dynamics, integration, orbital mechanics and validated environment models remain future work.
