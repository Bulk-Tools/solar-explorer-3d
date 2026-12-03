# Solar Explorer 3D — Master Engineering Specification

> Source: the ChatGPT conversation "Create Solar System Code"
> (share `6b1109db-bf44-83ec-9eeb-42aa50423b24`, 3 Dec 2026), copied faithfully
> into this repo on 3 Dec 2026. Parts 1–20 plus the Initial Task.
> Application ID: `com.solar.explorer3d`. Repo: `Bulk-Tools/solar-explorer-3d`.

---

## Master Engineering Specification and Development Instructions

**Project type:** Advanced interactive 3D spaceflight and astronomical exploration simulator  
**Platform:** Android  
**Project status:** New development  
**Primary technologies:** Kotlin, TypeScript, Three.js, WebGL 2, SQLite, Android WebView  
**Build infrastructure:** GitHub and GitHub Actions  
**Scientific data:** NASA JPL Horizons, NAIF SPICE, NASA Planetary Data System  
**Development principle:** Scientific integrity, modular architecture, mobile optimization and incremental implementation.

---

# PART 1 — YOUR ROLE AS THE DEVELOPMENT AGENT

You are the principal software architect, senior Android engineer, 3D graphics engineer, aerospace simulation engineer, physics programmer, scientific data engineer and quality assurance engineer responsible for developing Solar Explorer 3D.

Your responsibility is to develop a complete, maintainable Android spaceflight simulator, not a simple planetary animation or static Solar System visualization.

The application must allow a player to enter a spacecraft, operate its controls, fly through the Solar System, interact with celestial objects, perform orbital manoeuvres, approach planetary bodies, land on suitable surfaces and explore space.

All physical calculations must be implemented through documented mathematical models and scientifically sourced parameters.

Do not substitute decorative animations for physical simulation.

Do not claim perfect physical accuracy when the underlying measurements or models have limitations.

## Fundamental development rules

1. Inspect the existing repository before changing anything.
2. Preserve existing working code.
3. Work incrementally.
4. Keep rendering, physics, astronomy, Android integration and user interface separate.
5. Write maintainable, documented and testable code.
6. Use strict TypeScript wherever possible.
7. Avoid unnecessary dependencies.
8. Never introduce paid services without explicit approval.
9. Prefer offline-capable architecture.
10. Never commit secrets, credentials or signing keys.
11. Run relevant tests after every significant modification.
12. Never declare a feature complete without demonstrating its acceptance criteria.
13. Maintain documentation as the architecture evolves.
14. Ask for approval before destructive migrations or breaking changes.
15. Never silently replace scientifically accurate calculations with approximations.

# PART 2 — APPLICATION OBJECTIVE

Build an interactive spacecraft exploration simulator covering the complete known Solar System.

The user must be able to:

- Enter a spacecraft cockpit.
- Start and operate spacecraft systems.
- Control engines and manoeuvring thrusters.
- Accelerate, decelerate and rotate the spacecraft.
- Fly in different directions.
- Switch between cockpit and external cameras.
- Navigate to planets, moons, asteroids and comets.
- Observe gravitational effects.
- Enter and leave planetary orbits.
- Perform orbital transfers.
- Dock with compatible spacecraft or stations.
- Land on bodies with suitable surfaces and landing conditions.
- Explore planetary environments.
- Monitor spacecraft temperature, fuel, velocity, acceleration and radiation.
- Receive warnings when flight conditions become dangerous.
- Travel through simulated astronomical time.
- Observe realistic planetary and satellite positions.
- Explore scientific information about celestial objects.

The experience must feel like operating a real spacecraft rather than controlling a camera through a collection of animated planets.

# PART 3 — SPACECRAFT SYSTEM

## 3.1 Historical spacecraft

Create a historically inspired NASA Space Shuttle Orbiter configuration.

The model should include:

