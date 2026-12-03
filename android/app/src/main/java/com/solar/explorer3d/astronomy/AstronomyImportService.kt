package com.solar.explorer3d.astronomy

/** Explicit import facade. Cache reads remain local; network refresh is opt-in. */
class AstronomyImportService(
    private val repository: AstronomyDatasetRepository,
    private val horizonsClient: HorizonsApiClient = HorizonsApiClient()
) {
    fun refreshHorizons(request: HorizonsVectorRequest): ImportedEphemeris {
        val imported = horizonsClient.fetch(request)
        repository.saveEphemeris(imported)
        return imported
    }

    fun importSpiceStateExport(
        manifest: SpiceKernelManifest,
        csv: String,
        datasetId: String,
        targetId: String,
        centerId: String,
        retrievedAtUtc: String,
        sha256ByKernelPath: Map<String, String> = emptyMap()
    ): ImportedEphemeris {
        val imported = SpiceStateVectorCsvParser.parse(
            csv, manifest, datasetId, targetId, centerId, retrievedAtUtc
        )
        repository.saveSpiceManifest(imported.passport, manifest, sha256ByKernelPath)
        repository.saveEphemeris(imported)
        return imported
    }

    fun importPds4Label(
        xmlLabel: String,
        datasetId: String,
        sourceUri: String,
        retrievedAtUtc: String,
        referenceFrame: String,
        timeScale: String,
        sourcePositionUnit: String,
        sourceVelocityUnit: String,
        validFromTdbJd: Double,
        validToTdbJd: Double,
        uncertaintyDescription: String,
        labelSha256: String
    ): Pds4ProductMetadata {
        val product = Pds4LabelParser.parse(xmlLabel)
        val passport = DatasetPassport(
            datasetId = datasetId,
            source = AstronomyDataSource.NASA_PDS,
            sourceUri = sourceUri,
            retrievedAtUtc = retrievedAtUtc,
            referenceFrame = referenceFrame,
            timeScale = timeScale,
            sourcePositionUnit = sourcePositionUnit,
            sourceVelocityUnit = sourceVelocityUnit,
            validFromTdbJd = validFromTdbJd,
            validToTdbJd = validToTdbJd,
            uncertaintyDescription = uncertaintyDescription,
            version = "PDS4 ${product.versionId}; ${product.logicalIdentifier}",
            attribution = product.citation ?: "NASA Planetary Data System product ${product.logicalIdentifier}",
            sha256 = labelSha256
        )
        repository.savePdsProduct(passport, product, labelSha256)
        return product
    }

    fun loadCachedStates(targetId: String, centerId: String, fromTdbJd: Double, toTdbJd: Double) =
        repository.loadCachedStates(targetId, centerId, fromTdbJd, toTdbJd)
}
