package com.solar.explorer3d.catalogue

import java.net.URLEncoder
import java.nio.charset.StandardCharsets

/** Curated, source-attributed starter catalogue. Unknown values remain null. */
object CelestialCatalogueSeed {
    private const val AU_M = 149_597_870_700.0
    private const val DAY_S = 86_400.0
    private const val JULIAN_YEAR_DAYS = 365.25
    private const val RETRIEVED = "2026-12-03"
    private const val SATELLITE_PHYSICS = "https://ssd.jpl.nasa.gov/sats/phys_par/sep.html"
    private const val NAIF_IDS = "https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/naif_ids.html"
    private const val PLANET_PHYSICS = "https://ssd.jpl.nasa.gov/planets/phys_par.html"

    private fun enc(value: String): String =
        URLEncoder.encode(value, StandardCharsets.UTF_8.name()).replace("+", "%20")

    private fun objectDataUri(command: String): String =
        "https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=%27" +
            enc(command) + "%27&OBJ_DATA=YES&MAKE_EPHEM=NO"

    private fun elementsUri(command: String, centerId: String, units: String): String =
        "https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=%27" + enc(command) +
            "%27&OBJ_DATA=NO&MAKE_EPHEM=YES&EPHEM_TYPE=ELEMENTS&CSV_FORMAT=YES&CENTER=%27500%40" +
            enc(centerId) + "%27&TLIST=%272000-01-01%2000%3A00%3A00%27&TLIST_TYPE=CAL&OUT_UNITS=%27" +
            enc(units) + "%27&REF_PLANE=%27ECLIPTIC%27"

    private fun passport(
        source: String,
        sourceUri: String,
        secondaryUri: String?,
        frame: String,
        timeScale: String,
        units: String,
        validity: String,
        uncertainty: String,
        version: String,
        attribution: String
    ) = CataloguePassport(
        source, sourceUri, secondaryUri, RETRIEVED, frame, timeScale,
        units, validity, uncertainty, version, attribution
    )

    private fun planet(
        id: String, name: String, gmKm3: Double, gmSigmaKm3: Double?,
        meanRadiusKm: Double, radiusSigmaKm: Double?, massKg: Double?,
        equatorialRadiusKm: Double?, polarRadiusKm: Double?,
        rotationHours: Double?, semiMajorAxisAu: Double?, eccentricity: Double?,
        inclinationDeg: Double?, periodDays: Double?, revision: String,
        solid: Boolean, dynamicalClass: String
    ): CelestialBodyRecord {
        val source = objectDataUri(id)
        val orbit = if (semiMajorAxisAu != null) elementsUri(id, "10", "AU-D") else null
        val isSun = id == "10"
        return CelestialBodyRecord(
            id, name, if (isSun) CelestialBodyType.STAR else if (id == "999") CelestialBodyType.DWARF_PLANET else CelestialBodyType.PLANET,
            if (isSun) null else "10", null, null, null, dynamicalClass,
            gmKm3 * 1.0e9, gmSigmaKm3?.times(1.0e9), massKg,
            meanRadiusKm * 1000.0, radiusSigmaKm?.times(1000.0),
            equatorialRadiusKm?.times(1000.0), polarRadiusKm?.times(1000.0),
            semiMajorAxisAu?.times(AU_M), eccentricity, inclinationDeg,
            periodDays?.times(DAY_S), if (semiMajorAxisAu == null) null else 2_451_544.5,
            rotationHours, null, solid, true,
            "sphere",
            if (solid) "PDS4 surface-label import supported; no local texture imported."
            else "Procedural photosphere/cloud-top preview; no PDS4 texture imported.",
            passport(
                "JPL_HORIZONS", source, orbit,
                if (isSun) "N/A (central-body physical parameters)" else "J2000 heliocentric ecliptic",
                if (isSun) "N/A" else "TDB",
                "GM km^3/s^2; radius km; orbital a AU, e, inclination deg, period days",
                if (isSun) "Physical parameters; no ephemeris interval."
                else "Nominal orbital elements at TDB JD 2451544.5; use Horizons/SPICE states for epoch-accurate positions.",
                "GM sigma " + (gmSigmaKm3?.toString() ?: "not reported") +
                    " km^3/s^2; mean-radius sigma " + (radiusSigmaKm?.toString() ?: "not reported") +
                    " km; orbital covariance not included.",
                "Horizons API 1.2; " + revision,
                "NASA/JPL Solar System Dynamics Group; JPL Horizons System."
            )
        )
    }

