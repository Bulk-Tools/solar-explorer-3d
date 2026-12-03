package com.solar.explorer3d.astronomy

import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.time.Instant

data class HorizonsVectorRequest(
    val targetId: String,
    val centerId: String,
    val startTimeTdb: String,
    val stopTimeTdb: String,
    val stepSize: String,
    val includeFormalUncertainty: Boolean = false
) {
    fun toUrl(): String {
        require(targetId.isNotBlank() && centerId.isNotBlank()) { "Horizons target and center are required." }
        require(startTimeTdb.isNotBlank() && stopTimeTdb.isNotBlank() && stepSize.isNotBlank()) {
            "Horizons time span and step are required."
        }
        val table = if (includeFormalUncertainty) "2x" else "2"
        val parameters = linkedMapOf(
            "format" to "json",
            "COMMAND" to "'$targetId'",
            "OBJ_DATA" to "'NO'",
            "MAKE_EPHEM" to "'YES'",
            "EPHEM_TYPE" to "'VECTORS'",
            "CENTER" to "'$centerId'",
            "START_TIME" to "'$startTimeTdb'",
            "STOP_TIME" to "'$stopTimeTdb'",
            "STEP_SIZE" to "'$stepSize'",
            "REF_SYSTEM" to "'ICRF'",
            "REF_PLANE" to "'FRAME'",
            "VEC_CORR" to "'NONE'",
            "OUT_UNITS" to "'KM-S'",
            "VEC_TABLE" to "'$table'",
            "VEC_LABELS" to "'YES'",
            "TIME_TYPE" to "'TDB'"
        )
        val query = parameters.entries.joinToString("&") { (key, value) ->
            "${encode(key)}=${encode(value)}"
        }
        return "https://ssd.jpl.nasa.gov/api/horizons.api?$query"
    }

    private fun encode(value: String): String =
        URLEncoder.encode(value, Charsets.UTF_8.name()).replace("+", "%20")
}

/** Network access is explicit and must run off the UI thread. */
class HorizonsApiClient(
    private val connectTimeoutMs: Int = 15_000,
    private val readTimeoutMs: Int = 30_000
) {
    fun fetch(request: HorizonsVectorRequest): ImportedEphemeris {
        val url = request.toUrl()
        val connection = URL(url).openConnection() as HttpURLConnection
        connection.requestMethod = "GET"
        connection.connectTimeout = connectTimeoutMs
        connection.readTimeout = readTimeoutMs
        connection.setRequestProperty("Accept", "application/json")
        try {
            val status = connection.responseCode
            val stream = if (status in 200..299) connection.inputStream else connection.errorStream
                ?: throw IllegalStateException("JPL Horizons returned HTTP $status without an error body.")
            val body = stream.bufferedReader(Charsets.UTF_8).use { it.readText() }
            require(status in 200..299) { "JPL Horizons HTTP $status: $body" }
            val json = JSONObject(body)
            val error = json.optString("error")
            require(error.isBlank()) { "JPL Horizons returned an error: $error" }
            val signature = json.getJSONObject("signature")
            require(signature.optString("source") == "NASA/JPL Horizons API") {
                "Unexpected Horizons API signature source."
            }
            val version = signature.optString("version")
            require(version.isNotBlank()) { "Horizons API signature version is missing." }
            return HorizonsVectorParser.parse(
                apiSignatureVersion = version,
                resultText = json.getString("result"),
                targetId = request.targetId,
                centerId = request.centerId,
                sourceUri = url,
                retrievedAtUtc = Instant.now().toString()
            )
        } finally {
            connection.disconnect()
        }
    }
}
