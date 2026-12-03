# Changelog

## Unreleased

### Milestone 4 — in progress
- Added Earth-centred Newtonian point-mass gravity to the authoritative fixed-step flight state.
- Added two-body Keplerian state conversion and propagation for elliptic, parabolic and hyperbolic conics.
- Added escape velocity, circular-orbit speed, circularization delta-v, Hohmann transfer and CR3BP triangular L4/L5 helpers.
- Added bounded US Standard Atmosphere 1976 lower-atmosphere and aerodynamic drag calculations.
- Started the interactive scenario in a 400 km circular Earth orbit and added computed orbital telemetry.
- Full atmospheric coupling, Earth imagery, multi-body ephemerides and target-device performance validation remain pending.

### Added
- Deterministic 120 Hz six-degree-of-freedom spacecraft dynamics.
- Quaternion attitude integration and rigid-body gyroscopic torque.
- Main propulsion and six-axis RCS control.
- Propellant mass flow and fuel-limited thrust.
- Live cockpit/HUD telemetry from simulation state.
- Touch and keyboard flight controls.

### Notes
- Historical Shuttle OMS/RCS parameters are simulator estimates.
- Deep Space Shuttle propulsion and parameters are fictional.
- Gravity, orbital mechanics, altitude, atmosphere, temperature and radiation are not yet modelled.


### Milestone 4 follow-up
- Added an RK4 two-body numerical propagator and full-orbit regression test.
- Added circular-restricted-three-body L1/L2/L3 solutions and patched-conic flyby velocity turns.
- Added aerodynamic lift and Sutton–Graves stagnation heating-correlation helpers.
- Added orbital surface-intersection, ideal burn-fuel budget and configured thermal-limit safety evaluations.
- Replaced the plain Earth colour sphere with explicitly labelled procedural continent/cloud textures and an atmosphere glow.
- HUD now reports calculated two-body surface-intersection warnings; unmodelled hazards remain unreported.

- Added two-impulse Clohessy–Wiltshire close-range rendezvous targeting with explicit circular-orbit/RTN assumptions.
- Corrected the initial Earth orbit to the equatorial plane and aligned the rendered pole with ECI +Z; visual spin now uses Earth's nominal angular rate.
- Patched-conic gravity-assist calculations now require an explicit flyby-plane normal instead of selecting an implicit plane.