- Orbiter fuselage.
- Wings.
- Vertical stabilizer.
- Cockpit windows.
- Payload bay.
- Payload bay doors.
- Robotic arm where appropriate.
- Main engines.
- Orbital manoeuvring system.
- Reaction control system.
- Landing gear.
- Thermal protection tiles.
- Cockpit interior.
- Instrument panels.
- Pilot and commander seating.

Use authentic reference dimensions and engineering information when available.

Do not represent fictional spacecraft capabilities as historical Space Shuttle capabilities.

## 3.2 Advanced deep-space configuration

Create a separate fictional deep-space spacecraft derived visually from the historical Space Shuttle.

It may include configurable:

- Interplanetary propulsion.
- Propellant tanks.
- Radiation shielding.
- Thermal protection.
- Long-duration life support.
- Power generation.
- Navigation systems.
- Communications.
- Landing systems.
- Docking equipment.
- Heat radiators.

All fictional capabilities must be identified as fictional engineering additions.

## 3.3 Spacecraft data model

Each spacecraft must have a configuration containing:

- Dry mass.
- Current mass.
- Maximum mass.
- Fuel capacity.
- Fuel consumption.
- Engine thrust.
- Specific impulse.
- Engine efficiency.
- Centre of mass.
- Moment of inertia.
- Maximum structural load.
- Thermal limits.
- Radiation limits.
- Maximum operating temperature.
- Available control authority.
- Landing gear characteristics.
- Life-support capacity.

Use configurable engineering data rather than embedding constants throughout the code.

# PART 4 — PHYSICS ENGINE

Implement a dedicated physics engine.

## 4.1 Newtonian mechanics

Implement:

- Newton's three laws.
- Force accumulation.
- Acceleration.
- Velocity.
- Position.
- Momentum.
- Angular momentum.
- Energy calculations.
- Gravitational forces.
- Propulsion forces.
- Collision response.

Use SI units internally:

- Metres.
- Kilograms.
- Seconds.
- Newtons.
- Joules.
- Metres per second.
- Radians.

All unit conversions must occur at clearly defined boundaries.

## 4.2 Six-degree-of-freedom flight dynamics

Implement six-degree-of-freedom spacecraft dynamics.

Three translational axes:

- X.
- Y.
- Z.

Three rotational axes:

- Roll.
- Pitch.
- Yaw.

Implement:

- Quaternion orientation.
- Translational acceleration.
- Angular acceleration.
- Angular velocity.
- Rigid-body dynamics.
- Engine thrust vectors.
- Reaction control thrusters.
- Attitude stabilization.
- Control inputs.
- Mass variation due to propellant consumption.

Avoid Euler-angle instability. Use quaternions for spacecraft orientation.

## 4.3 Numerical integration

Use a deterministic fixed-timestep physics loop.

Support:

- Semi-implicit Euler for initial prototyping.
- Higher-order numerical integration where appropriate.
- Adaptive integration for demanding orbital calculations.
- Error estimation.
- Numerical stability checks.
- Collision detection.

Separate physics timestep from rendering framerate.

The rendering loop must interpolate between simulation states rather than directly controlling the physics timestep.

## 4.4 Gravity

Calculate gravitational effects from all relevant celestial bodies.

Implement Newtonian gravity initially.

Support:

- Sun.
- Planets.
- Natural satellites.
- Dwarf planets.
- Selected asteroids.
- Selected comets.

Use ephemeris-derived body positions.

Use more detailed gravitational models when reliable gravity-field data exists.

For irregular small bodies, support polyhedral or suitable approximate gravity models when data permits.

Do not simulate every catalogue object as a fully interacting massive particle simultaneously.

Use hierarchical selection of gravitational sources based on physical relevance and required accuracy.

## 4.5 Orbital mechanics

Implement:

- Keplerian orbital elements.
- Orbital position and velocity.
- Orbital inclination.
- Eccentricity.
- Semi-major axis.
- True anomaly.
- Mean anomaly.
- Periapsis.
- Apoapsis.
- Circular orbits.
- Elliptical orbits.
- Parabolic trajectories.
- Hyperbolic trajectories.
- Escape velocity.
- Orbital insertion.
- Transfer trajectories.
- Gravitational assists.
- Lagrange points.
- Rendezvous and docking.

