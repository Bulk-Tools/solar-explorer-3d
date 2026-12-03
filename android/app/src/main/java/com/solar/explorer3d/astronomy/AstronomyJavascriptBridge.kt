package com.solar.explorer3d.astronomy

import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject

/** Read-only bridge: JavaScript can retrieve cached vectors but cannot mutate the database. */
class AstronomyJavascriptBridge(
    private val repository: AstronomyDatasetRepository,
    private val contract: AstronomyCoordinateContract
) {
    @JavascriptInterface
    fun getSeededEphemerisSnapshot(): String {
        val bodies = JSONArray()
        listOf("10" to "Sun", "399" to "Earth", "301" to "Moon", "1;" to "Ceres").forEach { (targetId, name) ->
            val state = repository.loadCachedStates(
                targetId, "0", contract.starterEpochTdbJd, contract.starterEpochTdbJd
            ).firstOrNull() ?: return@forEach
            bodies.put(
                JSONObject().put("targetId", state.targetId).put("name", name)
                    .put("xM", state.xM).put("yM", state.yM).put("zM", state.zM)
                    .put("vxMps", state.vxMps).put("vyMps", state.vyMps).put("vzMps", state.vzMps)
            )
        }
        return JSONObject()
            .put("referenceFrame", contract.referenceFrame).put("timeScale", contract.timeScale)
            .put("positionUnit", contract.positionUnit).put("velocityUnit", contract.velocityUnit)
            .put("epochTdbJd", contract.starterEpochTdbJd).put("origin", "0").put("bodies", bodies)
            .toString()
    }
}
