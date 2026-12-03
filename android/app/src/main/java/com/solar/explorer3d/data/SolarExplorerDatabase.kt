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
                id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, body_type TEXT NOT NULL,
                parent_body_id TEXT, secondary_parent_body_id TEXT, primary_body_id TEXT,
                lagrange_index INTEGER, dynamical_class TEXT NOT NULL DEFAULT 'unknown',
                gravitational_parameter_m3_s2 REAL, gravitational_parameter_sigma_m3_s2 REAL,
                mass_kg REAL, mean_radius_m REAL, mean_radius_sigma_m REAL,
                equatorial_radius_m REAL, polar_radius_m REAL, orbital_semimajor_axis_m REAL,
                orbital_eccentricity REAL, orbital_inclination_deg REAL, orbital_period_s REAL,
                orbital_epoch_tdb_jd REAL, rotation_period_hours REAL, activity_description TEXT,
                has_solid_surface INTEGER NOT NULL DEFAULT 0, gravity_enabled INTEGER NOT NULL DEFAULT 0,
                render_kind TEXT NOT NULL DEFAULT 'none', surface_data_status TEXT NOT NULL DEFAULT 'not recorded',
                data_source TEXT, data_version TEXT, source_uri TEXT, secondary_source_uri TEXT,
                retrieved_date_utc TEXT, source_reference_frame TEXT, source_time_scale TEXT,
                source_units TEXT, validity_description TEXT, uncertainty_description TEXT,
                source_version TEXT, attribution TEXT, source_sha256 TEXT,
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
        if (oldVersion < 3) {
            listOf(
                "ALTER TABLE celestial_bodies ADD COLUMN secondary_parent_body_id TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN primary_body_id TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN lagrange_index INTEGER",
                "ALTER TABLE celestial_bodies ADD COLUMN dynamical_class TEXT NOT NULL DEFAULT 'unknown'",
                "ALTER TABLE celestial_bodies ADD COLUMN gravitational_parameter_sigma_m3_s2 REAL",
                "ALTER TABLE celestial_bodies ADD COLUMN mass_kg REAL",
                "ALTER TABLE celestial_bodies ADD COLUMN mean_radius_sigma_m REAL",
                "ALTER TABLE celestial_bodies ADD COLUMN equatorial_radius_m REAL",
                "ALTER TABLE celestial_bodies ADD COLUMN polar_radius_m REAL",
                "ALTER TABLE celestial_bodies ADD COLUMN orbital_semimajor_axis_m REAL",
                "ALTER TABLE celestial_bodies ADD COLUMN orbital_eccentricity REAL",
                "ALTER TABLE celestial_bodies ADD COLUMN orbital_inclination_deg REAL",
                "ALTER TABLE celestial_bodies ADD COLUMN orbital_period_s REAL",
                "ALTER TABLE celestial_bodies ADD COLUMN orbital_epoch_tdb_jd REAL",
                "ALTER TABLE celestial_bodies ADD COLUMN rotation_period_hours REAL",
                "ALTER TABLE celestial_bodies ADD COLUMN activity_description TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN gravity_enabled INTEGER NOT NULL DEFAULT 0",
                "ALTER TABLE celestial_bodies ADD COLUMN render_kind TEXT NOT NULL DEFAULT 'none'",
                "ALTER TABLE celestial_bodies ADD COLUMN surface_data_status TEXT NOT NULL DEFAULT 'not recorded'",
                "ALTER TABLE celestial_bodies ADD COLUMN source_uri TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN secondary_source_uri TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN retrieved_date_utc TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN source_reference_frame TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN source_time_scale TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN source_units TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN validity_description TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN uncertainty_description TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN source_version TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN attribution TEXT",
                "ALTER TABLE celestial_bodies ADD COLUMN source_sha256 TEXT"
            ).forEach(db::execSQL)
        }
    }

    companion object {
        const val DATABASE_NAME = "solar_explorer.db"
        const val DATABASE_VERSION = 3
    }
}
