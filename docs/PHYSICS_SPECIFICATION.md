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


## Milestone 4 — gravity and orbital mechanics

- Gravity uses point-mass acceleration `a = μ (r_body-r_ship)/|r_body-r_ship|³`.
  Every source position and spacecraft position must use the same frame and
  epoch. The initial app scene uses Earth-centred inertial coordinates with
  J2000-aligned axes; Earth is fixed at the ECI origin for this local model.
- Earth GM: 398600.435507 km³/s² (JPL DE440 astrodynamic parameters,
  converted to SI). Earth equatorial reference radius: 6378.1366 km (JPL
  Planetary Physical Parameters). These are not interchangeable with a
  different gravity-field GM without recording its frame/model.
- The initial 400 km circular, equatorial state has position on +X and tangential velocity on +Y, giving 0° inclination; it uses `v = sqrt(μ/r)`. Telemetry derives
  altitude, osculating eccentricity, inclination, periapsis and apoapsis from
  the current ECI state. Hyperbolic states report apoapsis as unbound.
- Supported two-body conic calculations: elliptic, parabolic and hyperbolic
  state conversion and Kepler propagation. Hohmann transfer and tangential
  circularization delta-v helpers are provided. These are ideal two-body
  results, not full multi-body mission planning or Lambert targeting.
- L1/L2/L3 collinear and L4/L5 triangular points are calculated in the circular
  restricted three-body approximation. L4/L5 coordinates are expressed in the
  barycentric rotating frame with the primary at x = -μa, secondary at
  x = (1-μ)a, and the system in z = 0; μ is the secondary mass ratio and a
  is the primary-secondary separation.
- Patched-conic gravity-assist velocity turns preserve incoming hyperbolic
  excess speed relative to the flyby body; this is not a full ephemeris-quality
  multi-body integration.
- An RK4 two-body numerical propagator is available for orbital validation.
- Close-range rendezvous targeting uses the two-impulse Clohessy–Wiltshire
  linearized model about a circular reference orbit. This is not a full
  nonlinear docking controller; collision avoidance and contact dynamics remain
  future work.
- Lambert targeting and full n-body assists remain unimplemented.
- The US Standard Atmosphere 1976 helper uses geopotential altitude and is
  explicitly bounded to 0–86 km. It is not a thermosphere model. The Shuttle flight model couples flow-aligned drag using the NASA TM-111566 hypersonic-continuum axial and normal coefficient fits (equations (3) and (2), respectively), with the report's 249.9 m² reference area. It computes Cd = Ca cos(alpha) + Cn sin(alpha), including the normal-force contribution projected into drag. The coefficient fits are used only at Mach 15–30 and angle of attack 35–45°; unsupported conditions return no aerodynamic force rather than extrapolating. The same report's free-molecular fits (equations (11)–(12), 0–60° AoA) and Knudsen-number transition blends are also implemented. Mean free path is calculated from Sutherland viscosity and kinetic theory using the report's 12.058 m reference chord. The continuum fits remain restricted to Mach 15–30 and 35–45° AoA; unsupported mixed-regime conditions return no aerodynamic force. The normal-force coefficient is resolved into flow-aligned drag and lift, and both force components are applied by the flight integrator. Mean free path is calculated from Sutherland viscosity and kinetic theory using the report's 12.058 m reference chord. The atmosphere uses the US Standard Atmosphere 1976 lower-atmosphere layers and its Table II upper-atmosphere anchors from 86–220 km. The upper segment interpolates number density and mean free path logarithmically and mean particle speed and molecular mass linearly; temperature, pressure and density are derived from those tabulated kinetic quantities. The speed-of-sound calculation uses a documented ideal-mixture gamma approximation from diatomic to monatomic limits. No extrapolation is performed outside 0–220 km. The Sutton–Graves stagnation-point heat-flux estimate is enabled only for Mach ≥5 and Kn ≤10⁻³, using the Orbiter's 62 in (1.5748 m) nose radius. It is an engineering estimate, not a TPS limit or thermal-safety certification. Sources: NASA-TM-111566 (1994), https://ntrs.nasa.gov/api/citations/19960023958/downloads/19960023958.pdf; U.S. Standard Atmosphere 1976, Table II (geometric altitude 86–220 km), https://ntrs.nasa.gov/api/citations/19770009539/downloads/19770009539.pdf; NASA Shuttle entry heating analysis, https://ntrs.nasa.gov/api/citations/19700005887/downloads/19700005887.pdf; NASA TFAWS aerothermodynamics course, https://tfaws.nasa.gov/TFAWS12/Proceedings/Aerothermodynamics%20Course.pdf. The atmosphere remains bounded to the implemented US Standard Atmosphere 1976 0–86 km lower-atmosphere model; above 86 km, density is unavailable and no free-molecular force is fabricated. Control-surface deflections, winds and thermosphere composition effects remain unmodelled. Source: NASA-TM-111566, *Rarefied-Flow Shuttle Aerodynamics Flight Model* (1994), https://ntrs.nasa.gov/api/citations/19960023958/downloads/19960023958.pdf.
- Earth J2 and higher gravity harmonics are not yet enabled. Earth is currently
  a spherical point mass in the interactive scenario.


## Flight-computer safety calculations

- Two-body surface-intersection warning is generated from current radius and
  osculating periapsis compared with the configured body's mean radius.
- Planned-burn propellant margin uses the ideal Tsiolkovsky rocket equation and
  the configured Isp; it excludes reserves and operational losses.
- Thermal warning compares calculated heat flux against an explicitly supplied
  thermal-protection limit. No universal TPS limit is assumed.
- Only the surface-intersection warning is currently wired to the Earth-orbit
  HUD. Burn and thermal warning functions await a mission burn plan and a
  sourced spacecraft TPS limit respectively; the safety HUD is not complete.


## Earth reference-frame convention

The initial local orbital scenario uses a geocentric inertial frame with the
+Z axis aligned to Earth's mean rotation axis and the X–Y plane aligned to the
equator. The spacecraft starts at +X with +Y tangential velocity, giving an
equatorial circular orbit. Earth spin is applied only to rendering at
7.2921150×10⁻⁵ rad/s; the physical ECI frame does not rotate with the globe.