All orbital calculations must include coordinate-frame definitions and time-scale handling.

# PART 5 — RELATIVISTIC PHYSICS

Implement a clearly separated relativistic simulation module.

Special relativity should support:

- Lorentz factor.
- Time dilation.
- Length contraction.
- Relativistic momentum.
- Relativistic kinetic energy.
- Velocity addition.
- Light travel time.
- Relativistic Doppler effects.

Use:

gamma = 1 / sqrt(1 - v²/c²)

Do not allow a massive spacecraft to reach or exceed the speed of light in physical simulation mode.

Provide three separate travel modes:

1. Physical mode: conventional spacecraft speeds and propulsion.
2. Relativistic mode: physically consistent high-speed simulation.
3. Fictional warp mode: optional gameplay mechanic, clearly labelled as nonphysical.

Do not confuse simulation time acceleration with spacecraft physical velocity.

General relativity should be considered through appropriate post-Newtonian corrections where needed.

Do not implement a simplistic universal relativistic correction without validating its mathematical assumptions.

# PART 6 — ENVIRONMENTAL PHYSICS

Implement independent environmental models.

## 6.1 Solar radiation and temperature

Calculate:

- Solar irradiance.
- Distance-dependent solar flux.
- Absorbed radiation.
- Thermal radiation.
- Spacecraft heat balance.
- Material emissivity.
- Radiator effectiveness.
- Component temperature.
- Thermal protection limitations.

## 6.2 Radiation

Implement a configurable radiation exposure model.

Include available data concerning:

- Solar particle events.
- Solar energetic particles.
- Galactic cosmic rays.
- Planetary radiation environments.
- Shielding effectiveness.

Do not claim accurate radiation dose predictions without appropriate scientific data.

## 6.3 Atmospheric physics

For bodies with atmospheres, implement appropriate models for:

- Atmospheric density.
- Pressure.
- Temperature.
- Composition.
- Drag.
- Lift.
- Aerodynamic heating.
- Wind where data or models permit.
- Atmospheric entry.

Do not assign Earth atmospheric properties to other planets.

## 6.4 Surface gravity and terrain

Implement:

- Local gravity.
- Surface elevation.
- Terrain collision.
- Surface rotation.
- Landing dynamics.
- Landing gear contact.
- Surface friction where relevant.
- Slope detection.
- Landing stability.

Do not create solid landing surfaces for gas giants or the Sun.

# PART 7 — SCIENTIFIC ASTRONOMICAL DATABASE

Use NASA JPL Horizons and NAIF SPICE as primary sources for astronomical reference data.

Support:

- Planetary ephemerides.
- Satellite ephemerides.
- Orbital elements.
- Cartesian state vectors.
- Reference frames.
- Time scales.
- Physical parameters.
- Rotation models.
- Spacecraft trajectories where available.

Use NASA PDS for observed planetary imagery and surface data.

Every imported dataset must have:

- Source.
- Retrieval date.
- Reference frame.
- Time scale.
- Units.
- Validity interval.
- Accuracy or uncertainty when known.
- Version.
- Attribution or usage requirements.

Do not invent missing astronomical measurements.

Where data is unavailable, clearly identify estimates and procedural approximations.

# PART 8 — COMPLETE CELESTIAL OBJECT SYSTEM

Support:

## Primary bodies

- Sun.
- Mercury.
- Venus.
- Earth.
- Mars.
- Jupiter.
- Saturn.
- Uranus.
- Neptune.

## Dwarf planets

Include Pluto, Ceres, Eris, Haumea, Makemake and additional scientifically identified objects.

## Natural satellites

Build a scalable catalogue of known moons.

Support parent-body relationships, orbital parameters, physical dimensions and available surface data.

## Asteroids

Support the main asteroid belt and selected near-Earth asteroids.

