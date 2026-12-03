package com.solar.explorer3d.astronomy

import java.util.UUID
import java.security.MessageDigest

/**
 * Strict parser for the labeled VECTORS table returned in the JSON "result"
 * string by JPL Horizons. Requests must use VEC_LABELS=YES and OUT_UNITS=KM-S.
 */
object HorizonsVectorParser {
    private val epochPattern = Regex("""^\s*(\d+(?:\.\d+)?)\s*=\s*(.+)$""")
    private val numberPattern = Regex("""[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][-+]?\d+)?""")
    private val componentPattern = Regex("""(?<![A-Z])([XYZ]|VX|VY|VZ)\s*=\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][-+]?\d+)?)""")
    private val sourcePattern = Regex("""\{source:\s*([^}]+)}""")

    fun parse(
        apiSignatureVersion: String,
        resultText: String,
        targetId: String,
        centerId: String,
        sourceUri: String,
        retrievedAtUtc: String,
        datasetId: String = "horizons-$targetId-" + UUID.randomUUID().toString()
    ): ImportedEphemeris {
        require(apiSignatureVersion.isNotBlank()) { "Horizons API signature version is required." }
        require(targetId.isNotBlank() && centerId.isNotBlank()) { "Horizons target and center IDs are required." }
        require(resultText.contains("\$\$SOE") && resultText.contains("\$\$EOE")) {
            "Horizons result is missing the \$\$SOE/\$\$EOE data delimiters."
        }

        val targetLabel = metadataValue(resultText, "Target body name")
        val centerLabel = metadataValue(resultText, "Center body name")
        val frame = metadataValue(resultText, "Reference frame")
        val units = metadataValue(resultText, "Output units")
        val outputType = metadataValue(resultText, "Output type")
        require(frame.equals("ICRF", ignoreCase = true)) {
            "Only explicitly requested ICRF vectors are accepted; received '$frame'."
        }
        require(units.equals("KM-S", ignoreCase = true)) {
            "Only Horizons KM-S output is supported; received '$units'."
        }
        require(outputType.contains("GEOMETRIC", ignoreCase = true)) {
            "Only geometric, uncorrected state vectors are accepted."
        }
        require(resultText.contains("TDB", ignoreCase = true)) {
            "Horizons result does not identify TDB time."
        }

        val dataBlock = resultText.substringAfter("\$\$SOE").substringBefore("\$\$EOE")
        val rows = mutableListOf<EphemerisStateVector>()
        var epoch: Double? = null
        var stateValues: DoubleArray? = null
        var sigmaValues: DoubleArray? = null
        val namedComponents = mutableMapOf<String, Double>()

        fun flushRow() {
            val currentEpoch = epoch ?: return
            val values = stateValues
                ?: throw IllegalArgumentException("Missing state-vector row at TDB JD $currentEpoch.")
            require(values.size == 6) { "A state vector must contain six components." }
            val sigmas = sigmaValues
            require(sigmas == null || sigmas.size == 6) { "A state uncertainty row must contain six components." }
            rows += EphemerisStateVector(
                targetId = targetId,
                centerId = centerId,
                epochTdbJd = currentEpoch,
                referenceFrame = frame,
                xM = AstronomyCoordinateConversion.kilometresToMetres(values[0]),
                yM = AstronomyCoordinateConversion.kilometresToMetres(values[1]),
                zM = AstronomyCoordinateConversion.kilometresToMetres(values[2]),
                vxMps = AstronomyCoordinateConversion.kilometresPerSecondToMetresPerSecond(values[3]),
                vyMps = AstronomyCoordinateConversion.kilometresPerSecondToMetresPerSecond(values[4]),
                vzMps = AstronomyCoordinateConversion.kilometresPerSecondToMetresPerSecond(values[5]),
                sigmaXM = sigmas?.get(0)?.let(AstronomyCoordinateConversion::kilometresToMetres),
                sigmaYM = sigmas?.get(1)?.let(AstronomyCoordinateConversion::kilometresToMetres),
                sigmaZM = sigmas?.get(2)?.let(AstronomyCoordinateConversion::kilometresToMetres),
                sigmaVxMps = sigmas?.get(3)?.let(AstronomyCoordinateConversion::kilometresPerSecondToMetresPerSecond),
                sigmaVyMps = sigmas?.get(4)?.let(AstronomyCoordinateConversion::kilometresPerSecondToMetresPerSecond),
                sigmaVzMps = sigmas?.get(5)?.let(AstronomyCoordinateConversion::kilometresPerSecondToMetresPerSecond)
            )
            epoch = null
            stateValues = null
            sigmaValues = null
            namedComponents.clear()
        }

        for (line in dataBlock.lineSequence()) {
            val epochMatch = epochPattern.find(line)
            if (epochMatch != null) {
                flushRow()
                epoch = epochMatch.groupValues[1].toDouble()
                continue
            }
            if (epoch == null) continue
            val trimmed = line.trim()
            if (trimmed.startsWith("XYZ", ignoreCase = true)) {
                stateValues = numberPattern.findAll(trimmed.substringAfter(':'))
                    .map { it.value.toDouble() }.toList().toDoubleArray()
            } else if (trimmed.startsWith("sigmas", ignoreCase = true)) {
                sigmaValues = numberPattern.findAll(trimmed.substringAfter(':'))
                    .map { it.value.toDouble() }.toList().toDoubleArray()
            } else {
                componentPattern.findAll(trimmed).forEach {
                    namedComponents[it.groupValues[1]] = it.groupValues[2].toDouble()
                }
                if (listOf("X", "Y", "Z", "VX", "VY", "VZ").all(namedComponents::containsKey)) {
                    stateValues = doubleArrayOf(
                        namedComponents.getValue("X"), namedComponents.getValue("Y"), namedComponents.getValue("Z"),
                        namedComponents.getValue("VX"), namedComponents.getValue("VY"), namedComponents.getValue("VZ")
                    )
                }
            }
        }
        flushRow()
        require(rows.isNotEmpty()) { "Horizons returned no state-vector rows." }

        val sourceModel = sourcePattern.findAll(resultText)
            .map { it.groupValues[1].trim() }.distinct().joinToString("; ")
        val hasUncertainty = rows.any { it.sigmaXM != null }
        val uncertainty = if (hasUncertainty) {
            "JPL formal 1-sigma Cartesian XYZ state uncertainties; source units km and km/s converted to SI; per-axis values retained."
        } else {
            "No formal state covariance supplied for this target by Horizons; uncertainty is unavailable, not zero."
        }
        val passport = DatasetPassport(
            datasetId = datasetId,
            source = AstronomyDataSource.JPL_HORIZONS,
            sourceUri = sourceUri,
            retrievedAtUtc = retrievedAtUtc,
            referenceFrame = frame,
            timeScale = "TDB",
            sourcePositionUnit = "km",
            sourceVelocityUnit = "km/s",
            validFromTdbJd = rows.first().epochTdbJd,
            validToTdbJd = rows.last().epochTdbJd,
            uncertaintyDescription = uncertainty,
            version = "Horizons API $apiSignatureVersion" + if (sourceModel.isNotBlank()) "; $sourceModel" else "",
            attribution = "NASA/JPL Solar System Dynamics Group, Horizons System; $targetLabel; $centerLabel",
            sha256 = sha256(resultText)
        )
        val imported = ImportedEphemeris(passport, rows, targetLabel, centerLabel)
        imported.validate()
        return imported
    }

    private fun sha256(value: String): String =
        MessageDigest.getInstance("SHA-256").digest(value.toByteArray(Charsets.UTF_8))
            .joinToString("") { (it.toInt() and 0xff).toString(16).padStart(2, '0') }

    private fun metadataValue(text: String, label: String): String {
        val pattern = Regex("""(?m)^\s*${Regex.escape(label)}\s*:\s*(.+?)\s*$""")
        return pattern.find(text)?.groupValues?.get(1)
            ?: throw IllegalArgumentException("Horizons result is missing '$label'.")
    }
}
