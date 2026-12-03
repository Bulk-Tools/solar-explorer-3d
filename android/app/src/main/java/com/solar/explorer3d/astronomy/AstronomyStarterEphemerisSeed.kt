package com.solar.explorer3d.astronomy

/** Verified, geometric JPL Horizons reference states, all in ICRF/SSB at one TDB epoch. */
object AstronomyStarterEphemerisSeed {
    private const val CENTER_ID = "0"
    private fun sourceUri(command: String): String =
        "https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=%27" + command +
            "%27&OBJ_DATA=%27NO%27&MAKE_EPHEM=%27YES%27&EPHEM_TYPE=%27VECTORS%27&CENTER=%27%400%27" +
            "&START_TIME=%272000-01-01%27&STOP_TIME=%272000-01-02%27&STEP_SIZE=%271%20d%27" +
            "&REF_SYSTEM=%27ICRF%27&REF_PLANE=%27FRAME%27&VEC_CORR=%27NONE%27&OUT_UNITS=%27KM-S%27" +
            "&VEC_TABLE=%272x%27&VEC_LABELS=%27YES%27&TIME_TYPE=%27TDB%27"

    fun seedIfMissing(repository: AstronomyDatasetRepository, contract: AstronomyCoordinateContract): Int {
        require(contract.referenceFrame == "ICRF" && contract.timeScale == "TDB")
        val epoch = contract.starterEpochTdbJd
        var inserted = 0
        fun seed(
            targetId: String, command: String, name: String, retrievedAtUtc: String, sourceVersion: String,
            uncertainty: String, positionKm: DoubleArray, velocityKmS: DoubleArray,
            sigmaPositionKm: DoubleArray? = null, sigmaVelocityKmS: DoubleArray? = null
        ) {
            if (repository.hasCachedCoverage(targetId, CENTER_ID, epoch)) return
            require(positionKm.size == 3 && velocityKmS.size == 3)
            val state = EphemerisStateVector(
                targetId, CENTER_ID, epoch, contract.referenceFrame,
                AstronomyCoordinateConversion.kilometresToMetres(positionKm[0]),
                AstronomyCoordinateConversion.kilometresToMetres(positionKm[1]),
                AstronomyCoordinateConversion.kilometresToMetres(positionKm[2]),
                AstronomyCoordinateConversion.kilometresPerSecondToMetresPerSecond(velocityKmS[0]),
                AstronomyCoordinateConversion.kilometresPerSecondToMetresPerSecond(velocityKmS[1]),
                AstronomyCoordinateConversion.kilometresPerSecondToMetresPerSecond(velocityKmS[2]),
                sigmaPositionKm?.get(0)?.let(AstronomyCoordinateConversion::kilometresToMetres),
                sigmaPositionKm?.get(1)?.let(AstronomyCoordinateConversion::kilometresToMetres),
                sigmaPositionKm?.get(2)?.let(AstronomyCoordinateConversion::kilometresToMetres),
                sigmaVelocityKmS?.get(0)?.let(AstronomyCoordinateConversion::kilometresPerSecondToMetresPerSecond),
                sigmaVelocityKmS?.get(1)?.let(AstronomyCoordinateConversion::kilometresPerSecondToMetresPerSecond),
                sigmaVelocityKmS?.get(2)?.let(AstronomyCoordinateConversion::kilometresPerSecondToMetresPerSecond)
            )
            val passport = DatasetPassport(
                "starter-de441-" + targetId.replace(";", "s") + "-tdb-jd24515445",
                AstronomyDataSource.JPL_HORIZONS, sourceUri(command), retrievedAtUtc,
                contract.referenceFrame, contract.timeScale, "km", "km/s", epoch, epoch,
                uncertainty, sourceVersion,
                "NASA/JPL Solar System Dynamics Group, Horizons System; geometric ICRF state relative to Solar System Barycenter (0)."
            )
            repository.saveEphemeris(ImportedEphemeris(passport, listOf(state), name, "Solar System Barycenter (0)"))
            inserted += 1
        }
        seed("10", "10", "Sun", "2026-12-03T13:16:50Z", "Horizons API 1.2; DE441",
            "Horizons reports n.a. for all state-vector uncertainties; unavailable, not zero.",
            doubleArrayOf(-1.068108951496322E6, -3.955305391572840E5, -1.378382728976295E5),
            doubleArrayOf(9.305302656256911E-3, -1.170801609025102E-2, -5.253891659653220E-3))
        seed("399", "399", "Earth", "2026-12-03T13:22:36Z", "Horizons API 1.2; DE441",
            "Horizons reports n.a. for all state-vector uncertainties; unavailable, not zero.",
            doubleArrayOf(-2.627903751048988E7, 1.325734811684155E8, 5.751061184312820E7),
            doubleArrayOf(-2.983052803412253E1, -4.789643244025283, -2.076675100153809))
        seed("301", "301", "Moon", "2026-12-03T13:34:25Z", "Horizons API 1.2; DE441",
            "Horizons reports n.a. for all state-vector uncertainties; unavailable, not zero.",
            doubleArrayOf(-2.659668775178492E7, 1.323370166217637E8, 5.744793555315336E7),
            doubleArrayOf(-2.926974096801152E1, -5.522914654333407, -2.396373938189718))
        seed("1;", "1%3B", "Ceres", "2026-12-03T13:34:27Z", "Horizons API 1.2; DE441; JPL#48; SB441-N16",
            "JPL formal per-axis 1-sigma position and velocity uncertainties are supplied in km and km/s and converted to SI.",
            doubleArrayOf(-3.567415782840579E8, 8.197193810586290E7, 1.110397237511816E8),
            doubleArrayOf(-6.233327664979062, -1.704981500839871E1, -6.754348910295995),
            doubleArrayOf(2.53772260E-2, 6.32808934E-2, 3.43270991E-2),
            doubleArrayOf(3.37376432E-9, 1.96618780E-9, 3.11420644E-9))

        seed("199", "199", "Mercury", "2026-12-03T14:40:41Z", "Horizons API 1.2; DE441",
            "Horizons reports n.a. for all state-vector uncertainties; unavailable, not zero.",
            doubleArrayOf(-2.212073002393702E7, -5.993321460302638E7, -2.975713842901041E7),
            doubleArrayOf(3.666229234452722E1, -9.549854543525855, -8.901591130537810))
        seed("299", "299", "Venus", "2026-12-03T14:40:39Z", "Horizons API 1.2; DE441",
            "Horizons reports n.a. for all state-vector uncertainties; unavailable, not zero.",
            doubleArrayOf(-1.085736592234813E8, -5.934249792799806E6, 4.174010383955446E6),
            doubleArrayOf(8.984650886248794E-1, -3.205808890678684E1, -1.447875503186537E1))
        seed("499", "499", "Mars", "2026-12-03T14:40:40Z", "Horizons API 1.2; MAR099 / DE441",
            "Horizons reports n.a. for all state-vector uncertainties; unavailable, not zero.",
            doubleArrayOf(2.069269460321208E8, -1.219184698380205E6, -6.139494632257340E6),
            doubleArrayOf(1.304308855632342, 2.390650106001589E1, 1.093024811104263E1))
        seed("599", "599", "Jupiter", "2026-12-03T14:40:39Z", "Horizons API 1.2; jup365_merged / DE441",
            "Horizons reports n.a. for all state-vector uncertainties; unavailable, not zero.",
            doubleArrayOf(5.978410555886381E8, 4.085507105274620E8, 1.605595400908382E8),
            doubleArrayOf(-7.892632213479861, 1.017832784645481E1, 4.555093249823005))
        seed("699", "699", "Saturn", "2026-12-03T14:40:39Z", "Horizons API 1.2; sat441l / DE441",
            "Horizons reports n.a. for all state-vector uncertainties; unavailable, not zero.",
            doubleArrayOf(9.576382282218235E8, 9.230559404866159E8, 3.400401950388680E8),
            doubleArrayOf(-7.419580377753652, 6.100362345294953, 2.838296335371917))
        seed("799", "799", "Uranus", "2026-12-03T14:40:42Z", "Horizons API 1.2; ura184_merged / DE441",
            "Horizons reports n.a. for all state-vector uncertainties; unavailable, not zero.",
            doubleArrayOf(2.157706372184191E9, -1.871490738611255E9, -8.501845166927651E8),
            doubleArrayOf(4.646952926205451, 4.250704435276883, 1.796018142775051))
        seed("899", "899", "Neptune", "2026-12-03T14:40:42Z", "Horizons API 1.2; nep098_merged / DE441",
            "Horizons reports n.a. for all state-vector uncertainties; unavailable, not zero.",
            doubleArrayOf(2.513785504071903E9, -3.438294432976715E9, -1.469897627011342E9),
            doubleArrayOf(4.475108237730198, 2.876431367534273, 1.065360628155115))
        return inserted
    }
}
