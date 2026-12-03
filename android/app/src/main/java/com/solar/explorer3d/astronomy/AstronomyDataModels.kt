package com.solar.explorer3d.astronomy

import java.net.URI
import java.time.Instant

enum class AstronomyDataSource(val databaseValue: String) {
    JPL_HORIZONS("JPL_HORIZONS"),
    NAIF_SPICE("NAIF_SPICE"),
    NASA_PDS("NASA_PDS")
}

/** Provenance contract for every imported astronomy dataset. Stored state vectors are SI. */
data class DatasetPassport(
    val datasetId: String,
    val source: AstronomyDataSource,
    val sourceUri: String,
    val retrievedAtUtc: String,
    val referenceFrame: String,
    val timeScale: String,
    val sourcePositionUnit: String,
    val sourceVelocityUnit: String,
    val validFromTdbJd: Double,
    val validToTdbJd: Double,
    val uncertaintyDescription: String,
    val version: String,
    val attribution: String,
    val sha256: String? = null
) {
    fun validate() {
        require(datasetId.isNotBlank()) { "Dataset ID is required." }
        val uri = URI(sourceUri)
        require(uri.scheme.equals("https", ignoreCase = true) && !uri.host.isNullOrBlank()) {
            "Astronomy source URI must be an absolute HTTPS URL."
        }
        Instant.parse(retrievedAtUtc)
        require(referenceFrame.isNotBlank()) { "Reference frame is required." }
        require(timeScale.isNotBlank()) { "Time scale is required." }
        require(sourcePositionUnit.isNotBlank() && sourceVelocityUnit.isNotBlank()) {
            "Source position and velocity units are required."
        }
        require(validFromTdbJd.isFinite() && validToTdbJd.isFinite()) {
            "Dataset validity bounds must be finite TDB Julian dates."
        }
        require(validFromTdbJd <= validToTdbJd) { "Dataset validity interval is reversed." }
        require(uncertaintyDescription.isNotBlank()) {
            "State uncertainty must be described; state explicitly when the source does not provide it."
        }
        require(version.isNotBlank()) { "Source/data version is required." }
        require(attribution.isNotBlank()) { "Dataset attribution is required." }
        require(sha256 == null || sha256.matches(Regex("^[0-9a-fA-F]{64}$"))) {
            "SHA-256 must contain exactly 64 hexadecimal characters."
        }
    }
}

data class EphemerisStateVector(
    val targetId: String,
    val centerId: String,
    val epochTdbJd: Double,
    val referenceFrame: String,
    val xM: Double,
    val yM: Double,
    val zM: Double,
    val vxMps: Double,
    val vyMps: Double,
    val vzMps: Double,
    val sigmaXM: Double? = null,
    val sigmaYM: Double? = null,
    val sigmaZM: Double? = null,
    val sigmaVxMps: Double? = null,
    val sigmaVyMps: Double? = null,
    val sigmaVzMps: Double? = null
) {
    fun validate(passport: DatasetPassport) {
        require(targetId.isNotBlank() && centerId.isNotBlank()) { "Target and center IDs are required." }
        require(epochTdbJd.isFinite()) { "Epoch must be a finite TDB Julian date." }
        require(referenceFrame == passport.referenceFrame) { "State frame does not match dataset passport." }
        require(epochTdbJd >= passport.validFromTdbJd && epochTdbJd <= passport.validToTdbJd) {
            "State epoch lies outside the dataset validity interval."
        }
        listOf(xM, yM, zM, vxMps, vyMps, vzMps).forEach {
            require(it.isFinite()) { "State-vector components must be finite." }
        }
        listOf(sigmaXM, sigmaYM, sigmaZM, sigmaVxMps, sigmaVyMps, sigmaVzMps)
            .filterNotNull().forEach {
                require(it.isFinite() && it >= 0.0) { "Uncertainty values must be finite and non-negative." }
            }
    }
}

data class ImportedEphemeris(
    val passport: DatasetPassport,
    val states: List<EphemerisStateVector>,
    val targetLabel: String,
    val centerLabel: String
) {
    fun validate() {
        passport.validate()
        require(states.isNotEmpty()) { "An ephemeris import must contain at least one state." }
        states.forEach { it.validate(passport) }
        require(states.zipWithNext().all { (a, b) -> a.epochTdbJd < b.epochTdbJd }) {
            "Ephemeris epochs must be strictly increasing."
        }
    }
}

data class Pds4ProductMetadata(
    val logicalIdentifier: String,
    val versionId: String,
    val modificationDate: String,
    val title: String?,
    val citation: String?,
    val fileName: String?,
    val fileSizeBytes: Long?,
    val md5Checksum: String?
)

data class SpiceKernelEntry(val relativePath: String, val kernelType: String)

data class SpiceKernelManifest(
    val sourceUri: String,
    val retrievedAtUtc: String,
    val version: String,
    val referenceFrame: String,
    val timeScale: String,
    val validFromTdbJd: Double,
    val validToTdbJd: Double,
    val attribution: String,
    val kernels: List<SpiceKernelEntry>
)