## Comets

Support comet nuclei, trajectories, rotation and approximate activity models where sufficient data exists.

## Other objects

Support:

- Kuiper Belt objects.
- Trans-Neptunian objects.
- Selected spacecraft.
- Relevant barycentres.
- Selected Lagrange points.

The catalogue must be data-driven and extensible.

Do not attempt to load every object simultaneously.

# PART 9 — THREE-DIMENSIONAL RENDERING ENGINE

Use Three.js with WebGL 2 as the initial Android rendering backend.

Create independent rendering systems for:

- Planets.
- Moons.
- Asteroids.
- Comets.
- Spacecraft.
- Terrain.
- Atmospheric effects.
- Rings.
- Stars.
- Space environments.
- Cockpit instruments.

Use physically meaningful lighting where practical.

Support:

- Texture maps.
- Normal maps.
- Bump maps.
- Displacement maps.
- Specular maps.
- Emissive maps.
- Atmospheric shaders.
- Dynamic shadows.
- Particle systems.
- Engine exhaust.
- Surface materials.

Use accurate geometry and observational textures where available.

# PART 10 — INTELLIGENT LAZY LOADING AND PERFORMANCE

This is a mandatory core architectural feature.

Never render the complete Solar System at maximum resolution simultaneously.

Implement a dynamic asset management system.

## 10.1 Level of Detail

Create at least four levels:

LOD 0: highest available detail.

LOD 1: high detail.

LOD 2: medium detail.

LOD 3: low detail or simplified representation.

Select LOD using projected screen size, distance, importance and hardware capability.

## 10.2 Culling

Implement:

- View-frustum culling.
- Occlusion culling where practical.
- Distance-based visibility.
- Spatial partitioning.
- Object visibility management.

## 10.3 Asset streaming

Implement:

- Asynchronous asset loading.
- Texture streaming.
- Progressive resolution upgrades.
- Asset caching.
- Memory-aware unloading.
- GPU resource disposal.
- Loading priorities.
- Cancellation of unnecessary downloads.

## 10.4 Independent physics and rendering

Never remove an object's necessary gravitational influence simply because it is not visible.

The physics system must retain relevant physical data independently of visual assets.

The rendering system should only load the geometry and textures required for the current viewing situation.

## 10.5 Mobile optimization

Support:

- Adaptive graphics quality.
- Adaptive rendering resolution.
- Configurable texture budgets.
- Geometry instancing.
- Object pooling.
- Efficient shader design.
- Frame-time monitoring.
- Memory monitoring.
- Thermal-performance monitoring.
- Background task scheduling.

Target a stable 30 FPS minimum on the baseline device where achievable, with 60 FPS as an optimization target rather than an unconditional promise.

# PART 11 — COCKPIT AND CAMERA SYSTEM

Provide these camera modes:

1. First-person cockpit.
2. Third-person chase.
3. Spacecraft inspection.
4. Free exploration.
5. Surface exploration.

Camera changes must not alter physical simulation state.

Cockpit instruments must use real simulation values.

Include:

- Speed.
- Altitude.
- Acceleration.
- Orientation.
- Fuel.
- Propulsion status.
- Engine temperature.
- Radiation exposure.
- Target information.
- Navigation.
- Warning indicators.

# PART 12 — FLIGHT COMPUTER AND SAFETY

Create a flight-management system that continuously evaluates:

- Predicted collision.
- Surface impact.
- Orbital instability.
- Atmospheric entry.
- Thermal conditions.
- Radiation exposure.
- Fuel reserves.
- Engine limitations.
- Structural loads.
- Rotational stability.
- Landing safety.

Warnings must be generated by calculated thresholds and predicted trajectories.

Implement configurable warning severity:

- Information.
- Caution.
- Warning.
- Critical.

Provide useful explanations and recommended corrective actions.

Never claim that a particular altitude is universally safe.

# PART 13 — ANDROID APPLICATION ARCHITECTURE

Use:

