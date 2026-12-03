package com.solar.explorer3d.astronomy
import android.content.res.AssetManager
import org.json.JSONObject

data class AstronomyCoordinateContract(
    val referenceFrame: String, val referenceFrameDescription: String, val timeScale: String,
    val positionUnit: String, val velocityUnit: String, val j2000EpochTdbJd: Double,
    val starterEpochTdbJd: Double, val secondsPerDay: Double, val metresPerKilometre: Double
) {
    companion object {
        fun fromAssets(assets: AssetManager): AstronomyCoordinateContract {
            val json = assets.open("web/astronomy-coordinate-contract.json").bufferedReader().use { JSONObject(it.readText()) }
            val contract = AstronomyCoordinateContract(
                json.getString("referenceFrame"), json.getString("referenceFrameDescription"),
                json.getString("timeScale"), json.getString("positionUnit"), json.getString("velocityUnit"),
                json.getDouble("j2000EpochTdbJd"), json.getDouble("starterEpochTdbJd"),
                json.getDouble("secondsPerDay"), json.getDouble("metresPerKilometre")
            )
            require(contract.referenceFrame == "ICRF" && contract.timeScale == "TDB")
            require(contract.positionUnit == "m" && contract.velocityUnit == "m/s")
            require(contract.j2000EpochTdbJd == AstronomyCoordinateConversion.J2000_EPOCH_TDB_JD)
            require(contract.secondsPerDay == AstronomyCoordinateConversion.SECONDS_PER_DAY)
            require(contract.metresPerKilometre == AstronomyCoordinateConversion.METRES_PER_KILOMETRE)
            require(contract.starterEpochTdbJd.isFinite())
            return contract
        }
    }
}

/** The sole implementation of Horizons/SPICE unit and ET-to-TDB conversions. */
object AstronomyCoordinateConversion {
    const val METRES_PER_KILOMETRE = 1000.0
    const val SECONDS_PER_DAY = 86_400.0
    const val J2000_EPOCH_TDB_JD = 2_451_545.0
    fun kilometresToMetres(value: Double): Double { require(value.isFinite()); return value * METRES_PER_KILOMETRE }
    fun kilometresPerSecondToMetresPerSecond(value: Double): Double { require(value.isFinite()); return value * METRES_PER_KILOMETRE }
    fun etSecondsPastJ2000ToTdbJulianDate(etSeconds: Double): Double {
        require(etSeconds.isFinite())
        return J2000_EPOCH_TDB_JD + etSeconds / SECONDS_PER_DAY
    }
}
