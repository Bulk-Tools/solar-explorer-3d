package com.solar.explorer3d.physics

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class NewtonianGravityTest {

    @Test
    fun earthSurfaceGravityIsApproximatelyNinePointEightTwoMetresPerSecondSquared() {
        val earthMu = 3.986004418e14
        val earthMeanRadius = 6_371_000.0

        val acceleration = NewtonianGravity.accelerationAt(
            spacecraftPositionM = Vector3(0.0, earthMeanRadius, 0.0),
            bodyPositionM = Vector3.ZERO,
            gravitationalParameterM3PerS2 = earthMu
        )

        assertEquals(0.0, acceleration.x, 1e-12)
        assertEquals(-9.82, acceleration.y, 0.02)
        assertEquals(0.0, acceleration.z, 1e-12)
    }

    @Test
    fun gravityRejectsNegativeGravitationalParameter() {
        assertThrows(IllegalArgumentException::class.java) {
            NewtonianGravity.accelerationAt(Vector3(1.0, 0.0, 0.0), Vector3.ZERO, -1.0)
        }
    }

    @Test
    fun gravityRejectsPositionAtPointMassCentre() {
        assertThrows(IllegalArgumentException::class.java) {
            NewtonianGravity.accelerationAt(Vector3.ZERO, Vector3.ZERO, 1.0)
        }
    }
}
