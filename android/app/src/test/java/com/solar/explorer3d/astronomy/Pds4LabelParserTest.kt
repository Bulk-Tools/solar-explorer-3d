package com.solar.explorer3d.astronomy

import org.junit.Assert.assertEquals
import org.junit.Test

class Pds4LabelParserTest {
    @Test
    fun extractsPds4ProductIdentityCitationAndFileMetadata() {
        val xml = """
            <?xml version="1.0" encoding="UTF-8"?>
            <Product_Observational xmlns="http://pds.nasa.gov/pds4/pds/v1">
              <Identification_Area>
                <logical_identifier>urn:nasa:pds:example:document:1</logical_identifier>
                <version_id>1.0</version_id>
                <modification_date>2026-01-15</modification_date>
              </Identification_Area>
              <Citation_Information>
                <author_list>NASA Planetary Data System</author_list>
                <title>Example Mars Image Product</title>
              </Citation_Information>
              <File_Area_Observational>
                <File>
                  <file_name>mars-image.img</file_name>
                  <file_size>2048</file_size>
                  <md5_checksum>0123456789abcdef0123456789abcdef</md5_checksum>
                </File>
              </File_Area_Observational>
            </Product_Observational>
        """.trimIndent()
        val product = Pds4LabelParser.parse(xml)
        assertEquals("urn:nasa:pds:example:document:1", product.logicalIdentifier)
        assertEquals("1.0", product.versionId)
        assertEquals("NASA Planetary Data System", product.citation)
        assertEquals("mars-image.img", product.fileName)
        assertEquals(2048L, product.fileSizeBytes)
    }
}
