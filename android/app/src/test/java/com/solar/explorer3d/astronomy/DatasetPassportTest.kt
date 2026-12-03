package com.solar.explorer3d.astronomy

import org.junit.Assert.assertThrows
import org.junit.Test

class DatasetPassportTest {
    private fun passport() = DatasetPassport(
        datasetId = "valid-test",
        source = AstronomyDataSource.JPL_HORIZONS,
        sourceUri = "https://ssd.jpl.nasa.gov/api/horizons.api",
        retrievedAtUtc = "2026-12-03T12:00:00Z",
        referenceFrame = "ICRF",
        timeScale = "TDB",
        sourcePositionUnit = "km",
        sourceVelocityUnit = "km/s",
        validFromTdbJd = 2451544.5,
        validToTdbJd = 2451545.5,
        uncertaintyDescription = "No formal uncertainty supplied by source.",
        version = "Horizons API 1.2; DE441",
        attribution = "NASA/JPL Solar System Dynamics Group"
    )

    @Test
    fun completePassportPassesValidation() {
        passport().validate()
    }

    @Test
    fun missingSourceOrValidityOrUncertaintyIsRejected() {
        assertThrows(IllegalArgumentException::class.java) {
            passport().copy(sourceUri = "").validate()
        }
        assertThrows(IllegalArgumentException::class.java) {
            passport().copy(validFromTdbJd = 2451546.0).validate()
        }
        assertThrows(IllegalArgumentException::class.java) {
            passport().copy(uncertaintyDescription = "").validate()
        }
        assertThrows(IllegalArgumentException::class.java) {
            passport().copy(attribution = "").validate()
        }
    }
}
