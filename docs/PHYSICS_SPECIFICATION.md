# Physics Specification

The authoritative requirements are in \`MASTER_SPEC.md\`, Parts 3–6 and 17. All physical calculations use SI units and are independently testable.

## Existing foundation

- Immutable Kotlin \`Vector3\`.
- Point-mass Newtonian gravity using gravitational parameter μ in m³/s².

## Milestone 3 — 6DOF dynamics and propulsion

### State and reference frame

- Inertial position: m; velocity: m/s; acceleration: m/s².
- Body angular velocity/acceleration: rad/s and rad/s².
- Unit quaternion maps body axes into inertial axes.
- Body convention: +X starboard, +Y up, -Z forward.
- Body diagonal moments of inertia: kg·m².
- Mass and propellant: kg; force/thrust: N; torque: N·m; Isp: s.

### Rigid-body equations

\`F_world = q · F_body · q⁻¹\`

\`a_world = F_world / m\`

\`v_next = v + a Δt\`

\`r_next = r + v_next Δt\`

Rotational dynamics in body coordinates:

\`I ω_dot = τ - ω × (I ω)\`

Attitude is integrated with a quaternion increment and normalized after each step. Euler angles are display-only.

### Propulsion

Main propulsion acts along body -Z. RCS provides three-axis translation and three-axis torque control. Propellant flow uses:

\`mdot = thrust / (Isp × g0)\`, where \`g0 = 9.80665 m/s²\`.

RCS torque consumption uses the configured effective thruster lever arm to estimate equivalent force. Propellant cannot become negative; actuator output is reduced when the tank cannot supply a full step.

### Numerical integration

- Fixed timestep: 1/120 s.
- Integrator: semi-implicit Euler.
- Rendering and physics loops are independent.
- Interpolation never modifies authoritative simulation state.
- Background catch-up is capped; no variable physics timestep is introduced.

### Parameter provenance

Historical Shuttle OMS/RCS values are simulator estimates, not certified hardware data. The Deep Space Shuttle and its propulsion are fictional. Values are isolated in configuration objects.

### Excluded until later milestones

- Gravity and orbital flight (Milestone 4).
- Atmospheric drag, lift and entry (later milestone).
- JPL/SPICE ephemerides and reference frames (Milestone 5).
- Thermal and radiation environments (Milestone 9).
- Landing and terrain contact (Milestone 10).

No altitude, temperature or radiation value is fabricated while its model is absent.
