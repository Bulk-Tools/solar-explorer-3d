package com.solar.explorer3d.astronomy

import android.webkit.JavascriptInterface
import com.solar.explorer3d.catalogue.CelestialCatalogueRepository
import org.json.JSONArray
import org.json.JSONObject

/** Read-only bridge: JavaScript can retrieve cached vectors but cannot mutate the database. */
class AstronomyJavascriptBridge(
    private val repository: AstronomyDatasetRepository,
    private val contract: AstronomyCoordinateContract,
    private val catalogue: CelestialCatalogueRepository
) {
    @JavascriptInterface
    fun getSeededEphemerisSnapshot(): String {
        val bodies = JSONArray()
        val targets = listOf(
            Triple("10", "10", "Sun"), Triple("199", "199", "Mercury"),
            Triple("299", "299", "Venus"), Triple("399", "399", "Earth"),
            Triple("499", "499", "Mars"), Triple("599", "599", "Jupiter"),
            Triple("699", "699", "Saturn"), Triple("799", "799", "Uranus"),
            Triple("899", "899", "Neptune"), Triple("301", "301", "Moon"),
            Triple("1;", "20000001", "Ceres")
        )
        targets.forEach { (targetId, catalogueId, name) ->
            val state = repository.loadCachedStates(
                targetId, "0", contract.starterEpochTdbJd, contract.starterEpochTdbJd
            ).firstOrNull() ?: return@forEach
            val body = catalogue.getById(catalogueId)
            val item = JSONObject().put("targetId", state.targetId).put("name", name)
                .put("xM", state.xM).put("yM", state.yM).put("zM", state.zM)
                .put("vxMps", state.vxMps).put("vyMps", state.vyMps).put("vzMps", state.vzMps)
            body?.gravitationalParameterM3S2?.let { item.put("gravitationalParameterM3PerS2", it) }
            body?.semiMajorAxisM?.let { item.put("semiMajorAxisM", it) }
            body?.parentBodyId?.let { item.put("parentId", it) }
            bodies.put(item)
        }
        return JSONObject()
            .put("referenceFrame", contract.referenceFrame).put("timeScale", contract.timeScale)
            .put("positionUnit", contract.positionUnit).put("velocityUnit", contract.velocityUnit)
            .put("epochTdbJd", contract.starterEpochTdbJd).put("origin", "0").put("bodies", bodies)
            .toString()
    }
}
