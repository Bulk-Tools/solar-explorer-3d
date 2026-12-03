package com.solar.explorer3d.physics

import kotlin.math.sqrt

/** Immutable Cartesian vector. All simulation values use SI units. */
data class Vector3(val x: Double, val y: Double, val z: Double) {
    operator fun plus(other: Vector3) = Vector3(x + other.x, y + other.y, z + other.z)
    operator fun minus(other: Vector3) = Vector3(x - other.x, y - other.y, z - other.z)
    operator fun times(scale: Double) = Vector3(x * scale, y * scale, z * scale)

    fun dot(other: Vector3): Double = x * other.x + y * other.y + z * other.z

    fun cross(other: Vector3) = Vector3(
        y * other.z - z * other.y,
        z * other.x - x * other.z,
        x * other.y - y * other.x
    )

    fun magnitudeSquared(): Double = dot(this)
    fun magnitude(): Double = sqrt(magnitudeSquared())

    fun normalized(): Vector3 {
        val length = magnitude()
        require(length > 0.0) { "Cannot normalize a zero-length vector." }
        return this * (1.0 / length)
    }

    companion object {
        val ZERO = Vector3(0.0, 0.0, 0.0)
    }
}
