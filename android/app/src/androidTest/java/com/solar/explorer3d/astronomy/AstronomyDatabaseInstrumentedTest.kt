package com.solar.explorer3d.astronomy

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.solar.explorer3d.data.SolarExplorerDatabase
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class AstronomyDatabaseInstrumentedTest {
    @Test
    fun versionOneDatabaseMigratesAdditivelyToVersionTwo() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        context.deleteDatabase(SolarExplorerDatabase.DATABASE_NAME)
        val legacy = context.openOrCreateDatabase(SolarExplorerDatabase.DATABASE_NAME, Context.MODE_PRIVATE, null)
        legacy.execSQL(
            """
            CREATE TABLE ephemeris_datasets (
              id TEXT PRIMARY KEY NOT NULL, source TEXT NOT NULL, retrieved_at_utc TEXT NOT NULL,
              reference_frame TEXT NOT NULL, time_scale TEXT NOT NULL, valid_from_utc TEXT,
              valid_to_utc TEXT, units TEXT NOT NULL, uncertainty_description TEXT, version TEXT NOT NULL
            )
            """.trimIndent()
        )
        legacy.execSQL(
            "INSERT INTO ephemeris_datasets VALUES ('legacy','JPL_HORIZONS','2026-01-01T00:00:00Z','ICRF','TDB',NULL,NULL,'km','unknown','old')"
        )
        legacy.version = 1
        legacy.close()

        val helper = SolarExplorerDatabase(context)
        val db = helper.writableDatabase
        assertEquals(2, db.version)
        db.rawQuery("SELECT source_uri, attribution FROM ephemeris_datasets WHERE id='legacy'", null).use {
            assertTrue(it.moveToFirst())
            assertEquals("", it.getString(0))
            assertEquals("unknown", it.getString(1))
        }
        db.rawQuery("SELECT name FROM sqlite_master WHERE type='table' AND name='ephemeris_state_vectors'", null).use {
            assertTrue(it.moveToFirst())
        }
        helper.close()
        context.deleteDatabase(SolarExplorerDatabase.DATABASE_NAME)
    }

    @Test
    fun ephemerisIsPersistedAndReadableWithoutNetwork() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        context.deleteDatabase(SolarExplorerDatabase.DATABASE_NAME)
        val helper = SolarExplorerDatabase(context)
        val repository = AstronomyDatasetRepository(helper)
        val passport = DatasetPassport(
            "offline-cache-test", AstronomyDataSource.JPL_HORIZONS,
            "https://ssd.jpl.nasa.gov/api/horizons.api?fixture=test",
            "2026-12-03T12:00:00Z", "ICRF", "TDB", "km", "km/s",
            2451544.5, 2451544.5, "No formal uncertainty supplied by source.",
            "Horizons API 1.2; DE441", "NASA/JPL Solar System Dynamics Group"
        )
        val state = EphemerisStateVector(
            "399", "0", 2451544.5, "ICRF",
            1.0, 2.0, 3.0, 4.0, 5.0, 6.0
        )
        repository.saveEphemeris(ImportedEphemeris(passport, listOf(state), "Earth", "SSB"))
        assertTrue(repository.hasCachedCoverage("399", "0", 2451544.5))
        val cached = repository.loadCachedStates("399", "0", 2451544.5, 2451544.5).single()
        assertEquals(1.0, cached.xM, 0.0)
        assertEquals(6.0, cached.vzMps, 0.0)
        helper.close()
        context.deleteDatabase(SolarExplorerDatabase.DATABASE_NAME)
    }
}
