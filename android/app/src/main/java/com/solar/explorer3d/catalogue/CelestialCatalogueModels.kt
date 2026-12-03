package com.solar.explorer3d.catalogue

import java.net.URI
import java.time.LocalDate

enum class CelestialBodyType {
    STAR, PLANET, DWARF_PLANET, MOON, ASTEROID, COMET, KBO_TNO,
    SPACECRAFT, BARYCENTER, LAGRANGE_POINT
}

data class CataloguePassport(
    val source: String,
    val sourceUri: String,
    val secondarySourceUri: String?,
    val retrievedDateUtc: String,
    val referenceFrame: String,
    val timeScale: String,
    val sourceUnits: String,
    val validityDescription: String,
    val uncertaintyDescription: String,
    val version: String,
    val attribution: String,
    val sha256: String? = null
) {
    fun validate() {
        require(source.isNotBlank())
        require(URI(sourceUri).scheme.equals("https", ignoreCase = true))
        require(secondarySourceUri == null || URI(secondarySourceUri).scheme.equals("https", ignoreCase = true))
        LocalDate.parse(retrievedDateUtc)
        require(referenceFrame.isNotBlank() && timeScale.isNotBlank())
        require(sourceUnits.isNotBlank() && validityDescription.isNotBlank())
        require(uncertaintyDescription.isNotBlank() && version.isNotBlank() && attribution.isNotBlank())
        require(sha256 == null || sha256.matches(Regex("^[0-9a-fA-F]{64}$")))
    }
}

data class CelestialBodyRecord(
    val id: String,
    val name: String,
    val bodyType: CelestialBodyType,
    val parentBodyId: String?,
    val secondaryParentBodyId: String?,
    val primaryBodyId: String?,
    val lagrangeIndex: Int?,
    val dynamicalClass: String,
    val gravitationalParameterM3S2: Double?,
    val gravitationalParameterSigmaM3S2: Double?,
    val massKg: Double?,
    val meanRadiusM: Double?,
    val meanRadiusSigmaM: Double?,
    val equatorialRadiusM: Double?,
    val polarRadiusM: Double?,
    val semiMajorAxisM: Double?,
    val eccentricity: Double?,
    val inclinationDeg: Double?,
    val orbitalPeriodS: Double?,
    val orbitalEpochTdbJd: Double?,
    val rotationPeriodHours: Double?,
    val activityDescription: String?,
    val hasSolidSurface: Boolean,
    val gravityEnabled: Boolean,
    val renderKind: String,
    val surfaceDataStatus: String,
    val passport: CataloguePassport
) {
    fun validate() {
        require(id.isNotBlank() && name.isNotBlank() && dynamicalClass.isNotBlank())
        require(parentBodyId != id && secondaryParentBodyId != id && primaryBodyId != id)
        listOf(gravitationalParameterM3S2, gravitationalParameterSigmaM3S2, massKg,
            meanRadiusM, meanRadiusSigmaM, equatorialRadiusM, polarRadiusM,
            semiMajorAxisM, eccentricity, inclinationDeg, orbitalPeriodS,
            orbitalEpochTdbJd, rotationPeriodHours).filterNotNull().forEach {
            require(it.isFinite()) { "Catalogue numeric fields must be finite." }
        }
        require(gravitationalParameterM3S2 == null || gravitationalParameterM3S2 > 0.0)
        require(gravitationalParameterSigmaM3S2 == null || gravitationalParameterSigmaM3S2 >= 0.0)
        require(meanRadiusM == null || meanRadiusM > 0.0)
        require(meanRadiusSigmaM == null || meanRadiusSigmaM >= 0.0)
        require(semiMajorAxisM == null || semiMajorAxisM > 0.0)
        require(eccentricity == null || eccentricity in 0.0..<1.0)
        require(orbitalPeriodS == null || orbitalPeriodS > 0.0)
        require(rotationPeriodHours == null || rotationPeriodHours != 0.0)
        require(gravityEnabled == (gravitationalParameterM3S2 != null &&
            bodyType !in setOf(CelestialBodyType.BARYCENTER, CelestialBodyType.SPACECRAFT, CelestialBodyType.LAGRANGE_POINT)))
        require(renderKind in setOf("sphere", "marker", "none"))
        require(surfaceDataStatus.isNotBlank())
        if (bodyType == CelestialBodyType.LAGRANGE_POINT) {
            require(primaryBodyId != null && secondaryParentBodyId != null && lagrangeIndex in 1..5)
        }
        passport.validate()
    }
}