    private fun moon(
        id: String, name: String, parentId: String, parentName: String,
        gmKm3: Double, gmSigmaKm3: Double, radiusKm: Double, radiusSigmaKm: Double,
        semiMajorAxisKm: Double, eccentricity: Double, inclinationDeg: Double,
        periodDays: Double, ephemerisCode: String
    ): CelestialBodyRecord {
        val orbit = elementsUri(id, parentId, "KM-S")
        val versionCoverage = when (ephemerisCode) {
            "DE440" -> "DE440 planetary/lunar solution."
            "MAR099" -> "MAR099 coverage 1600-01-01 through 2600-01-02."
            "JUP365" -> "JUP365 coverage 1600-01-10 through 2200-01-10."
            "SAT441" -> "SAT441 coverage 1749-12-30 through 2250-01-06."
            "NEP098" -> "NEP098 coverage 1800-01-01 through 2100-01-10."
            "PLU060" -> "PLU060 coverage 1800-01-02 through 2199-12-30."
            else -> ephemerisCode + " planetary satellite ephemeris."
        }
        return CelestialBodyRecord(
            id, name, CelestialBodyType.MOON, parentId, null, null, null, parentName + " satellite",
            gmKm3 * 1.0e9, gmSigmaKm3 * 1.0e9, null,
            radiusKm * 1000.0, radiusSigmaKm * 1000.0, null, null,
            semiMajorAxisKm * 1000.0, eccentricity, inclinationDeg, periodDays * DAY_S,
            2_451_544.5, null, null, true, true, "sphere",
            "PDS4 surface-label import supported; no local surface texture imported.",
            passport(
                "JPL_SATELLITE_PHYSICAL_PARAMETERS", SATELLITE_PHYSICS, orbit,
                "J2000 " + parentName + "-centered ecliptic", "TDB",
                "GM km^3/s^2; mean radius km; orbital a km, e, inclination deg, period days",
                versionCoverage,
                "GM ±" + gmSigmaKm3 + " km^3/s^2; mean radius ±" + radiusSigmaKm + " km; orbit elements are nominal.",
                ephemerisCode, "NASA/JPL Solar System Dynamics Group; JPL Planetary Satellite Physical Parameters."
            )
        )
    }

    private fun smallBody(
        id: String, command: String, name: String, type: CelestialBodyType, dynamicalClass: String,
        gmKm3: Double?, radiusKm: Double?, rotationHours: Double?,
        aAu: Double, eccentricity: Double, inclinationDeg: Double, periodYears: Double, epochJd: Double,
        solution: String, activity: String? = null
    ): CelestialBodyRecord {
        val source = objectDataUri(command)
        val orbit = elementsUri(command, "10", "AU-D")
        return CelestialBodyRecord(
            id, name, type, "10", null, null, null, dynamicalClass,
            gmKm3?.times(1.0e9), null, null, radiusKm?.times(1000.0), null,
            null, null, aAu * AU_M, eccentricity, inclinationDeg,
            periodYears * JULIAN_YEAR_DAYS * DAY_S, epochJd, rotationHours, activity,
            true, gmKm3 != null, "sphere",
            if (type == CelestialBodyType.COMET) "Nucleus preview only; no coma/tail activity simulation or PDS4 surface asset imported."
            else "PDS4 surface-label import supported; no local surface texture imported.",
            passport(
                "JPL_HORIZONS", source, orbit, "J2000 heliocentric ecliptic", "TDB",
                "GM km^3/s^2; RAD km; a AU; e dimensionless; inclination deg; period Julian years",
                "Osculating elements at TDB JD " + epochJd + "; not a long-term trajectory.",
                "GM " + if (gmKm3 == null) "not reported" else "reported without formal sigma" +
                    "; RAD " + if (radiusKm == null) "not reported" else "reported without formal sigma" +
                    "; orbital covariance not imported.",
                "Horizons API 1.2; " + solution,
                "NASA/JPL Solar System Dynamics Group; JPL Horizons System."
            )
        )
    }