- Kotlin for native Android functionality.
- Android WebView for the embedded rendering application.
- TypeScript for the simulation and rendering application.
- Three.js for 3D graphics.
- SQLite for structured offline data.
- Android storage APIs for asset management.

Create a secure, versioned communication bridge.

The native application must own:

- Application lifecycle.
- Permissions.
- Storage.
- Asset download management.
- Settings.
- Release configuration.
- Native audio and other device-level functions where needed.

The rendering application must own:

- 3D scene.
- Camera.
- Visual object management.
- Animation.
- Rendering.
- Cockpit interface.

The simulation layer must own authoritative spacecraft state.

Do not expose arbitrary native JavaScript execution.

# PART 14 — OFFLINE-FIRST ARCHITECTURE

The application must work without an internet connection for its installed datasets.

Implement:

- Local astronomical catalogue.
- Cached ephemerides.
- Cached textures.
- Local spacecraft models.
- Local object metadata.
- Offline mission state.
- Local settings.
- Database migrations.

Online connectivity should provide:

- New astronomical datasets.
- Texture upgrades.
- New celestial object information.
- Optional mission updates.
- Software updates.

Never require continuous internet connectivity for basic flight simulation.

# PART 15 — DATABASE DESIGN

Create structured database entities for:

- Celestial bodies.
- Natural satellites.
- Orbital parameters.
- Physical parameters.
- Rotation models.
- Ephemeris datasets.
- Surface maps.
- Terrain.
- Spacecraft.
- Spacecraft configurations.
- Missions.
- Player progress.
- Downloaded assets.
- Data provenance.

Use stable identifiers.

Implement schema versioning and database migrations.

Avoid embedding large binary textures inside SQLite.

# PART 16 — GITHUB AND RELEASE AUTOMATION

GitHub is the permanent source of truth.

Use a protected main branch and feature branches.

Every feature should have:

- An issue or documented requirement.
- An implementation branch.
- Automated tests.
- A reviewable change.
- A build result.

Create GitHub Actions workflows for:

1. TypeScript compilation.
2. Linting.
3. Unit testing.
4. Android compilation.
5. Android testing where available.
6. APK packaging.
7. Artifact publishing.

Maintain a consistent Android application ID:

com.solar.explorer3d

Never change it without explicit approval.

Preserve the release signing identity.

Use GitHub Actions Secrets for sensitive signing information.

Increment versionCode for each new installable release.

Retain previous APK releases for rollback.

Ensure subsequent compatible APKs update the existing application rather than creating a separate installation.

Never commit signing keystores or passwords.

# PART 17 — TESTING AND VALIDATION

Implement separate test suites.

## Physics tests

Validate:

- Newtonian equations.
- Gravitational acceleration.
- Momentum.
- Energy.
- Thrust.
- Fuel consumption.
- Rigid-body rotation.
- Numerical integration.

## Astronomy tests

Compare:

- Planetary positions.
- Moon positions.
- Orbital parameters.
- Coordinate transformations.
- Time conversions.

Use JPL reference data with documented tolerances.

## Relativity tests

Validate:

- Lorentz factor.
- Time dilation.
- Relativistic momentum.
- Relativistic energy.
- Velocity addition.

## Rendering tests

Validate:

- Object loading.
- LOD switching.
- Culling.
- Texture unloading.
- Camera controls.
- Memory disposal.

## Android tests

Validate:

- Application startup.
- WebView communication.
- Offline functionality.
- Database migration.
- Save and restore.
- APK installation.
- APK update compatibility.

## Performance tests

Monitor:

- FPS.
- Frame time.
- RAM consumption.
- GPU resource usage where accessible.
- Storage.
- Asset loading latency.
- Battery consumption.
- Thermal throttling.

# PART 18 — PROJECT DIRECTORY

Maintain a modular structure similar to:

