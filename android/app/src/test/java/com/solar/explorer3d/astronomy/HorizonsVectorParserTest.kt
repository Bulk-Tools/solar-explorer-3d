package com.solar.explorer3d.astronomy

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class HorizonsVectorParserTest {
    private val soe = "$" + "$" + "SOE"
    private val eoe = "$" + "$" + "EOE"

    private val ceresResult = """
        Target body name: 1 Ceres (A801 AA) {source: JPL#48}
        Center body name: Solar System Barycenter (0) {source: DE441}
        Output units    : KM-S
        Output type     : GEOMETRIC cartesian states
        Reference frame : ICRF
        JDTDB
        State   : X Y Z VX VY VZ
        1-sigma : X_s Y_s Z_s VX_s VY_s VZ_s
        $soe
        2451544.500000000 = A.D. 2000-Jan-01 00:00:00.0000 TDB
        XYZ   : -3.567415782840579E+08   8.197193810586290E+07   1.110397237511816E+08  -6.233327664979062E+00  -1.704981500839871E+01  -6.754348910295995E+00
        sigmas: 2.53772260E-02 6.32808934E-02 3.43270991E-02 3.37376432E-09 1.96618780E-09 3.11420644E-09
        2451545.500000000 = A.D. 2000-Jan-02 00:00:00.0000 TDB
        XYZ   : -3.572769662291621E+08 8.049810465093511E+07 1.104551590429928E+08 -6.159894851322145E+00 -1.706664917646738E+01 -6.777221014604853E+00
        sigmas: 2.50943851E-02 6.33946798E-02 3.42555641E-02 3.37685547E-09 1.95710131E-09 3.11625632E-09
        $eoe
    """.trimIndent()

    @Test
    fun parsesJplCeresStateAndRetainsFormalUncertaintyInSiUnits() {
        val imported = HorizonsVectorParser.parse(
            apiSignatureVersion = "1.2",
            resultText = ceresResult,
            targetId = "1;",
            centerId = "@0",
            sourceUri = "https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=%271%3B%27&OBJ_DATA=%27NO%27&MAKE_EPHEM=%27YES%27&EPHEM_TYPE=%27VECTORS%27&CENTER=%27%400%27&START_TIME=%272000-01-01%27&STOP_TIME=%272000-01-02%27&STEP_SIZE=%271%20d%27&REF_SYSTEM=%27ICRF%27&REF_PLANE=%27FRAME%27&VEC_CORR=%27NONE%27&OUT_UNITS=%27KM-S%27&VEC_TABLE=%272x%27&VEC_LABELS=%27YES%27&TIME_TYPE=%27TDB%27",
            retrievedAtUtc = "2026-12-03T12:00:00Z",
            datasetId = "ceres-j2000-test"
        )
        val state = imported.states.first()
        val expectedX = -3.567415782840579E+11
        val expectedSigmaX = 25.3772260
        assertEquals(expectedX, state.xM, 1e-3)
        assertEquals(expectedSigmaX, state.sigmaXM!!, 1e-6)
        assertTrue(kotlin.math.abs(state.xM - expectedX) <= state.sigmaXM!!)
        assertEquals(-6_233.327664979062, state.vxMps, 1e-9)
        assertEquals(2451544.5, state.epochTdbJd, 1e-10)
        assertEquals("ICRF", imported.passport.referenceFrame)
        assertEquals("TDB", imported.passport.timeScale)
        assertTrue(imported.passport.uncertaintyDescription.contains("1-sigma"))
        assertEquals(64, imported.passport.sha256?.length)
        assertEquals(2, imported.states.size)
    }

    @Test
    fun majorBodyWithoutFormalUncertaintyKeepsUncertaintyUnavailable() {
        val result = """
            Target body name: Earth (399) {source: DE441}
            Center body name: Solar System Barycenter (0) {source: DE441}
            Output units : KM-S
            Output type : GEOMETRIC cartesian states
            Reference frame : ICRF
            $soe
            2451544.500000000 = A.D. 2000-Jan-01 00:00:00.0000 TDB
             X =-2.627903751048988E+07 Y = 1.325734811684155E+08 Z = 5.751061184312820E+07
             VX=-2.983052803412253E+01 VY=-4.789643244025283E+00 VZ=-2.076675100153809E+00
            $eoe
        """.trimIndent()
        val imported = HorizonsVectorParser.parse(
            "1.2", result, "399", "@0",
            "https://ssd.jpl.nasa.gov/api/horizons.api?fixture=earth",
            "2026-12-03T12:00:00Z", "earth-j2000-test"
        )
        assertNull(imported.states.single().sigmaXM)
        assertTrue(imported.passport.uncertaintyDescription.contains("unavailable, not zero"))
    }

    @Test
    fun horizonsRequestEncodesSmallBodyDesignationAndRequestsTdbIcrfVectors() {
        val url = HorizonsVectorRequest(
            targetId = "1;",
            centerId = "@0",
            startTimeTdb = "2000-01-01",
            stopTimeTdb = "2000-01-02",
            stepSize = "1 d",
            includeFormalUncertainty = true
        ).toUrl()
        assertTrue(url.contains("COMMAND=%271%3B%27"))
        assertTrue(url.contains("CENTER=%27%400%27"))
        assertTrue(url.contains("VEC_TABLE=%272x%27"))
        assertTrue(url.contains("TIME_TYPE=%27TDB%27"))
        assertTrue(url.contains("REF_SYSTEM=%27ICRF%27"))
    }


@Test
fun coordinateConversionsUseTheSharedJ2000TdbEpochAndSiFactors() {
    assertEquals(1_000.0, AstronomyCoordinateConversion.kilometresToMetres(1.0), 0.0)
    assertEquals(1_000.0, AstronomyCoordinateConversion.kilometresPerSecondToMetresPerSecond(1.0), 0.0)
    assertEquals(2_451_545.0, AstronomyCoordinateConversion.etSecondsPastJ2000ToTdbJulianDate(0.0), 0.0)
    assertEquals(2_451_544.5, AstronomyCoordinateConversion.etSecondsPastJ2000ToTdbJulianDate(-43_200.0), 1e-12)
}
}
