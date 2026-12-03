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

### Items outside Milestone 3 scope (addressed in later milestones)

- Gravity and orbital flight (Milestone 4).
- Atmospheric drag, lift and bounded entry aerodynamics (Milestone 4).
- JPL/SPICE ephemerides and reference frames (Milestone 5).
- Thermal and radiation environments (Milestone 9).
- Landing and terrain contact (Milestone 10).

No altitude, temperature or radiation value is fabricated while its model is absent.


## Milestone 4 — gravity, orbital mechanics and Earth flight

### Gravity and orbital mechanics

- Newtonian point-mass acceleration is a = μ(r_body-r_ship)/|r_body-r_ship|³. Earth and Sun GM/r² reference tests are included. The interactive flight scenario currently uses Earth-only spherical point-mass gravity; J2 and third-body forces are not connected.
- Earth GM is 398600.435507 km³/s² (JPL DE440, converted to SI). The initial 400 km state is equatorial and circular: position +X, tangential velocity +Y, inclination 0°, eccentricity 0. Mean radius (6,371,008.8 m) and equatorial radius (6,378,136.6 m) remain distinct.
- Keplerian state conversion and propagation support elliptic, parabolic and hyperbolic conics. Escape/circular velocity, tangential circularization impulse, Hohmann transfer and RK4 two-body propagation are implemented.
- The 400 km circular-orbit acceptance test integrates one full period at the fixed 1/120 s step and checks final radius within 100 m and speed within 1 m/s.
- L1/L2/L3 use the collinear CR3BP approximation. L4/L5 use barycentric rotating coordinates: primary x = −μa, secondary x = (1−μ)a, z = 0. Earth–Moon L4/L5 tests use μ = 0.0121505856 and 384,400,000 m separation.
- Patched-conic flyby velocity turns and linearized Clohessy–Wiltshire rendezvous targeting are available; neither is full n-body mission planning or a nonlinear docking controller.

### Atmosphere, entry aerodynamics and heating

- The atmosphere is bounded to 0–220 km. The lower layers use US Standard Atmosphere 1976 geopotential data. The 86–220 km segment uses Table II number-density, mean-particle-speed, mean-free-path and mean-molecular-mass anchors; density and mean free path are log-interpolated, while particle speed and molecular mass are linearly interpolated. Temperature, pressure and density are derived from those kinetic quantities. Upper-atmosphere speed of sound uses an explicitly approximate gamma interpolation from diatomic-air to monatomic-gas limits. No values are extrapolated above 220 km or below the model floor.
- NASA-TM-111566 provides continuum axial/normal fits (Mach 15–30, AoA 35–45°), free-molecular fits (AoA 0–60°), and Knudsen transition blends. The simulator computes Cd = Ca cos(alpha) + Cn sin(alpha) and Cl = Cn cos(alpha) − Ca sin(alpha), then applies both drag and lift. Reference area is 249.9 m² and the report's reference chord is 12.058 m.
- A free-molecular result is used only when the transition blend reaches its free-molecular asymptote. Transitional states requiring a continuum fit outside its Mach/AoA domain return no aerodynamic force and display an explicit model-domain indicator; they are not silently extrapolated.
- Atmospheric telemetry includes density, pressure, temperature, Mach, AoA, Knudsen number, drag/lift coefficients and accelerations. The model assumes zero atmospheric wind and omits control-surface deflections and detailed thermosphere composition/solar-activity variation.
- Sutton–Graves stagnation heat flux is calculated only for Mach ≥5 and Kn ≤10⁻³, using the documented 62 in (1.5748 m) Orbiter nose radius. It is an engineering stagnation-point estimate, not a surface-temperature model, TPS limit or safety certification.

### Flight-computer indicators and acceptance

- Surface-intersection warnings use current radius and osculating periapsis.
- Orbital-decay warning uses instantaneous drag work dε/dt = v·a_drag and da/dt = 2a²(dε/dt)/μ; per-orbit change is labelled as an instantaneous-rate estimate.
- Positive modelled Sutton–Graves heat flux generates an informational heating-active indicator. It does not compare against an invented TPS threshold. Fuel and TPS-limit warnings remain unwired because there is no configured mission burn plan or sourced vehicle TPS limit; the safety HUD is explicitly incomplete.
- Acceptance coverage includes Earth/Sun GM/r², Earth escape speed, circular initial orbit, circularization impulse, full-period fixed-step orbit hold, Earth–Moon L4/L5 coordinates, standard-atmosphere reference values, Shuttle continuum/transition/free-molecular coefficients, drag/lift coupling, heating telemetry and calculation-driven flight-computer indicators.

### Remaining Milestone 4 limitations

- The upper-atmosphere speed-of-sound interpolation is approximate; the Shuttle aerodynamic fit has unsupported transitional combinations where its continuum Mach/AoA domain is not satisfied. No coefficient is fabricated.
- Earth remains a spherical point mass in the live flight scenario. J2, non-spherical gravity, live Moon/Sun ephemerides, winds, surface contact, control-surface aerodynamics and full vehicle TPS thermal response remain outside this milestone.
- Physical Galaxy A16 30 FPS acceptance is pending a five-minute on-device benchmark. The app displays minimum rolling five-second FPS and maximum rolling p95 frame time; current measured result is N/A, not a claimed pass.

## Flight-computer safety calculations

- The surface-intersection warning, drag-derived orbital-decay caution and informational atmospheric-heating indicator are wired to live calculations.
- Planned-burn fuel margin still requires a real burn plan. TPS-limit warning still requires a sourced spacecraft limit. Both remain unwired; the safety HUD is not complete.

## Earth reference-frame convention

The initial local orbital scenario uses a geocentric inertial frame with the
+Z axis aligned to Earth's mean rotation axis and the X–Y plane aligned to the
equator. The spacecraft starts at +X with +Y tangential velocity, giving an
equatorial circular orbit. Earth spin is applied only to rendering at
7.2921150×10⁻⁵ rad/s; the physical ECI frame does not rotate with the globe.


## Hierarchical ephemeris gravity and catalogue loading

The live flight scenario uses JPL Horizons geometric ICRF/TDB state vectors for the Sun, Earth, Moon and Ceres from the local SQLite cache. All states share TDB JD 2451544.5 and Solar System Barycenter origin. Before entering the Earth-centred inertial flight state, the Sun, Moon and Ceres positions and velocities are differenced against the Earth state; Earth is placed at the local origin.

At each 120 Hz physics step, cached source positions are advanced by their inertial velocities from the shared reference epoch using first-order constant-velocity drift. The hierarchy selector starts at the Sun and descends to a child only when the spacecraft is within that child's sphere of influence, using (r_{SOI}=a(m/M)^{2/5}). The current implementation includes Sun → Earth → Moon and Sun → Ceres. This is patched-conic source selection, not full N-body gravity or a full SPICE/Horizons trajectory propagator. The first-order drift is a local short-duration approximation; the seeded vectors are historical J2000 reference states, not current-date ephemerides.

Celestial visual previews are instantiated only after an explicit load action. The loader reuses already loaded meshes, caps its LRU cache at two bodies and disposes evicted geometry/material/texture resources.

The device benchmark warms up for 30 seconds, then measures five minutes. It records the minimum rolling five-second average FPS and maximum rolling five-second p95 frame time; the pass thresholds are at least 30 FPS and at most 33.3 ms p95. The owner must run this benchmark on the physical Galaxy A16. CI/emulator results do not establish the handset's frame rate.