    private fun spacecraft(id: String, name: String, revision: String): CelestialBodyRecord {
        return CelestialBodyRecord(
            id, name, CelestialBodyType.SPACECRAFT, null, null, null, null, "spacecraft trajectory",
            null, null, null, null, null, null, null, null, null, null, null, null, null,
            null, false, false, "marker", "Mission marker only; trajectory comes from time-tagged Horizons/SPICE states.",
            passport(
                "JPL_HORIZONS", objectDataUri(id), null, "Mission/trajectory frame is source-defined", "TDB",
                "NAIF spacecraft ID; state vectors km and km/s when imported",
                "Trajectory coverage is mission/source-specific; no fixed parent body.",
                "No spacecraft GM/radius; trajectory covariance is not loaded in this catalogue seed.",
                "Horizons API 1.2; " + revision, "NASA/JPL Horizons System and NAIF ID Codes."
            )
        )
    }

    private fun barycenter(id: String, name: String, parentId: String?): CelestialBodyRecord =
        CelestialBodyRecord(
            id, name, CelestialBodyType.BARYCENTER, parentId, null, null, null, "system barycentre",
            null, null, null, null, null, null, null, null, null, null, null, null, null,
            null, false, false, "marker", "Coordinate origin only; not a physical sphere or independent gravity source.",
            passport(
                "NAIF_SPICE", NAIF_IDS, null, "NAIF/J2000", "TDB", "NAIF body-ID code",
                "Position is epoch-dependent and must be obtained from a compatible ephemeris.",
                "Barycentre is a coordinate origin; no separate physical radius or GM assigned.",
                "NAIF ID Codes reference", "NASA/JPL Navigation and Ancillary Information Facility."
            )
        )

    private fun lagrange(id: String, name: String, primary: String, secondary: String, index: Int): CelestialBodyRecord =
        CelestialBodyRecord(
            id, name, CelestialBodyType.LAGRANGE_POINT, primary, secondary, primary, index,
            "CR3BP equilibrium point", null, null, null, null, null, null, null,
            null, null, null, null, null, null, null, false, false, "marker",
            "Analytical point marker; no physical surface or fixed position.",
            passport(
                "DERIVED_CR3BP", PLANET_PHYSICS, null, "Primary-secondary barycentric rotating frame", "TDB",
                "GM m^3/s^2; separation m",
                "Must be recomputed from current primary/secondary ephemerides at each epoch.",
                "Circular restricted three-body approximation; not a measured body and not an N-body equilibrium solution.",
                "CR3BP L1-L5 catalogue definition v1", "Derived from NASA/JPL physical parameters and source ephemerides."
            )
        )

