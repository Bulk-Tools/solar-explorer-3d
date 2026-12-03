package com.solar.explorer3d.astronomy

import org.xml.sax.InputSource
import java.io.StringReader
import javax.xml.XMLConstants
import javax.xml.parsers.DocumentBuilderFactory

/**
 * Extracts core identity/citation/file fields from a PDS4 XML label.
 * This is not a replacement for the official PDS4 schema/Schematron validator.
 */
object Pds4LabelParser {
    fun parse(xmlLabel: String): Pds4ProductMetadata {
        require(xmlLabel.isNotBlank()) { "PDS4 label is empty." }
        val factory = DocumentBuilderFactory.newInstance().apply {
            isNamespaceAware = true
            setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true)
            setFeature("http://apache.org/xml/features/disallow-doctype-decl", true)
            setFeature("http://xml.org/sax/features/external-general-entities", false)
            setFeature("http://xml.org/sax/features/external-parameter-entities", false)
            isXIncludeAware = false
            isExpandEntityReferences = false
        }
        val document = factory.newDocumentBuilder().parse(InputSource(StringReader(xmlLabel)))
        val root = document.documentElement
        require(root.localName?.startsWith("Product_") == true || root.nodeName.startsWith("Product_")) {
            "PDS4 label root must be a Product_* class."
        }
        fun text(localName: String): String? {
            val nodes = document.getElementsByTagNameNS("*", localName)
            if (nodes.length == 0) return null
            return nodes.item(0)?.textContent?.trim()?.takeIf { it.isNotEmpty() }
        }
        val lid = text("logical_identifier")
            ?: throw IllegalArgumentException("PDS4 label is missing logical_identifier.")
        val version = text("version_id")
            ?: throw IllegalArgumentException("PDS4 label is missing version_id.")
        val modified = text("modification_date")
            ?: throw IllegalArgumentException("PDS4 label is missing modification_date.")
        return Pds4ProductMetadata(
            logicalIdentifier = lid,
            versionId = version,
            modificationDate = modified,
            title = text("title"),
            citation = text("citation_description") ?: text("author_list"),
            fileName = text("file_name"),
            fileSizeBytes = text("file_size")?.toLongOrNull(),
            md5Checksum = text("md5_checksum")
        )
    }
}
