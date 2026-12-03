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

## Milestone 5 — traceable ephemeris and planetary-data ingestion

### Dataset passport

Every imported dataset records:
- source and HTTPS source URI;
- retrieval timestamp in UTC;
- reference frame and time scale;
- original source position/velocity units and normalized stored units;
- validity interval expressed as TDB Julian dates for ephemeris records;
- uncertainty description (including an explicit "not supplied" statement);
- source/API/kernel/product version and attribution;
- SHA-256 when the imported payload or label is available.

State vectors are normalized to metres and metres per second. Epochs remain
TDB Julian dates. Frames are never silently relabelled or mixed.

### JPL Horizons

The client requests geometric VECTORS in ICRF, TDB, KM-S units, with an
explicit target, center and time span. It verifies the JSON signature source
and API version before parsing the result table. It converts km and km/s to SI
and preserves per-axis formal 1-sigma uncertainties when the API supplies
them. Horizons formal vector uncertainty modifiers are documented for
asteroids and comets; major-body states without formal covariance retain null
uncertainties and an explicit unavailable description, never fabricated zero
uncertainty.

Reference: [Horizons API documentation](https://ssd-api.jpl.nasa.gov/doc/horizons.html)
and [Horizons System Manual](https://ssd.jpl.nasa.gov/horizons/manual.html).

A regression fixture is a live JPL Horizons query for Ceres (target `1;`),
center `@0`, 2000-01-01 through 2000-01-02 TDB, one-day steps,
ICRF/FRAME, geometric vectors, KM-S, and `VEC_TABLE=2x`. The test compares
the imported position against JPL's published first-row value within its
formal per-axis 1-sigma uncertainty. The response identifies JPL solution
JPL#48 and DE441 and API signature version 1.2.

### NAIF SPICE

The meta-kernel parser inventories `KERNELS_TO_LOAD` entries and classifies
SPK, LSK, PCK, FK, CK and SCLK files. The state importer accepts CSV state
exports produced by CSPICE (for example, `spkezr_c`), retaining target,
center, frame, ET, state and optional per-axis uncertainty. SPICE ET is TDB
seconds past the J2000 epoch; conversion is
`JD_TDB = 2451545.0 + ET_seconds / 86400`.

**Limit:** this Android implementation does not decode binary SPK kernels or
link CSPICE. Binary kernel evaluation is performed by the NAIF CSPICE tool
that produces the imported state-vector export. The app stores the meta-kernel
inventory and imported states; it does not claim native SPK evaluation.

References: [NAIF SPK Required Reading](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html),
[NAIF Time Required Reading](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/time.html),
and [NAIF meta-kernels](https://naif.jpl.nasa.gov/naif/furnsh_details.html).

### NASA PDS4

The PDS4 label parser extracts product logical identifier, version,
modification date, title, citation/author, file name, size and MD5 metadata.
The importer requires explicit frame, time scale, validity, units,
uncertainty description, attribution and label SHA-256 before persistence.
Large science data files are not stored as SQLite blobs.

**Limit:** the parser extracts core label metadata; it is not a complete
PDS4 schema/Schematron validator and does not decode every PDS binary array
encoding. PDS product validation remains against the official PDS4 model.

Reference: [PDS4 Information Model Specification](https://pds.nasa.gov/datastandards/documents/im/current/).

### Offline-first persistence

SQLite schema version 2 adds additive passport fields, ephemeris state rows,
SPICE kernel inventory and PDS product metadata. Existing version-1 rows are
preserved by migration. Cache reads are local-only; network refresh is an
explicit caller action. Horizons retrieval must run off the UI thread.


## Shared runtime coordinate/time contract

The Android astronomy module and TypeScript flight/display layer load the same bundled `astronomy-coordinate-contract.json`. The runtime contract is ICRF (axes aligned with, but not identical to, FK5/J2000) and TDB. The starter state-vector epoch is TDB JD 2451544.5 (2000-01-01 00:00 TDB); J2000 ET zero is TDB JD 2451545.0.

JPL Horizons and CSPICE state exports are converted to SI once in Kotlin by `AstronomyCoordinateConversion`. The read-only WebView bridge returns positions in metres and velocities in metres per second. TypeScript validates the frame, time scale, epoch and units and displays cached vectors without a second unit or time conversion.

The first-run offline seed contains geometric, uncorrected ICRF state vectors relative to the Solar System Barycenter (NAIF/Horizons center 0) for Sun (10), Earth (399), Moon (301) and Ceres (1;), all at the same TDB epoch. Ceres retains formal per-axis 1-sigma values; where Horizons reports `n.a.`, uncertainty remains unavailable rather than being represented as zero. These are historical J2000 reference states, not current-date live positions.