    val records: List<CelestialBodyRecord> = buildList {
        add(planet("10","Sun",132712440041.93938,null,695700.0,null,1.98841e30,null,null,609.12,null,null,null,null,
            "physical revision 2013-07-31",false,"central star"))
        add(planet("199","Mercury",22031.86855,null,2439.4,0.1,3.302e23,2440.53,null,1407.5112,0.38709893,0.205630,7.00487,87.969257,
            "physical revision 2021-04-12",true,"terrestrial planet"))
        add(planet("299","Venus",324858.592,0.006,6051.84,0.01,4.8685e24,6051.893,null,-5832.4436,0.72333199,0.006772,3.39471,224.700799,
            "physical revision 2021-04-12",true,"terrestrial planet"))
        add(planet("399","Earth",398600.436,0.001,6371.01,0.02,5.97219e24,6378.137,6356.752,23.9344695944,1.00000011,0.016710,0.00005,365.25636,
            "DE440; geophysical revision 2022-05-09",true,"terrestrial planet"))
        add(planet("499","Mars",42828.37362,0.0008,3389.92,0.04,6.4171e23,3396.19,null,24.622962,1.52366231,0.093412,1.85061,686.98,
            "MAR097; physical revision 2025-06-02",true,"terrestrial planet"))
        add(planet("599","Jupiter",126686531.9,0.42,69911.0,6.0,1.89819e27,71492.0,66854.0,9.9249197,5.20336301,0.048393,1.30530,4332.589,
            "JUP365; physical revision 2021-04-12",false,"gas giant"))
        add(planet("699","Saturn",37931206.23,0.24,58232.0,6.0,5.6834e26,60268.0,54364.0,10.6562222,9.53707032,0.054151,2.48446,10755.698,
            "SAT441; physical revision 2022-01-26",false,"gas giant"))
        add(planet("799","Uranus",5793951.3,4.4,25362.0,12.0,8.6813e25,25559.0,24973.0,-17.24,19.19126393,0.047168,0.76986,30685.4,
            "URA111; physical revision 2025-09-25",false,"ice giant"))
        add(planet("899","Neptune",6835099.97,9.63,24624.0,21.0,1.02409e26,24766.0,24342.0,16.11,30.06896348,0.008586,1.76917,60189.0,
            "NEP097; physical revision 2026-07-08",false,"ice giant"))
        add(planet("999","Pluto",869.3,0.4,1188.3,null,null,null,null,153.293,39.48168677,0.24880766,17.14175,90560.0,
            "PLU060; post-New-Horizons system solution",true,"dwarf planet / plutino"))

        add(moon("301","Moon","399","Earth",4902.800,0.001,1737.4,0.1,384400.0,0.0549,5.145,27.321582,"DE440"))
        add(moon("401","Phobos","499","Mars",0.0007087,0.0000006,11.08,0.04,9378.0,0.0151,1.093,0.31891,"MAR099"))
        add(moon("402","Deimos","499","Mars",0.0000962,0.0000028,6.2,0.24,23463.0,0.0002,0.93,1.26244,"MAR099"))
        add(moon("501","Io","599","Jupiter",5959.91547,0.00135,1821.49,0.50,421800.0,0.0041,0.036,1.769137786,"JUP365"))
        add(moon("502","Europa","599","Jupiter",3202.71210,0.00181,1560.80,0.30,671100.0,0.0094,0.466,3.551181,"JUP365"))
        add(moon("503","Ganymede","599","Jupiter",9887.83275,0.00247,2631.20,1.70,1070400.0,0.0013,0.177,7.154553,"JUP365"))
        add(moon("504","Callisto","599","Jupiter",7179.28340,0.00324,2410.30,1.50,1882700.0,0.0074,0.192,16.689018,"JUP365"))
        add(moon("602","Enceladus","699","Saturn",7.21037,0.00009,252.10,0.20,238042.0,0.0047,0.009,1.370218,"SAT441"))
        add(moon("606","Titan","699","Saturn",8978.13710,0.00025,2574.76,0.02,1221870.0,0.0288,0.348,15.945421,"SAT441"))
        add(moon("801","Triton","899","Neptune",1428.49546,0.61603,1352.60,2.40,354759.0,0.000016,156.865,5.876854,"NEP098"))
        add(moon("901","Charon","999","Pluto",106.1,0.3,606.0,0.5,19596.0,0.0002,0.08,6.38723,"PLU060"))

        add(smallBody("20000001","DES=20000001;","Ceres",CelestialBodyType.DWARF_PLANET,"main-belt dwarf planet",
            62.6284,469.7,9.07417,2.769289292143484,0.07687465013145245,10.59127767086216,4.60851,2458849.5,"JPL#48"))
        add(smallBody("20000004","DES=20000004;","Vesta",CelestialBodyType.ASTEROID,"main-belt asteroid",
            17.28828,261.385,5.342128,2.361908654291772,0.08857261385730482,7.14181494423702,3.62997,2458849.5,"JPL Horizons small-body solution"))
        add(smallBody("20000002","DES=20000002;","Pallas",CelestialBodyType.ASTEROID,"main-belt asteroid",
            13.63,256.5,7.813221,2.773023116113918,0.2306545322740501,34.83970334384021,4.61784,2457870.5,"JPL Horizons small-body solution"))
        add(smallBody("20099942","DES=20099942;","Apophis",CelestialBodyType.ASTEROID,"near-Earth asteroid",
            null,0.170,30.56,0.9225071817289903,0.1915216893501022,3.336751320066756,0.88606,2459215.5,"JPL Horizons small-body solution"))
        add(smallBody("20136199","DES=20136199;","Eris",CelestialBodyType.DWARF_PLANET,"scattered-disc KBO/TNO",
            null,null,25.9,67.7057170838396,0.43980550838359,44.1711725363427,557.11675,2458430.5,"JPL Horizons small-body solution"))
        add(smallBody("20136108","DES=20136108;","Haumea",CelestialBodyType.DWARF_PLANET,"resonant KBO/TNO",
            null,null,3.9154,43.29446901686668,0.1918267040096307,28.2108509315282,284.87663,2458570.5,"JPL Horizons small-body solution"))
        add(smallBody("20136472","DES=20136472;","Makemake",CelestialBodyType.DWARF_PLANET,"classical KBO/TNO",
            null,null,22.8266,45.54005431303155,0.158547070219366,28.98052779604894,307.32544,2458666.5,"JPL Horizons small-body solution"))
        add(smallBody("20090377","DES=20090377;","Sedna",CelestialBodyType.KBO_TNO,"detached trans-Neptunian object",
            null,null,10.273,479.9236898451725,0.8413760014471603,11.92953899833684,10513.96397,2458411.5,"JPL Horizons small-body solution"))
        add(smallBody("20050000","DES=20050000;","Quaoar",CelestialBodyType.KBO_TNO,"classical KBO/TNO",
            null,null,8.84,43.50784883293072,0.03951152297056771,8.005093666052863,286.98528,2457816.5,"JPL Horizons small-body solution"))
        add(smallBody("20090482","DES=20090482;","Orcus",CelestialBodyType.KBO_TNO,"resonant KBO/TNO",
            null,null,13.188,39.36878459037638,0.2209774550711432,20.58635158882053,247.02233,2458156.5,"JPL Horizons small-body solution"))

        add(smallBody("1000036","DES=1000036;CAP;","1P/Halley",CelestialBodyType.COMET,"Halley-type comet",
            null,5.5,null,17.92863504856929,0.9679359956953212,162.1905300439129,75.9152528074041,2439875.5,"JPL Horizons comet solution",
            "Active comet; nucleus radius and osculating orbit are catalogued; detailed outgassing model is not simulated."))
        add(smallBody("1000025","DES=1000025;CAP;","2P/Encke",CelestialBodyType.COMET,"Jupiter-family comet",
            null,2.4,null,2.218240203682859,0.8470577119924048,11.34200233956871,3.30385562325704,2460704.5,"JPL Horizons comet solution",
            "Active comet; nucleus radius and osculating orbit are catalogued; detailed outgassing model is not simulated."))
        add(smallBody("1000093","DES=1000093;CAP;","9P/Tempel 1",CelestialBodyType.COMET,"Jupiter-family comet",
            null,3.0,null,3.146093060556979,0.509695954322409,10.47345884586652,5.58040281918145,2457475.5,"JPL Horizons comet solution",
            "Active comet; nucleus radius and osculating orbit are catalogued; detailed outgassing model is not simulated."))
        add(smallBody("1000012","DES=1000012;CAP;","67P/Churyumov–Gerasimenko",CelestialBodyType.COMET,"Jupiter-family comet",
            6.622e-7,1.7,null,3.462249490129549,0.6409081308996354,7.040294937543767,6.44237116469175,2457305.5,"JPL Horizons / Rosetta-era solution",
            "Active comet; Rosetta mission target. This catalogue does not model coma, jets or outgassing forces."))

        add(spacecraft("-31","Voyager 1","NAIF/JPL trajectory record revised 2022-08-19"))
        add(spacecraft("-32","Voyager 2","NAIF/JPL trajectory record revised 2022-08-19"))
        add(spacecraft("-82","Cassini","NAIF/JPL final trajectory record revised 2018-09-28"))
        add(spacecraft("-61","Juno","NAIF/JPL trajectory record revised 2026-12-01"))
        add(spacecraft("-98","New Horizons","NAIF/JPL trajectory record revised 2026-09-01"))

        add(barycenter("0","Solar System Barycenter",null))
        add(barycenter("1","Mercury System Barycenter","10"))
        add(barycenter("2","Venus System Barycenter","10"))
        add(barycenter("3","Earth-Moon Barycenter","10"))
        add(barycenter("4","Mars System Barycenter","10"))
        add(barycenter("5","Jupiter System Barycenter","10"))
        add(barycenter("6","Saturn System Barycenter","10"))
        add(barycenter("7","Uranus System Barycenter","10"))
        add(barycenter("8","Neptune System Barycenter","10"))
        add(barycenter("9","Pluto System Barycenter","10"))

        listOf("L1","L2","L3","L4","L5").forEachIndexed { index, suffix ->
            add(lagrange("ES-" + suffix, "Earth-Sun " + suffix, "10", "399", index + 1))
            add(lagrange("EM-" + suffix, "Earth-Moon " + suffix, "399", "301", index + 1))
        }
    }

    fun validateAll() {
        val ids = records.map { it.id }.toSet()
        records.forEach { record ->
            record.validate()
            require(record.parentBodyId == null || ids.contains(record.parentBodyId)) {
                "Catalogue parent " + record.parentBodyId + " is missing for " + record.id
            }
            require(record.secondaryParentBodyId == null || ids.contains(record.secondaryParentBodyId))
            require(record.primaryBodyId == null || ids.contains(record.primaryBodyId))
        }
    }
}
