package com.solar.explorer3d.astronomy

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.solar.explorer3d.catalogue.CelestialCatalogueRepository
import com.solar.explorer3d.data.SolarExplorerDatabase
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class AstronomyDatabaseInstrumentedTest {
    @Test
    fun versionOneDatabaseMigratesAdditivelyToVersionThree() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        context.deleteDatabase(SolarExplorerDatabase.DATABASE_NAME)
        val legacy = context.openOrCreateDatabase(SolarExplorerDatabase.DATABASE_NAME, Context.MODE_PRIVATE, null)
        legacy.execSQL(
            """
            CREATE TABLE celestial_bodies (
              id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, body_type TEXT NOT NULL,
              parent_body_id TEXT, gravitational_parameter_m3_s2 REAL, mean_radius_m REAL,
              has_solid_surface INTEGER NOT NULL DEFAULT 0, data_source TEXT, data_version TEXT
            )
            """.trimIndent()
        )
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
        assertEquals(3, db.version)
        db.rawQuery("SELECT source_uri, attribution FROM ephemeris_datasets WHERE id='legacy'", null).use {
            assertTrue(it.moveToFirst())
            assertEquals("", it.getString(0))
            assertEquals("unknown", it.getString(1))
        }
        db.rawQuery("SELECT name FROM sqlite_master WHERE type='table' AND name='ephemeris_state_vectors'", null).use {
            assertTrue(it.moveToFirst())
        }
        val catalogue = CelestialCatalogueRepository(helper)
        assertTrue(catalogue.seedIfEmpty() > 0)
        assertEquals("Earth", catalogue.getById("399")?.name)
        helper.close()
        context.deleteDatabase(SolarExplorerDatabase.DATABASE_NAME)
    }

 
    @Test
    fun firstRunSeedsVerifiedIcrfTdbHorizonsStatesForAllElevenBodies() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        context.deleteDatabase(SolarExplorerDatabase.DATABASE_NAME)
        val helper = SolarExplorerDatabase(context)
        val contract = AstronomyCoordinateContract.fromAssets(context.assets)
        val repository = AstronomyDatasetRepository(helper)
        assertEquals("ICRF", contract.referenceFrame)
        assertEquals("TDB", contract.timeScale)
        assertEquals(2451544.5, contract.starterEpochTdbJd, 0.0)
        assertEquals(11, AstronomyStarterEphemerisSeed.seedIfMissing(repository, contract))
        assertEquals(0, AstronomyStarterEphemerisSeed.seedIfMissing(repository, contract))

        val expectedTargets = listOf(
            "10", "199", "299", "399", "499", "599",
            "699", "799", "899", "301", "1;"
        )
        for (target in expectedTargets) {
            val states = repository.loadCachedStates(
                target, "0", contract.starterEpochTdbJd, contract.starterEpochTdbJd
            )
            assertEquals("Expected exactly one cached state for target $target", 1, states.size)
            val state = states.single()
            assertEquals("ICRF", state.referenceFrame)
            assertEquals(2451544.5, state.epochTdbJd, 0.0)
        }

        val ceres = repository.loadCachedStates(
            "1;", "0", contract.starterEpochTdbJd, contract.starterEpochTdbJd
        ).single()
        assertEquals(-3.567415782840579E11, ceres.xM, 1e-3)
        assertEquals(-6_233.327664979062, ceres.vxMps, 1e-9)
        assertTrue((ceres.sigmaXM ?: 0.0) > 0.0)
        helper.close()
        context.deleteDatabase(SolarExplorerDatabase.DATABASE_NAME)
    }

    @Test
    fun spiceManifestAndCachedStatesShareOnePassportWithoutCascadeDeletion() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        context.deleteDatabase(SolarExplorerDatabase.DATABASE_NAME)
        val helper = SolarExplorerDatabase(context)
        val repository = AstronomyDatasetRepository(helper)
        val manifest = SpiceKernelManifest(
            "https://naif.jpl.nasa.gov/pub/naif/generic_kernels/meta.tm",
            "2026-12-03T12:00:00Z", "NAIF generic kernels", "J2000", "TDB",
            2451545.0, 2451546.0, "NASA/JPL NAIF",
            listOf(SpiceKernelEntry("de440.bsp", "SPK"))
        )
        val imported = SpiceStateVectorCsvParser.parse(
            "ET_SECONDS,X_KM,Y_KM,Z_KM,VX_KM_S,VY_KM_S,VZ_KM_S\n0,1,2,3,4,5,6\n",
            manifest, "spice-shared", "399", "0", "2026-12-03T12:00:00Z"
        )
        repository.saveSpiceManifest(imported.passport, manifest, mapOf("de440.bsp" to "a".repeat(64)))
        repository.saveEphemeris(imported)
        assertTrue(repository.hasCachedCoverage("399", "0", 2451545.0))
        helper.readableDatabase.rawQuery(
            "SELECT COUNT(*) FROM spice_kernel_files WHERE dataset_id='spice-shared'", null
        ).use { assertTrue(it.moveToFirst() && it.getInt(0) == 1) }
        helper.close()
        context.deleteDatabase(SolarExplorerDatabase.DATABASE_NAME)
    }

    @Test
    fun pds4ProductPassportAndLabelMetadataPersistTogether() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        context.deleteDatabase(SolarExplorerDatabase.DATABASE_NAME)
        val helper = SolarExplorerDatabase(context)
        val repository = AstronomyDatasetRepository(helper)
        val metadata = Pds4ProductMetadata(
            "urn:nasa:pds:test:product:1", "1.0", "2026-01-01",
            "Test PDS4 Product", "NASA Planetary Data System", "test.img", 128L, null
        )
        val passport = DatasetPassport(
            "pds4-test", AstronomyDataSource.NASA_PDS,
            "https://pds.nasa.gov/test/label.xml", "2026-12-03T12:00:00Z",
            "label-defined", "TDB", "not applicable", "not applicable",
            2451545.0, 2451545.0, "No ephemeris covariance applies to this PDS image product.",
            "PDS4 1.0; urn:nasa:pds:test:product:1", "NASA Planetary Data System"
        )
        repository.savePdsProduct(passport, metadata, "b".repeat(64))
        helper.readableDatabase.rawQuery(
            "SELECT logical_identifier, label_sha256 FROM pds_products WHERE dataset_id='pds4-test'", null
        ).use {
            assertTrue(it.moveToFirst())
            assertEquals(metadata.logicalIdentifier, it.getString(0))
            assertEquals("b".repeat(64), it.getString(1))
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
