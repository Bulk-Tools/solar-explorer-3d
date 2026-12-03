package com.solar.explorer3d.astronomy

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class SpiceKernelImportTest {
    @Test
    fun parsesNaifMetaKernelAndKernelTypes() {
        val meta = """
            KPL/MK
            \begindata
            KERNELS_TO_LOAD = (
              'kernels/lsk/naif0012.tls'
              'kernels/spk/de440.bsp'
              'kernels/pck/pck00011.tpc'
              'kernels/fk/earth_assoc_itrf93.tf'
            )
            \begintext
        """.trimIndent()
        val manifest = SpiceKernelManifestParser.parse(
            meta, "https://naif.jpl.nasa.gov/pub/naif/generic_kernels/meta.tm",
            "2026-12-03T12:00:00Z", "NAIF generic kernel set", "J2000",
            2451544.5, 2460000.5, "NASA/JPL NAIF"
        )
        assertEquals(listOf("LSK", "SPK", "PCK", "FK"), manifest.kernels.map { it.kernelType })
    }

    @Test
    fun rejectsMetaKernelPathTraversal() {
        val meta = "KPL/MK\nKERNELS_TO_LOAD = ( '../outside/de440.bsp' )"
        assertThrows(IllegalArgumentException::class.java) {
            SpiceKernelManifestParser.parse(
                meta, "https://naif.jpl.nasa.gov/meta.tm", "2026-12-03T12:00:00Z",
                "test", "J2000", 2451544.5, 2451545.5, "NASA/JPL NAIF"
            )
        }
    }

    @Test
    fun convertsCspiceEtSecondsAndKmUnitsToTdbJulianDateAndSi() {
        val manifest = SpiceKernelManifest(
            "https://naif.jpl.nasa.gov/meta.tm", "2026-12-03T12:00:00Z",
            "test", "J2000", "TDB", 2451545.0, 2451546.0,
            "NASA/JPL NAIF", listOf(SpiceKernelEntry("de440.bsp", "SPK"))
        )
        val imported = SpiceStateVectorCsvParser.parse(
            "ET_SECONDS,X_KM,Y_KM,Z_KM,VX_KM_S,VY_KM_S,VZ_KM_S\n" +
                "0,1,2,3,4,5,6\n",
            manifest, "spice-test", "399", "0", "2026-12-03T12:00:00Z"
        )
        val state = imported.states.single()
        assertEquals(2451545.0, state.epochTdbJd, 1e-12)
        assertEquals(1000.0, state.xM, 1e-12)
        assertEquals(6000.0, state.vzMps, 1e-12)
        assertTrue(imported.passport.uncertaintyDescription.contains("unavailable"))
    }
}