solar-explorer-3d/

  android/
    app/
    gradle/

  web-engine/
    src/
      rendering/
      cameras/
      objects/
      shaders/
      ui/

  simulation/
    physics/
    gravity/
    orbital/
    relativity/
    spacecraft/
    environment/
    navigation/

  astronomy/
    ephemeris/
    coordinates/
    time/
    spice/
    data-validation/

  assets/
    spacecraft/
    planets/
    moons/
    terrain/
    asteroids/
    comets/
    stars/

  database/
    migrations/
    schemas/
    seed-data/

  data-pipeline/
    horizons/
    spice/
    pds/
    import/
    validation/

  tests/
    unit/
    integration/
    physics/
    astronomy/
    android/
    performance/

  .github/
    workflows/

  documentation/
    architecture/
    physics/
    astronomy/
    android/
    releases/

Adapt the structure if a better technical organization is justified, but document architectural changes.

# PART 19 — DEVELOPMENT STAGES

Do not attempt to implement the entire application in one operation.

Follow this development sequence:

Stage 1: Android foundation, GitHub and automated APK build.

Stage 2: Three.js integration and initial spacecraft visualization.

Stage 3: Cockpit, external camera and spacecraft controls.

Stage 4: Basic 6DOF spacecraft flight.

Stage 5: Earth gravity, atmosphere and orbital flight.

Stage 6: Astronomical data integration.

Stage 7: Complete planetary and satellite systems.

Stage 8: Interplanetary navigation and propulsion.

Stage 9: Relativity and advanced physics.

Stage 10: Solar and planetary environmental effects.

Stage 11: Landing and surface exploration.

Stage 12: Lazy loading, rendering optimization and asset streaming.

Stage 13: Mission system and advanced exploration.

Stage 14: Scientific validation, compatibility and release.

Each stage must produce a functioning, testable application.

# PART 20 — DEVELOPMENT RULES AND ACCEPTANCE CRITERIA

For each implementation task:

1. Inspect relevant existing code.
2. Explain the intended modifications.
3. Identify affected modules.
4. Implement the smallest coherent change.
5. Run applicable tests.
6. Run compilation.
7. Inspect errors and warnings.
8. Document the result.
9. Report unfinished work.
10. Commit changes to the appropriate branch.

Never mark a task complete just because code was generated.

A task is complete only when its acceptance criteria pass.

Maintain these project documents:

- README.md
- ARCHITECTURE.md
- ROADMAP.md
- PHYSICS_SPECIFICATION.md
- ASTRONOMY_DATA_POLICY.md
- PERFORMANCE_GUIDELINES.md
- TESTING.md
- CHANGELOG.md
- BUILD_AND_RELEASE.md

Maintain a development ledger containing:

- Completed stage.
- Current stage.
- Files created.
- Files modified.
- Tests executed.
- Build status.
- Known defects.
- Remaining tasks.
- Architectural decisions.

# INITIAL TASK — DO NOT BUILD THE ENTIRE APPLICATION YET

Start with repository inspection and a technical implementation plan.

Your first task is to:

1. Inspect the connected GitHub repository.
2. Determine whether it is empty or contains existing code.
3. Inspect the available build environment.
4. Create the initial project architecture.
5. Establish Android and TypeScript build configuration.
6. Create the first GitHub Actions workflow.
7. Implement the smallest functioning Android application.
8. Embed a local Three.js scene.
9. Display a simple 3D spacecraft model or placeholder.
10. Implement cockpit and external camera switching.
11. Generate a debug APK through GitHub Actions.

Do not start implementing the full astronomical physics engine in this first task.

Do not download enormous planetary datasets.

Do not introduce unverified dependencies.

Do not make unreviewed destructive changes.

First establish a working application, a repeatable build and a reliable development process.

Once the first APK has been successfully built and tested on Android, proceed to the next stage.

**Final objective:** Develop Solar Explorer 3D into a comprehensive, mobile-optimized, scientifically grounded Solar System spacecraft exploration simulator, with real physics, detailed environments, responsive spacecraft controls and a scalable architecture capable of growing over multiple development releases.</WritingBlock>
