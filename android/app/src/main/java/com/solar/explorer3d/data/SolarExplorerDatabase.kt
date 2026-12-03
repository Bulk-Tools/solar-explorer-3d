package com.solar.explorer3d.data

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

/**
 * Local metadata database. Large textures and 3D binaries belong in the asset
 * store, never in SQLite blobs. Migrations are additive and preserve user data.
 */
class SolarExplorerDatabase(context: Context) :
    SQLiteOpenHelper(context, DATABASE_NAME, null, DATABASE_VERSION) {

    override fun onConfigure(db: SQLiteDatabase) {
        super.onConfigure(db)
        db.setForeignKeyConstraintsEnabled(true)
    }

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE celestial_bodies (
                id TEXT PRIMARY KEY NOT NULL,
                name TEXT NOT NULL,
                body_type TEXT NOT NULL,
                parent_body_id TEXT,
                gravitational_parameter_m3_s2 REAL,
                mean_radius_m REAL,
                has_solid_surface INTEGER NOT NULL DEFAULT 0,
                data_source TEXT,
                data_version TEXT,
                FOREIGN KEY(parent_body_id) REFERENCES celestial_bodies(id)
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE ephemeris_datasets (
                id TEXT PRIMARY KEY NOT NULL,
                source TEXT NOT NULL,
                source_uri TEXT NOT NULL,
                retrieved_at_utc TEXT NOT NULL,
                reference_frame TEXT NOT NULL,
                time_scale TEXT NOT NULL,
                valid_from_utc TEXT,
                valid_to_utc TEXT,
                valid_from_tdb_jd REAL NOT NULL,
                valid_to_tdb_jd REAL NOT NULL,
                units TEXT NOT NULL,
                source_position_unit TEXT NOT NULL,
                source_velocity_unit TEXT NOT NULL,
                uncertainty_description TEXT NOT NULL,
                version TEXT NOT NULL,
                attribution TEXT NOT NULL,
                sha256 TEXT,
                dataset_kind TEXT NOT NULL DEFAULT 'EPHEMERIS'
            )
            """.trimIndent()
        )
        createAstronomyTables(db)
        db.execSQL(
            """
            CREATE TABLE spacecraft_configurations (
                id TEXT PRIMARY KEY NOT NULL,
                display_name TEXT NOT NULL,
                configuration_type TEXT NOT NULL,
                is_fictional INTEGER NOT NULL DEFAULT 0,
                dry_mass_kg REAL NOT NULL,
                fuel_capacity_kg REAL NOT NULL,
                max_thrust_n REAL NOT NULL,
                specific_impulse_s REAL NOT NULL
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE missions (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT NOT NULL,
                state_json TEXT NOT NULL,
                updated_at_utc TEXT NOT NULL
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE local_assets (
                id TEXT PRIMARY KEY NOT NULL,
                asset_type TEXT NOT NULL,
                relative_path TEXT NOT NULL,
                sha256 TEXT,
                byte_size INTEGER NOT NULL DEFAULT 0,
                source TEXT,
                downloaded_at_utc TEXT
            )
            """.trimIndent()
        )
        db.execSQL("CREATE INDEX idx_celestial_parent ON celestial_bodies(parent_body_id)")
        db.execSQL("CREATE INDEX idx_asset_type ON local_assets(asset_type)")
    }

    private fun createAstronomyTables(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS ephemeris_state_vectors (
                dataset_id TEXT NOT NULL,
                target_id TEXT NOT NULL,
                center_id TEXT NOT NULL,
                epoch_tdb_jd REAL NOT NULL,
                reference_frame TEXT NOT NULL,
                x_m REAL NOT NULL, y_m REAL NOT NULL, z_m REAL NOT NULL,
                vx_mps REAL NOT NULL, vy_mps REAL NOT NULL, vz_mps REAL NOT NULL,
                sigma_x_m REAL, sigma_y_m REAL, sigma_z_m REAL,
                sigma_vx_mps REAL, sigma_vy_mps REAL, sigma_vz_mps REAL,
                PRIMARY KEY(dataset_id, target_id, center_id, epoch_tdb_jd),
                FOREIGN KEY(dataset_id) REFERENCES ephemeris_datasets(id) ON DELETE CASCADE
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS spice_kernel_files (
                id TEXT PRIMARY KEY NOT NULL,
                dataset_id TEXT NOT NULL,
                relative_path TEXT NOT NULL,
                kernel_type TEXT NOT NULL,
                sha256 TEXT,
                FOREIGN KEY(dataset_id) REFERENCES ephemeris_datasets(id) ON DELETE CASCADE
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS pds_products (
                dataset_id TEXT PRIMARY KEY NOT NULL,
                logical_identifier TEXT NOT NULL,
                version_id TEXT NOT NULL,
                modification_date TEXT NOT NULL,
                title TEXT,
                citation TEXT,
                source_uri TEXT NOT NULL,
                label_sha256 TEXT NOT NULL,
                data_file_name TEXT,
                data_file_size_bytes INTEGER,
                data_file_md5 TEXT,
                FOREIGN KEY(dataset_id) REFERENCES ephemeris_datasets(id) ON DELETE CASCADE
            )
            """.trimIndent()
        )
        db.execSQL("CREATE INDEX IF NOT EXISTS idx_ephemeris_target_epoch ON ephemeris_state_vectors(target_id, center_id, epoch_tdb_jd)")
        db.execSQL("CREATE INDEX IF NOT EXISTS idx_spice_dataset ON spice_kernel_files(dataset_id)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        if (oldVersion < 2) {
            db.execSQL("ALTER TABLE ephemeris_datasets ADD COLUMN source_uri TEXT NOT NULL DEFAULT ''")
            db.execSQL("ALTER TABLE ephemeris_datasets ADD COLUMN valid_from_tdb_jd REAL NOT NULL DEFAULT 0")
            db.execSQL("ALTER TABLE ephemeris_datasets ADD COLUMN valid_to_tdb_jd REAL NOT NULL DEFAULT 0")
            db.execSQL("ALTER TABLE ephemeris_datasets ADD COLUMN source_position_unit TEXT NOT NULL DEFAULT 'unknown'")
            db.execSQL("ALTER TABLE ephemeris_datasets ADD COLUMN source_velocity_unit TEXT NOT NULL DEFAULT 'unknown'")
            db.execSQL("ALTER TABLE ephemeris_datasets ADD COLUMN attribution TEXT NOT NULL DEFAULT 'unknown'")
            db.execSQL("ALTER TABLE ephemeris_datasets ADD COLUMN sha256 TEXT")
            db.execSQL("ALTER TABLE ephemeris_datasets ADD COLUMN dataset_kind TEXT NOT NULL DEFAULT 'EPHEMERIS'")
            createAstronomyTables(db)
        }
    }

    companion object {
        const val DATABASE_NAME = "solar_explorer.db"
        const val DATABASE_VERSION = 2
    }
}
