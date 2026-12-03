package com.solar.explorer3d.physics

/**
 * Point-mass Newtonian gravity expressed using the body's gravitational
 * parameter mu = G*M in m^3/s^2. Position inputs are metres.
 */
object NewtonianGravity {

    fun accelerationAt(
        spacecraftPositionM: Vector3,
        bodyPositionM: Vector3,
        gravitationalParameterM3PerS2: Double
    ): Vector3 {
        require(gravitationalParameterM3PerS2 >= 0.0) {
            "Gravitational parameter cannot be negative."
        }

        val displacement = bodyPositionM - spacecraftPositionM
        val radiusSquared = displacement.magnitudeSquared()
        require(radiusSquared > 0.0) {
            "Gravity is undefined at the point-mass centre."
        }

        val radius = kotlin.math.sqrt(radiusSquared)
        val scale = gravitationalParameterM3PerS2 / (radiusSquared * radius)
        return displacement * scale
    }
}
