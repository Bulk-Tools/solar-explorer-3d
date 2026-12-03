package com.solar.explorer3d.data

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

/**
 * Local metadata database. Large textures and 3D binaries belong in the asset
 * store, never in SQLite blobs.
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
                retrieved_at_utc TEXT NOT NULL,
                reference_frame TEXT NOT NULL,
                time_scale TEXT NOT NULL,
                valid_from_utc TEXT,
                valid_to_utc TEXT,
                units TEXT NOT NULL,
                uncertainty_description TEXT,
                version TEXT NOT NULL
            )
            """.trimIndent()
        )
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

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        // Database migrations must be additive and versioned. Never drop user data.
    }

    companion object {
        const val DATABASE_NAME = "solar_explorer.db"
        const val DATABASE_VERSION = 1
    }
}
