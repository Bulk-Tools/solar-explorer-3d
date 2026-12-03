package com.solar.explorer3d.astronomy

import android.content.ContentValues
import android.database.sqlite.SQLiteDatabase
import com.solar.explorer3d.data.SolarExplorerDatabase

/** Cache-first astronomy repository. Reads are local-only; refreshes are explicit. */
class AstronomyDatasetRepository(private val database: SolarExplorerDatabase) {

    fun saveEphemeris(imported: ImportedEphemeris) {
        imported.validate()
        val db = database.writableDatabase
        db.beginTransaction()
        try {
            insertPassport(db, imported.passport, "EPHEMERIS")
            db.delete("ephemeris_state_vectors", "dataset_id = ?", arrayOf(imported.passport.datasetId))
            imported.states.forEach { state ->
                val values = ContentValues().apply {
                    put("dataset_id", imported.passport.datasetId)
                    put("target_id", state.targetId)
                    put("center_id", state.centerId)
                    put("epoch_tdb_jd", state.epochTdbJd)
                    put("reference_frame", state.referenceFrame)
                    put("x_m", state.xM); put("y_m", state.yM); put("z_m", state.zM)
                    put("vx_mps", state.vxMps); put("vy_mps", state.vyMps); put("vz_mps", state.vzMps)
                    putNullable("sigma_x_m", state.sigmaXM); putNullable("sigma_y_m", state.sigmaYM)
                    putNullable("sigma_z_m", state.sigmaZM); putNullable("sigma_vx_mps", state.sigmaVxMps)
                    putNullable("sigma_vy_mps", state.sigmaVyMps); putNullable("sigma_vz_mps", state.sigmaVzMps)
                }
                db.insertOrThrow("ephemeris_state_vectors", null, values)
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun saveSpiceManifest(
        passport: DatasetPassport,
        manifest: SpiceKernelManifest,
        sha256ByPath: Map<String, String> = emptyMap()
    ) {
        require(passport.source == AstronomyDataSource.NAIF_SPICE)
        passport.validate()
        val db = database.writableDatabase
        db.beginTransaction()
        try {
            insertPassport(db, passport, "SPICE_KERNEL_SET")
            db.delete("spice_kernel_files", "dataset_id = ?", arrayOf(passport.datasetId))
            manifest.kernels.forEachIndexed { index, kernel ->
                val hash = sha256ByPath[kernel.relativePath]
                require(hash == null || hash.matches(Regex("^[0-9a-fA-F]{64}$")))
                val values = ContentValues().apply {
                    put("id", "${passport.datasetId}-$index")
                    put("dataset_id", passport.datasetId)
                    put("relative_path", kernel.relativePath)
                    put("kernel_type", kernel.kernelType)
                    put("sha256", hash)
                }
                db.insertOrThrow("spice_kernel_files", null, values)
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun savePdsProduct(passport: DatasetPassport, product: Pds4ProductMetadata, labelSha256: String) {
        require(passport.source == AstronomyDataSource.NASA_PDS)
        passport.validate()
        require(labelSha256.matches(Regex("^[0-9a-fA-F]{64}$")))
        val db = database.writableDatabase
        db.beginTransaction()
        try {
            insertPassport(db, passport, "PDS4_PRODUCT")
            val values = ContentValues().apply {
                put("dataset_id", passport.datasetId)
                put("logical_identifier", product.logicalIdentifier)
                put("version_id", product.versionId)
                put("modification_date", product.modificationDate)
                put("title", product.title)
                put("citation", product.citation)
                put("source_uri", passport.sourceUri)
                put("label_sha256", labelSha256)
                put("data_file_name", product.fileName)
                put("data_file_size_bytes", product.fileSizeBytes)
                put("data_file_md5", product.md5Checksum)
            }
            db.insertWithOnConflict("pds_products", null, values, SQLiteDatabase.CONFLICT_REPLACE)
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun loadCachedStates(
        targetId: String,
        centerId: String,
        fromTdbJd: Double,
        toTdbJd: Double
    ): List<EphemerisStateVector> {
        require(fromTdbJd.isFinite() && toTdbJd.isFinite() && fromTdbJd <= toTdbJd)
        val result = mutableListOf<EphemerisStateVector>()
        database.readableDatabase.rawQuery(
            """
            SELECT s.target_id, s.center_id, s.epoch_tdb_jd, s.reference_frame,
                   s.x_m, s.y_m, s.z_m, s.vx_mps, s.vy_mps, s.vz_mps,
                   s.sigma_x_m, s.sigma_y_m, s.sigma_z_m,
                   s.sigma_vx_mps, s.sigma_vy_mps, s.sigma_vz_mps
            FROM ephemeris_state_vectors s
            JOIN ephemeris_datasets d ON d.id = s.dataset_id
            WHERE s.target_id = ? AND s.center_id = ?
              AND s.epoch_tdb_jd BETWEEN ? AND ?
            ORDER BY s.epoch_tdb_jd ASC, d.retrieved_at_utc DESC
            """.trimIndent(),
            arrayOf(targetId, centerId, fromTdbJd.toString(), toTdbJd.toString())
        ).use { cursor ->
            while (cursor.moveToNext()) {
                fun optional(column: Int): Double? =
                    if (cursor.isNull(column)) null else cursor.getDouble(column)
                result += EphemerisStateVector(
                    targetId = cursor.getString(0), centerId = cursor.getString(1),
                    epochTdbJd = cursor.getDouble(2), referenceFrame = cursor.getString(3),
                    xM = cursor.getDouble(4), yM = cursor.getDouble(5), zM = cursor.getDouble(6),
                    vxMps = cursor.getDouble(7), vyMps = cursor.getDouble(8), vzMps = cursor.getDouble(9),
                    sigmaXM = optional(10), sigmaYM = optional(11), sigmaZM = optional(12),
                    sigmaVxMps = optional(13), sigmaVyMps = optional(14), sigmaVzMps = optional(15)
                )
            }
        }
        return result
    }

    fun hasCachedCoverage(targetId: String, centerId: String, epochTdbJd: Double): Boolean {
        if (!epochTdbJd.isFinite()) return false
        database.readableDatabase.rawQuery(
            "SELECT 1 FROM ephemeris_state_vectors WHERE target_id = ? AND center_id = ? AND epoch_tdb_jd = ? LIMIT 1",
            arrayOf(targetId, centerId, epochTdbJd.toString())
        ).use { return it.moveToFirst() }
    }

    private fun insertPassport(db: SQLiteDatabase, passport: DatasetPassport, kind: String) {
        val values = ContentValues().apply {
            put("id", passport.datasetId)
            put("source", passport.source.databaseValue)
            put("source_uri", passport.sourceUri)
            put("retrieved_at_utc", passport.retrievedAtUtc)
            put("reference_frame", passport.referenceFrame)
            put("time_scale", passport.timeScale)
            put("source_position_unit", passport.sourcePositionUnit)
            put("source_velocity_unit", passport.sourceVelocityUnit)
            put("units", "stored position=m; stored velocity=m/s")
            put("valid_from_tdb_jd", passport.validFromTdbJd)
            put("valid_to_tdb_jd", passport.validToTdbJd)
            put("uncertainty_description", passport.uncertaintyDescription)
            put("version", passport.version)
            put("attribution", passport.attribution)
            put("sha256", passport.sha256)
            put("dataset_kind", kind)
        }
        val updated = db.update("ephemeris_datasets", values, "id = ?", arrayOf(passport.datasetId))
        if (updated == 0) db.insertOrThrow("ephemeris_datasets", null, values)
    }

    private fun ContentValues.putNullable(key: String, value: Double?) {
        if (value == null) putNull(key) else put(key, value)
    }
}
