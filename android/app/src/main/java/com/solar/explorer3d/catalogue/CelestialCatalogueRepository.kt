package com.solar.explorer3d.catalogue

import android.content.ContentValues
import com.solar.explorer3d.data.SolarExplorerDatabase

class CelestialCatalogueRepository(private val database: SolarExplorerDatabase) {

    fun seedIfEmpty(): Int {
        val db = database.writableDatabase
        val count = db.rawQuery("SELECT COUNT(*) FROM celestial_bodies", null).use {
            if (it.moveToFirst()) it.getInt(0) else 0
        }
        if (count > 0) return 0
        CelestialCatalogueSeed.validateAll()
        db.beginTransaction()
        try {
            CelestialCatalogueSeed.records.forEach { record ->
                db.insertOrThrow("celestial_bodies", null, record.toContentValues())
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
        return CelestialCatalogueSeed.records.size
    }

    fun getAll(): List<CelestialBodyRecord> = query("SELECT * FROM celestial_bodies ORDER BY body_type, name", null)

    fun getByType(type: CelestialBodyType): List<CelestialBodyRecord> =
        query("SELECT * FROM celestial_bodies WHERE body_type = ? ORDER BY name", arrayOf(type.name))

    fun getById(id: String): CelestialBodyRecord? =
        query("SELECT * FROM celestial_bodies WHERE id = ? LIMIT 1", arrayOf(id)).firstOrNull()

    fun getChildren(parentId: String): List<CelestialBodyRecord> =
        query("SELECT * FROM celestial_bodies WHERE parent_body_id = ? ORDER BY body_type, name", arrayOf(parentId))

    fun getGravitySources(): List<CelestialBodyRecord> =
        query("SELECT * FROM celestial_bodies WHERE gravity_enabled = 1 AND gravitational_parameter_m3_s2 > 0 ORDER BY name", null)

    private fun query(sql: String, args: Array<String>?): List<CelestialBodyRecord> {
        val result = mutableListOf<CelestialBodyRecord>()
        database.readableDatabase.rawQuery(sql, args).use { cursor ->
            while (cursor.moveToNext()) result += cursor.toCatalogueRecord()
        }
        return result
    }

    private fun CelestialBodyRecord.toContentValues() = ContentValues().apply {
        put("id", id); put("name", name); put("body_type", bodyType.name)
        put("parent_body_id", parentBodyId); put("secondary_parent_body_id", secondaryParentBodyId)
        put("primary_body_id", primaryBodyId); put("lagrange_index", lagrangeIndex)
        put("dynamical_class", dynamicalClass)
        put("gravitational_parameter_m3_s2", gravitationalParameterM3S2)
        put("gravitational_parameter_sigma_m3_s2", gravitationalParameterSigmaM3S2)
        put("mass_kg", massKg); put("mean_radius_m", meanRadiusM); put("mean_radius_sigma_m", meanRadiusSigmaM)
        put("equatorial_radius_m", equatorialRadiusM); put("polar_radius_m", polarRadiusM)
        put("orbital_semimajor_axis_m", semiMajorAxisM); put("orbital_eccentricity", eccentricity)
        put("orbital_inclination_deg", inclinationDeg); put("orbital_period_s", orbitalPeriodS)
        put("orbital_epoch_tdb_jd", orbitalEpochTdbJd); put("rotation_period_hours", rotationPeriodHours)
        put("activity_description", activityDescription)
        put("has_solid_surface", if (hasSolidSurface) 1 else 0)
        put("gravity_enabled", if (gravityEnabled) 1 else 0)
        put("render_kind", renderKind); put("surface_data_status", surfaceDataStatus)
        put("data_source", passport.source); put("data_version", passport.version)
        put("source_uri", passport.sourceUri); put("secondary_source_uri", passport.secondarySourceUri)
        put("retrieved_date_utc", passport.retrievedDateUtc)
        put("source_reference_frame", passport.referenceFrame); put("source_time_scale", passport.timeScale)
        put("source_units", passport.sourceUnits); put("validity_description", passport.validityDescription)
        put("uncertainty_description", passport.uncertaintyDescription); put("source_version", passport.version)
        put("attribution", passport.attribution); put("source_sha256", passport.sha256)
    }

    private fun android.database.Cursor.toCatalogueRecord(): CelestialBodyRecord {
        fun string(name: String): String? {
            val i = getColumnIndexOrThrow(name)
            return if (isNull(i)) null else getString(i)
        }
        fun double(name: String): Double? {
            val i = getColumnIndexOrThrow(name)
            return if (isNull(i)) null else getDouble(i)
        }
        val passport = CataloguePassport(
            source = string("data_source") ?: "UNKNOWN",
            sourceUri = string("source_uri") ?: "",
            secondarySourceUri = string("secondary_source_uri"),
            retrievedDateUtc = string("retrieved_date_utc") ?: "1970-01-01",
            referenceFrame = string("source_reference_frame") ?: "unknown",
            timeScale = string("source_time_scale") ?: "unknown",
            sourceUnits = string("source_units") ?: "unknown",
            validityDescription = string("validity_description") ?: "unknown",
            uncertaintyDescription = string("uncertainty_description") ?: "unknown",
            version = string("source_version") ?: "unknown",
            attribution = string("attribution") ?: "unknown",
            sha256 = string("source_sha256")
        )
        return CelestialBodyRecord(
            id = getString(getColumnIndexOrThrow("id")),
            name = getString(getColumnIndexOrThrow("name")),
            bodyType = CelestialBodyType.valueOf(getString(getColumnIndexOrThrow("body_type"))),
            parentBodyId = string("parent_body_id"),
            secondaryParentBodyId = string("secondary_parent_body_id"),
            primaryBodyId = string("primary_body_id"),
            lagrangeIndex = double("lagrange_index")?.toInt(),
            dynamicalClass = string("dynamical_class") ?: "unknown",
            gravitationalParameterM3S2 = double("gravitational_parameter_m3_s2"),
            gravitationalParameterSigmaM3S2 = double("gravitational_parameter_sigma_m3_s2"),
            massKg = double("mass_kg"), meanRadiusM = double("mean_radius_m"),
            meanRadiusSigmaM = double("mean_radius_sigma_m"),
            equatorialRadiusM = double("equatorial_radius_m"), polarRadiusM = double("polar_radius_m"),
            semiMajorAxisM = double("orbital_semimajor_axis_m"),
            eccentricity = double("orbital_eccentricity"), inclinationDeg = double("orbital_inclination_deg"),
            orbitalPeriodS = double("orbital_period_s"), orbitalEpochTdbJd = double("orbital_epoch_tdb_jd"),
            rotationPeriodHours = double("rotation_period_hours"),
            activityDescription = string("activity_description"),
            hasSolidSurface = getInt(getColumnIndexOrThrow("has_solid_surface")) != 0,
            gravityEnabled = getInt(getColumnIndexOrThrow("gravity_enabled")) != 0,
            renderKind = string("render_kind") ?: "none",
            surfaceDataStatus = string("surface_data_status") ?: "not recorded",
            passport = passport
        )
    }
}
