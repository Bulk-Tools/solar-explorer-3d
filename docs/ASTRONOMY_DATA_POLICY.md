# Astronomy Data Policy

Primary reference sources: NASA JPL Horizons, NAIF SPICE and NASA Planetary Data System. Every imported dataset must retain source, retrieval time, coordinate frame, time scale, units, validity interval, version, uncertainty and attribution. Never invent unavailable measurements. Distinguish reference ephemerides from experimental numerical propagation.


## Milestone 4 source constants

The Earth two-body kernel currently uses the JPL DE440 astrodynamic GM
(398600.435507 km³/s²) and JPL equatorial radius (6378.1366 km):
- https://ssd.jpl.nasa.gov/astro_par.html
- https://ssd.jpl.nasa.gov/planets/phys_par.html

The local Earth-orbit initial state is an analytic circular two-body state,
not a JPL ephemeris state vector. No planetary position or satellite
ephemerides are fabricated. The full dataset-passport validator and Horizons
import pipeline are Milestone 5.
