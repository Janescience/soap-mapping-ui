# Java Backend Implementation Guide

## Overview
This guide provides a complete Java implementation for dynamically mapping JSON data to SOAP XML using the mapping configuration saved from the SOAP Mapping UI.

**Key Benefits:**
- ✅ No WSDL recompilation needed when schema changes
- ✅ Configuration-driven approach (no hardcoded logic)
- ✅ Automatic structure updates via UI sync
- ✅ Support for dynamic fields and transformations
- ✅ Support for default values (fields can have static values without source mapping)

## Maven Dependencies

Add these dependencies to your `pom.xml`:

```xml
<dependencies>
    <!-- JSON Processing -->
    <dependency>
        <groupId>com.fasterxml.jackson.core</groupId>
        <artifactId>jackson-databind</artifactId>
        <version>2.15.2</version>
    </dependency>

    <!-- XML Processing -->
    <dependency>
        <groupId>javax.xml.parsers</groupId>
        <artifactId>jaxp-api</artifactId>
        <version>1.4.5</version>
    </dependency>

    <!-- SOAP Client (Apache CXF) -->
    <dependency>
        <groupId>org.apache.cxf</groupId>
        <artifactId>cxf-rt-frontend-jaxws</artifactId>
        <version>3.5.5</version>
    </dependency>

    <dependency>
        <groupId>org.apache.cxf</groupId>
        <artifactId>cxf-rt-transports-http</artifactId>
        <version>3.5.5</version>
    </dependency>
</dependencies>
```

## 1. Model Classes

### MappingConfig.java
```java
package com.example.soap.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public class MappingConfig {
    private String product;
    private String wsdlUrl;
    private Object sourceData;
    private List<StructureField> structure;
    private List<Mapping> mapping;
    private SoapAuth soapAuth;

    // Getters and Setters
    public String getProduct() { return product; }
    public void setProduct(String product) { this.product = product; }

    public String getWsdlUrl() { return wsdlUrl; }
    public void setWsdlUrl(String wsdlUrl) { this.wsdlUrl = wsdlUrl; }

    public Object getSourceData() { return sourceData; }
    public void setSourceData(Object sourceData) { this.sourceData = sourceData; }

    public List<StructureField> getStructure() { return structure; }
    public void setStructure(List<StructureField> structure) { this.structure = structure; }

    public List<Mapping> getMapping() { return mapping; }
    public void setMapping(List<Mapping> mapping) { this.mapping = mapping; }

    public SoapAuth getSoapAuth() { return soapAuth; }
    public void setSoapAuth(SoapAuth soapAuth) { this.soapAuth = soapAuth; }

    // Inner class for SOAP Authentication
    public static class SoapAuth {
        private String userId;
        private String userPassword;

        public String getUserId() { return userId; }
        public void setUserId(String userId) { this.userId = userId; }

        public String getUserPassword() { return userPassword; }
        public void setUserPassword(String userPassword) { this.userPassword = userPassword; }
    }
}
```

### StructureField.java
```java
package com.example.soap.model;

public class StructureField {
    private String path;
    private String type;
    private String name;
    private String parent;

    // Getters and Setters
    public String getPath() { return path; }
    public void setPath(String path) { this.path = path; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getParent() { return parent; }
    public void setParent(String parent) { this.parent = parent; }
}
```

### Mapping.java
```java
package com.example.soap.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public class Mapping {
    private List<String> source;
    private String destination;

    @JsonProperty("function")
    private String functionExpr;

    private String defaultValue;

    private Condition condition;

    // Inner class for condition
    public static class Condition {
        private String field;
        private String equals;

        public String getField() { return field; }
        public void setField(String field) { this.field = field; }

        public String getEquals() { return equals; }
        public void setEquals(String equals) { this.equals = equals; }
    }

    // Getters and Setters
    public List<String> getSource() { return source; }
    public void setSource(List<String> source) { this.source = source; }

    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }

    public String getFunctionExpr() { return functionExpr; }
    public void setFunctionExpr(String functionExpr) { this.functionExpr = functionExpr; }

    public String getDefaultValue() { return defaultValue; }
    public void setDefaultValue(String defaultValue) { this.defaultValue = defaultValue; }

    public Condition getCondition() { return condition; }
    public void setCondition(Condition condition) { this.condition = condition; }
}
```

### Default Value Usage

The `defaultValue` field allows you to set a static value for a destination field without requiring a source mapping. This is useful for:
- Constant values that don't change (e.g., `<ACTION>I</ACTION>`)
- Default placeholders (e.g., `<CLTSEX>?</CLTSEX>`)
- Fixed identifiers or codes

**Example mapping with defaultValue:**
```json
{
  "source": [],
  "destination": "POLNBCRTI_REC.S2480.ACTION",
  "defaultValue": "I"
}
```

### Conditional Mapping

The `condition` field allows you to apply mappings **only when a specific condition is met**. This is useful for:
- Processing data based on business rules (e.g., only process payer data if ownerType == "C")
- Conditional field population
- Type-specific mappings

**Format:**
```json
{
  "condition": {
    "field": "JSON_PATH_TO_CHECK",
    "equals": "EXPECTED_VALUE"
  }
}
```

**How It Works:**
1. Before processing the mapping, check if `condition.field` equals `condition.equals`
2. If condition is **met** → process the mapping normally
3. If condition is **not met** → set empty string and skip

**Example: Process payer data only if Owner Type = "C"**
```json
{
  "mapping": [
    {
      "source": ["payer.firstName"],
      "destination": "POLNBCRTI_REC.S2466.LSURNAME",
      "function": "SPLIT_LINE:source:1:60",
      "condition": {
        "field": "payer.ownerType",
        "equals": "C"
      }
    },
    {
      "source": ["payer.firstName"],
      "destination": "POLNBCRTI_REC.S2466.LGIVNAME",
      "function": "SPLIT_LINE:source:2:60",
      "condition": {
        "field": "payer.ownerType",
        "equals": "C"
      }
    },
    {
      "source": ["address.fullAddress"],
      "destination": "POLNBCRTI_REC.S2466.CLTADDR01",
      "function": "SPLIT_LINE:source:1:30",
      "condition": {
        "field": "payer.ownerType",
        "equals": "C"
      }
    }
  ]
}
```

**Java Equivalent:**
```java
// This replaces code like:
if (ObjectUtils.isNotEmpty(payer) && "C".equals(payer.getOwnerType())) {
    String fullName = payer.getFirstName();
    // ... process fullName
    s2466.setLSURNAME(nameLine1);
    s2466.setLGIVNAME(nameLine2);
} else {
    s2466.setLSURNAME("");
    s2466.setLGIVNAME("");
}
```

**Priority order for field values:**
1. **Check condition** (if exists) → if not met, set empty string and skip
2. If source mapping exists and has value → use mapped value
3. If transformation function exists → apply function to source value
4. If no source value but defaultValue exists → use defaultValue
5. If no defaultValue → use type-based default (integer: "0", decimal: "0.00", date: "9999-99-99", string: "")

### Transformation Functions

The system supports various transformation functions for data mapping:

---

## 🎯 Common Use Cases

### Use Case 1: Conditional Processing with Multiple Value Mapping
**Scenario:** Only process payer data if OwnerType == "C"

**Solution:** Use CONDITION_MULTIPLE at the beginning to filter
```json
{
  "source": ["payer.ownerType"],
  "destination": "POLNBCRTI_REC.S2466.OWNER_TYPE",
  "function": "CONDITION_MULTIPLE:source:C:C:SKIP"
}
```

Then map payer fields normally.

### Use Case 2: Split Long Text into Multiple Fixed-Length Fields
**Scenario:** Legacy system requires name split into 2 lines of 60 chars each, and address split into 2 lines of 30 chars each.

**Java Code:**
```java
if (fullName.length() <= 60) {
    nameLine1 = fullName;
} else {
    nameLine1 = fullName.substring(0, 60);
    if (fullName.length() <= 120) {
        nameLine2 = fullName.substring(60);
    } else {
        nameLine2 = fullName.substring(60, 120);
    }
}
```

**Mapping Configuration:**
```json
{
  "mapping": [
    {
      "source": ["payer.firstName"],
      "destination": "POLNBCRTI_REC.S2466.LSURNAME",
      "function": "SPLIT_LINE:source:1:60"
    },
    {
      "source": ["payer.firstName"],
      "destination": "POLNBCRTI_REC.S2466.LGIVNAME",
      "function": "SPLIT_LINE:source:2:60"
    },
    {
      "source": ["address.fullAddress"],
      "destination": "POLNBCRTI_REC.S2466.CLTADDR01",
      "function": "SPLIT_LINE:source:1:30"
    },
    {
      "source": ["address.fullAddress"],
      "destination": "POLNBCRTI_REC.S2466.CLTADDR02",
      "function": "SPLIT_LINE:source:2:30"
    }
  ]
}
```

### Use Case 3: Concatenate Multiple Address Fields with Line Splitting
**Scenario:** Combine PlotNumber, BuildingName, MooNumber, LaneSOI, Road into fullAddress, then split into 30-char lines.

**Solution:** Two-step process
1. First, create fullAddress using CONCAT_NOTEMPTY_SUBSTRING (or use backend to pre-calculate)
2. Then use SPLIT_LINE to split into multiple destination fields

**Mapping Configuration:**
```json
{
  "mapping": [
    // Step 1: Concatenate and get first 30 chars
    {
      "source": [
        "address.plotNumber",
        "address.buildingName",
        "address.mooNumber",
        "address.laneSOI",
        "address.road"
      ],
      "destination": "POLNBCRTI_REC.S2466.CLTADDR01",
      "function": "CONCAT_NOTEMPTY_SUBSTRING:source: :address.plotNumber,address.buildingName,address.mooNumber,address.laneSOI,address.road:0:30"
    },
    // Step 2: Concatenate and get chars 30-60
    {
      "source": [
        "address.plotNumber",
        "address.buildingName",
        "address.mooNumber",
        "address.laneSOI",
        "address.road"
      ],
      "destination": "POLNBCRTI_REC.S2466.CLTADDR02",
      "function": "CONCAT_NOTEMPTY_SUBSTRING:source: :address.plotNumber,address.buildingName,address.mooNumber,address.laneSOI,address.road:30:30"
    }
  ]
}
```

---

#### CONDITION_MULTIPLE - Multiple Value Mapping
Maps multiple input values to different outputs with a default fallback. Perfect for replacing if-else chains.

**Format:** `CONDITION_MULTIPLE:source:VALUE1:RESULT1:VALUE2:RESULT2:...:DEFAULT`

**How It Works:**
- Checks input value against VALUE1, VALUE2, etc. in order
- Returns corresponding RESULT when a match is found
- Returns DEFAULT value if no matches found
- All comparisons are case-sensitive and trimmed

**Examples:**

```json
// Example 1: Gender mapping (MALE→M, FEMALE→F, others→?)
{
  "source": ["insured.gender"],
  "destination": "POLNBCRTI_REC.S2465.CLTSEX",
  "function": "CONDITION_MULTIPLE:source:MALE:M:FEMALE:F:?"
}
// Input: "MALE" → Output: "M"
// Input: "FEMALE" → Output: "F"
// Input: "OTHER" → Output: "?"

// Example 2: Status code mapping
{
  "source": ["policy.status"],
  "destination": "POLNBCRTI_REC.STATUS_CODE",
  "function": "CONDITION_MULTIPLE:source:ACTIVE:A:PENDING:P:CANCELLED:C:UNKNOWN"
}
// Input: "ACTIVE" → Output: "A"
// Input: "PENDING" → Output: "P"
// Input: "CANCELLED" → Output: "C"
// Input: "LAPSED" → Output: "UNKNOWN" (default)

// Example 3: Payment frequency mapping
{
  "source": ["payment.frequency"],
  "destination": "POLNBCRTI_REC.FREQ",
  "function": "CONDITION_MULTIPLE:source:MONTHLY:12:QUARTERLY:4:SEMI-ANNUAL:2:ANNUAL:1:12"
}
// Input: "MONTHLY" → Output: "12"
// Input: "QUARTERLY" → Output: "4"
// Input: "ANNUAL" → Output: "1"
// Input: "" → Output: "12" (default)
```

**Java Equivalent:**
```java
// This function replaces code like:
if ("MALE".equals(insured.getGender().trim())) {
    s2465.setCLTSEX("M");
} else if ("FEMALE".equals(insured.getGender().trim())) {
    s2465.setCLTSEX("F");
} else {
    s2465.setCLTSEX("?");
}
```

**Important Notes:**
- Comparisons use `.trim()` to ignore leading/trailing spaces
- Comparisons are exact match (case-sensitive)
- DEFAULT value is required (last parameter)
- Can handle unlimited number of VALUE:RESULT pairs

#### CONDITION_MULTIPLE_IGNORECASE - Case-Insensitive Multiple Value Mapping
Same as CONDITION_MULTIPLE but comparisons are case-insensitive. Useful when input data may have inconsistent casing.

**Format:** `CONDITION_MULTIPLE_IGNORECASE:source:VALUE1:RESULT1:VALUE2:RESULT2:...:DEFAULT`

**Examples:**

```json
// Example 1: Gender mapping with case-insensitive comparison
{
  "source": ["insured.gender"],
  "destination": "POLNBCRTI_REC.S2465.CLTSEX",
  "function": "CONDITION_MULTIPLE_IGNORECASE:source:male:M:female:F:?"
}
// Input: "MALE" → Output: "M"
// Input: "Male" → Output: "M"
// Input: "male" → Output: "M"
// Input: "FEMALE" → Output: "F"
// Input: "female" → Output: "F"
// Input: "Other" → Output: "?" (default)

// Example 2: Yes/No mapping
{
  "source": ["agreement.accepted"],
  "destination": "POLNBCRTI_REC.ACCEPTED",
  "function": "CONDITION_MULTIPLE_IGNORECASE:source:yes:Y:true:Y:no:N:false:N:N"
}
// Input: "YES" → Output: "Y"
// Input: "Yes" → Output: "Y"
// Input: "TRUE" → Output: "Y"
// Input: "NO" → Output: "N"
// Input: "" → Output: "N" (default)
```

**Key Differences from CONDITION_MULTIPLE:**
- All comparisons use `.toLowerCase()` for both input and check values
- Input: "MALE", "Male", "male" all match check value "male"
- More forgiving of data inconsistencies

#### DATE Format Conversion
Converts date/datetime values from one format to another using SimpleDateFormat patterns.

**Format:** `DATE:source:inputFormat:outputFormat`

**Supported Format Patterns:**
- `YYYY` or `CCYY` - 4-digit year (e.g., 2025)
- `YY` - 2-digit year (e.g., 25)
- `MM` - 2-digit month (01-12)
- `DD` - 2-digit day (01-31)
- `HH` - 24-hour format (00-23)
- `mm` - minutes (00-59)
- `ss` - seconds (00-59)
- `CCYYMMDD` - Compact date format (e.g., 20250611)

**Examples:**

```json
// Example 1: Extract day from date with timestamp
{
  "source": ["eAPPDetails.0.Payment.PayReceiveDate"],
  "destination": "POLNBCRTI_REC.S4014.CCDATE.DD",
  "function": "DATE:source:YYYY-MM-DD HH:mm:ss:DD"
}
// Input: "2025-06-11 17:46:33"
// Output: "11"

// Example 2: Extract month
{
  "source": ["eAPPDetails.0.Payment.PayReceiveDate"],
  "destination": "POLNBCRTI_REC.S4014.CCDATE.MM",
  "function": "DATE:source:YYYY-MM-DD HH:mm:ss:MM"
}
// Input: "2025-06-11 17:46:33"
// Output: "06"

// Example 3: Extract year
{
  "source": ["eAPPDetails.0.Payment.PayReceiveDate"],
  "destination": "POLNBCRTI_REC.S4014.CCDATE.CCYY",
  "function": "DATE:source:YYYY-MM-DD HH:mm:ss:YYYY"
}
// Input: "2025-06-11 17:46:33"
// Output: "2025"

// Example 4: Convert to compact format
{
  "source": ["birthDate"],
  "destination": "POLNBCRTI_REC.S2465.CLTDOB",
  "function": "DATE:source:YYYY-MM-DD:CCYYMMDD"
}
// Input: "1990-05-15"
// Output: "19900515"

// Example 5: Reformat date with different separator
{
  "source": ["effectiveDate"],
  "destination": "POLNBCRTI_REC.S2480.EFFDATE",
  "function": "DATE:source:YYYY-MM-DD:DD/MM/YYYY"
}
// Input: "2025-06-11"
// Output: "11/06/2025"
```

**Important Notes:**
- Input format must match the actual data format including timestamp if present
- If your data has `"2025-06-11 17:46:33"`, use input format `YYYY-MM-DD HH:mm:ss`
- If your data has `"2025-06-11"`, use input format `YYYY-MM-DD`
- Output format can extract any part: DD (day), MM (month), YYYY (year), or combine them
- On parse error, returns the original value unchanged

#### SPLIT_LINE - Split Long Text into Fixed-Length Lines
Splits long text into multiple lines of fixed length. Useful for fields with character limits per line.

**Format:** `SPLIT_LINE:source:lineNumber:lineLength`

**Parameters:**
- `lineNumber`: Which line to extract (1 = first line, 2 = second line, etc.)
- `lineLength`: Maximum characters per line

**How It Works:**
- Line 1: chars 0 to lineLength
- Line 2: chars lineLength to (lineLength * 2)
- Line 3: chars (lineLength * 2) to (lineLength * 3)
- Returns empty string if line number exceeds available text

**Examples:**

```json
// Example 1: Split 120-char name into two 60-char lines
// Input: "John Michael Alexander Davidson Smith Johnson Williams" (55 chars)
{
  "source": ["payer.firstName"],
  "destination": "POLNBCRTI_REC.S2466.LSURNAME",
  "function": "SPLIT_LINE:source:1:60"
}
// Output: "John Michael Alexander Davidson Smith Johnson Williams"

{
  "source": ["payer.firstName"],
  "destination": "POLNBCRTI_REC.S2466.LGIVNAME",
  "function": "SPLIT_LINE:source:2:60"
}
// Output: "" (empty - text is shorter than 60 chars)

// Example 2: Very long name (150 chars)
// Input: "John Michael Alexander Davidson Smith Johnson Williams Brown Davis Miller Wilson Moore Taylor Anderson Thomas Jackson White Harris Martin Thompson Garcia"
{
  "source": ["payer.firstName"],
  "destination": "POLNBCRTI_REC.S2466.LSURNAME",
  "function": "SPLIT_LINE:source:1:60"
}
// Output: "John Michael Alexander Davidson Smith Johnson Williams Br" (first 60 chars)

{
  "source": ["payer.firstName"],
  "destination": "POLNBCRTI_REC.S2466.LGIVNAME",
  "function": "SPLIT_LINE:source:2:60"
}
// Output: "own Davis Miller Wilson Moore Taylor Anderson Thomas Jacks" (chars 60-120)

// Example 3: Split address into 30-char lines
{
  "source": ["address.fullAddress"],
  "destination": "POLNBCRTI_REC.S2466.CLTADDR01",
  "function": "SPLIT_LINE:source:1:30"
}
// Output: First 30 chars

{
  "source": ["address.fullAddress"],
  "destination": "POLNBCRTI_REC.S2466.CLTADDR02",
  "function": "SPLIT_LINE:source:2:30"
}
// Output: Chars 30-60
```

**Java Equivalent:**
```java
// This function replaces code like:
String fullName = payer.getFirstName();
String nameLine1 = "";
String nameLine2 = "";

if (fullName.length() <= 60) {
    nameLine1 = fullName;
} else {
    nameLine1 = fullName.substring(0, 60);
    if (fullName.length() <= 120) {
        nameLine2 = fullName.substring(60);
    } else {
        nameLine2 = fullName.substring(60, 120);
    }
}

s2466.setLSURNAME(nameLine1);
s2466.setLGIVNAME(nameLine2);
```

**Real-World Use Case:**
```json
// Payer name splitting (Owner Type = "C")
{
  "source": ["payer.firstName"],
  "destination": "POLNBCRTI_REC.S2466.LSURNAME",
  "function": "SPLIT_LINE:source:1:60"
}

{
  "source": ["payer.firstName"],
  "destination": "POLNBCRTI_REC.S2466.LGIVNAME",
  "function": "SPLIT_LINE:source:2:60"
}

// Address splitting
{
  "source": ["address.fullAddress"],
  "destination": "POLNBCRTI_REC.S2466.CLTADDR01",
  "function": "SPLIT_LINE:source:1:30"
}

{
  "source": ["address.fullAddress"],
  "destination": "POLNBCRTI_REC.S2466.CLTADDR02",
  "function": "SPLIT_LINE:source:2:30"
}
```

**Important Notes:**
- Safe substring - won't throw exception if text is shorter than expected
- Returns empty string if lineNumber exceeds available lines
- Useful for legacy systems with fixed-length field requirements
- Can be combined with CONCAT_NOTEMPTY_SUBSTRING for complex scenarios

#### CONCAT_NOTEMPTY_SUBSTRING
Combines multiple fields with separator, filters out empty values, then applies substring.

**Format:** `CONCAT_NOTEMPTY_SUBSTRING:source:separator:start:length`

**Example:**
```json
{
  "source": ["address1", "address2", "address3", "district", "province"],
  "destination": "POLNBCRTI_REC.S2465.CLTADDR01",
  "function": "CONCAT_NOTEMPTY_SUBSTRING:source: :0:30"
}
```

**Behavior:**
- Source values: `["123 Main St", "", "Floor 2", "Downtown", "Bangkok"]`
- After filtering empty: `["123 Main St", "Floor 2", "Downtown", "Bangkok"]`
- After concatenation with space: `"123 Main St Floor 2 Downtown Bangkok"`
- After substring(0, 30): `"123 Main St Floor 2 Downtown "`

**Benefits:**
- Automatically skips `null` and empty string values
- Prevents "null" text from appearing in output
- Ensures proper spacing between non-empty values
- Limits output to specified length
- Safe substring handling (handles cases where string is shorter than requested length)

**Edge Cases:**
```java
// Case 1: String shorter than requested length
Input: "Hello" (5 chars)
Function: CONCAT_NOTEMPTY_SUBSTRING:source: :0:30
Output: "Hello" (returns all 5 chars, no error)

// Case 2: Start position beyond string length
Input: "Hi" (2 chars)
Function: CONCAT_NOTEMPTY_SUBSTRING:source: :10:30
Output: "" (empty string, no error)

// Case 3: All values are empty/null
Input: ["", null, "", null]
Function: CONCAT_NOTEMPTY_SUBSTRING:source: :0:30
Output: "" (empty string after filtering)
```

## 2. Dynamic XML Mapper

### DynamicXmlMapper.java
```java
package com.example.soap.service;

import com.example.soap.model.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.w3c.dom.*;
import javax.xml.parsers.*;
import javax.xml.transform.*;
import javax.xml.transform.dom.DOMSource;
import javax.xml.transform.stream.StreamResult;
import java.io.StringWriter;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.*;
import java.util.stream.Collectors;

public class DynamicXmlMapper {

    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Creates XML Document from JSON data and mapping configuration
     */
    public Document createXmlFromMapping(String jsonData, MappingConfig config) throws Exception {
        // 1. Parse JSON input
        JsonNode jsonNode = objectMapper.readTree(jsonData);

        // 2. Create empty XML document
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        DocumentBuilder builder = factory.newDocumentBuilder();
        Document doc = builder.newDocument();

        // 3. Build XML structure from config.structure
        buildXmlStructure(doc, config.getStructure());

        // 4. Map values from JSON to XML using config.mapping
        for (Mapping mapping : config.getMapping()) {
            List<String> sourcePaths = mapping.getSource();
            String destPath = mapping.getDestination();
            String function = mapping.getFunctionExpr();

            // Get value from JSON
            Object value = getJsonValue(jsonNode, sourcePaths, function);

            // Set value to XML
            if (value != null) {
                setXmlValue(doc, destPath, value);
            }
        }

        return doc;
    }

    /**
     * Builds XML structure based on structure fields
     */
    private void buildXmlStructure(Document doc, List<StructureField> structure) {
        Map<String, Element> elementMap = new HashMap<>();

        // Sort by path depth to ensure parents are created first
        structure.sort(Comparator.comparingInt(a -> a.getPath().split("\\.").length));

        for (StructureField field : structure) {
            String[] pathParts = field.getPath().split("\\.");
            String elementName = pathParts[pathParts.length - 1];

            Element element = doc.createElement(elementName);
            elementMap.put(field.getPath(), element);

            if (field.getParent() == null || field.getParent().isEmpty()) {
                // Root element
                doc.appendChild(element);
            } else {
                // Child element
                Element parent = elementMap.get(field.getParent());
                if (parent != null) {
                    parent.appendChild(element);
                }
            }
        }
    }

    /**
     * Retrieves value from JSON and applies transformation function
     */
    private Object getJsonValue(JsonNode jsonNode, List<String> sourcePaths, String function) {
        List<Object> values = new ArrayList<>();

        for (String path : sourcePaths) {
            JsonNode valueNode = jsonNode.at("/" + path.replace(".", "/"));
            if (!valueNode.isMissingNode()) {
                values.add(valueNode.asText());
            }
        }

        if (values.isEmpty()) {
            return null;
        }

        // Apply function if exists
        if (function != null && !function.isEmpty()) {
            return applyFunction(values, function);
        }

        return values.get(0);
    }

    /**
     * Applies transformation functions (CONDITION, DATE, NUMBER, etc.)
     */
    private Object applyFunction(List<Object> values, String function) {
        if (function == null || values.isEmpty()) {
            return values.isEmpty() ? null : values.get(0);
        }

        String[] parts = function.split(":");
        String funcType = parts[0].toUpperCase();

        Object sourceValue = values.get(0);

        switch (funcType) {
            case "CONDITION":
                // Format: CONDITION:source:checkValue:trueValue:falseValue
                // OR: CONDITION:source:NOTEMPTY
                // OR: CONDITION:source:EMPTY
                if (parts.length >= 3 && parts[2].equals("NOTEMPTY")) {
                    return (sourceValue != null && !sourceValue.toString().isEmpty()) ? sourceValue : null;
                } else if (parts.length >= 3 && parts[2].equals("EMPTY")) {
                    return (sourceValue == null || sourceValue.toString().isEmpty()) ? sourceValue : null;
                } else if (parts.length >= 5) {
                    String checkValue = parts[2];
                    String trueValue = parts[3];
                    String falseValue = parts[4];
                    return sourceValue.toString().trim().equals(checkValue) ? trueValue : falseValue;
                }
                break;

            case "CONDITION_MULTIPLE":
                // Format: CONDITION_MULTIPLE:source:VALUE1:RESULT1:VALUE2:RESULT2:...:DEFAULT
                // Example: CONDITION_MULTIPLE:source:MALE:M:FEMALE:F:?
                // Maps multiple input values to different outputs with a default fallback
                if (parts.length >= 4) {
                    String inputValue = sourceValue.toString().trim();

                    // Process pairs of VALUE:RESULT
                    // Start from index 2 (after "CONDITION_MULTIPLE:source:")
                    for (int i = 2; i < parts.length - 1; i += 2) {
                        String checkValue = parts[i];
                        String resultValue = parts[i + 1];

                        if (inputValue.equals(checkValue)) {
                            return resultValue;
                        }
                    }

                    // No match found, return default (last value)
                    if (parts.length % 2 == 0) {
                        // Even number of parts means last one is default
                        return parts[parts.length - 1];
                    }
                }
                break;

            case "CONDITION_MULTIPLE_IGNORECASE":
                // Format: CONDITION_MULTIPLE_IGNORECASE:source:VALUE1:RESULT1:VALUE2:RESULT2:...:DEFAULT
                // Example: CONDITION_MULTIPLE_IGNORECASE:source:male:M:female:F:?
                // Same as CONDITION_MULTIPLE but case-insensitive comparison
                if (parts.length >= 4) {
                    String inputValue = sourceValue.toString().trim().toLowerCase();

                    // Process pairs of VALUE:RESULT
                    for (int i = 2; i < parts.length - 1; i += 2) {
                        String checkValue = parts[i].toLowerCase();
                        String resultValue = parts[i + 1];

                        if (inputValue.equals(checkValue)) {
                            return resultValue;
                        }
                    }

                    // No match found, return default (last value)
                    if (parts.length % 2 == 0) {
                        return parts[parts.length - 1];
                    }
                }
                break;

            case "CONCAT":
                // Format: CONCAT:source:separator:field1,field2
                if (parts.length >= 3) {
                    String separator = parts[2];
                    return values.stream()
                        .map(Object::toString)
                        .collect(Collectors.joining(separator));
                }
                break;

            case "CONCAT_NOTEMPTY_SUBSTRING":
                // Format: CONCAT_NOTEMPTY_SUBSTRING:source:separator:start:length
                // Combine non-empty values with separator, then substring
                if (parts.length >= 5) {
                    String separator = parts[2];
                    int start = Integer.parseInt(parts[3]);
                    int length = Integer.parseInt(parts[4]);

                    // Filter out null and empty values, then join with separator
                    String concatenated = values.stream()
                        .filter(v -> v != null && !v.toString().trim().isEmpty())
                        .map(Object::toString)
                        .collect(Collectors.joining(separator));

                    // Apply substring safely
                    if (concatenated.length() > 0) {
                        // Check if start is within bounds
                        if (start >= concatenated.length()) {
                            return "";
                        }
                        int endIndex = Math.min(start + length, concatenated.length());
                        return concatenated.substring(start, endIndex);
                    }
                    return "";
                }
                break;

            case "DATE":
                // Format: DATE:source:inputFormat:outputFormat
                if (parts.length >= 4) {
                    String inputFormat = parts[2];
                    String outputFormat = parts[3];
                    return convertDateFormat(sourceValue.toString(), inputFormat, outputFormat);
                }
                break;

            case "NUMBER":
                // Format: NUMBER:source:decimalPlaces
                if (parts.length >= 3) {
                    int decimalPlaces = Integer.parseInt(parts[2]);
                    return String.format("%." + decimalPlaces + "f", Double.parseDouble(sourceValue.toString()));
                }
                break;

            case "UPPER":
                return sourceValue.toString().toUpperCase();

            case "LOWER":
                return sourceValue.toString().toLowerCase();

            case "TRIM":
                return sourceValue.toString().trim();

            case "SUBSTRING":
                // Format: SUBSTRING:source:start:length
                if (parts.length >= 4) {
                    int start = Integer.parseInt(parts[2]);
                    int length = Integer.parseInt(parts[3]);
                    String str = sourceValue.toString();

                    // Check if start is within bounds
                    if (start >= str.length()) {
                        return "";
                    }

                    // Calculate end index safely
                    int endIndex = Math.min(start + length, str.length());
                    return str.substring(start, endIndex);
                }
                break;

            case "DEFAULT":
                // Format: DEFAULT:source:defaultValue
                if (parts.length >= 3) {
                    String defaultValue = parts[2];
                    return (sourceValue == null || sourceValue.toString().isEmpty()) ? defaultValue : sourceValue;
                }
                break;

            case "SPLIT_LINE":
                // Format: SPLIT_LINE:source:lineNumber:lineLength
                // Example: SPLIT_LINE:source:1:60 (get first 60 chars)
                //          SPLIT_LINE:source:2:60 (get chars 60-120)
                if (parts.length >= 4) {
                    int lineNumber = Integer.parseInt(parts[2]);
                    int lineLength = Integer.parseInt(parts[3]);
                    String text = sourceValue.toString();

                    if (lineNumber < 1) {
                        return "";
                    }

                    int startPos = (lineNumber - 1) * lineLength;

                    // Check if start position is beyond text length
                    if (startPos >= text.length()) {
                        return "";
                    }

                    // Calculate end position safely
                    int endPos = Math.min(startPos + lineLength, text.length());
                    return text.substring(startPos, endPos);
                }
                break;
        }

        return sourceValue;
    }

    /**
     * Converts date format using SimpleDateFormat
     * Supports timestamps and various date/time format patterns
     */
    private String convertDateFormat(String dateValue, String inputFormat, String outputFormat) {
        if (dateValue == null || dateValue.trim().isEmpty()) {
            return "";
        }

        try {
            // Convert pattern format to SimpleDateFormat pattern
            String inputPattern = convertToSimpleDateFormat(inputFormat);
            String outputPattern = convertToSimpleDateFormat(outputFormat);

            // Parse input date
            SimpleDateFormat inputFormatter = new SimpleDateFormat(inputPattern);
            inputFormatter.setLenient(false);
            Date date = inputFormatter.parse(dateValue.trim());

            // Format to output
            SimpleDateFormat outputFormatter = new SimpleDateFormat(outputPattern);
            return outputFormatter.format(date);

        } catch (ParseException e) {
            System.err.println("Error converting date '" + dateValue + "' from '" + inputFormat + "' to '" + outputFormat + "': " + e.getMessage());
            return dateValue; // Return original value if conversion fails
        }
    }

    /**
     * Convert custom format notation to SimpleDateFormat pattern
     * Examples:
     *   YYYY-MM-DD -> yyyy-MM-dd
     *   YYYY-MM-DD HH:mm:ss -> yyyy-MM-dd HH:mm:ss
     *   CCYYMMDD -> yyyyMMdd
     *   DD -> dd
     *   MM -> MM
     *   YYYY -> yyyy
     */
    private String convertToSimpleDateFormat(String format) {
        if (format == null || format.isEmpty()) {
            return "yyyy-MM-dd";
        }

        return format
            // Year formats
            .replace("CCYY", "yyyy")  // Century + Year (4 digits)
            .replace("YYYY", "yyyy")  // 4-digit year
            .replace("YY", "yy")      // 2-digit year
            // Month formats
            .replace("MM", "MM")      // 2-digit month (already correct)
            .replace("M", "M")        // 1-2 digit month
            // Day formats
            .replace("DD", "dd")      // 2-digit day
            .replace("D", "d")        // 1-2 digit day
            // Time formats (kept as-is, already compatible)
            .replace("HH", "HH")      // 24-hour
            .replace("hh", "hh")      // 12-hour
            .replace("mm", "mm")      // minutes
            .replace("ss", "ss");     // seconds
    }

    /**
     * Sets value to XML element at specified path
     */
    private void setXmlValue(Document doc, String destPath, Object value) {
        String[] pathParts = destPath.split("\\.");
        Element element = findElementByPath(doc, pathParts);

        if (element != null && value != null) {
            element.setTextContent(value.toString());
        }
    }

    /**
     * Finds XML element by path
     */
    private Element findElementByPath(Document doc, String[] pathParts) {
        Element current = doc.getDocumentElement();

        for (int i = 1; i < pathParts.length; i++) {
            String tagName = pathParts[i];
            NodeList children = current.getElementsByTagName(tagName);

            if (children.getLength() > 0) {
                current = (Element) children.item(0);
            } else {
                return null;
            }
        }

        return current;
    }

    /**
     * Converts Document to XML String
     */
    public String documentToString(Document doc) throws Exception {
        TransformerFactory tf = TransformerFactory.newInstance();
        Transformer transformer = tf.newTransformer();
        transformer.setOutputProperty(OutputKeys.INDENT, "yes");
        transformer.setOutputProperty(OutputKeys.ENCODING, "UTF-8");
        transformer.setOutputProperty("{http://xml.apache.org/xslt}indent-amount", "2");

        StringWriter writer = new StringWriter();
        transformer.transform(new DOMSource(doc), new StreamResult(writer));
        return writer.toString();
    }
}
```

## 3. SOAP Service

### SoapMappingService.java
```java
package com.example.soap.service;

import com.example.soap.model.MappingConfig;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.w3c.dom.Document;
import java.nio.file.Files;
import java.nio.file.Paths;

public class SoapMappingService {

    private final DynamicXmlMapper mapper = new DynamicXmlMapper();
    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Main method to process JSON to SOAP
     */
    public String processJsonToSoap(String productName, String jsonFilePath) throws Exception {
        // 1. Load mapping config from database or file
        MappingConfig config = loadMappingConfig(productName);

        // 2. Read JSON file
        String jsonData = Files.readString(Paths.get(jsonFilePath));

        // 3. Create XML dynamically
        Document xmlDoc = mapper.createXmlFromMapping(jsonData, config);

        // 4. Convert to String
        String xmlString = mapper.documentToString(xmlDoc);

        System.out.println("Generated XML:");
        System.out.println(xmlString);

        // 5. Execute SOAP (implement based on your SOAP client)
        // String response = executeSoap(xmlString, config.getWsdlUrl());

        return xmlString;
    }

    /**
     * Load mapping configuration from database or file
     */
    private MappingConfig loadMappingConfig(String productName) throws Exception {
        // TODO: Load from database
        // Example: Load from JSON file for testing
        String configJson = Files.readString(Paths.get("config/" + productName + ".json"));
        return objectMapper.readValue(configJson, MappingConfig.class);
    }

    /**
     * Execute SOAP request (customize based on your SOAP framework)
     */
    private String executeSoap(String xmlRequest, String wsdlUrl) throws Exception {
        // TODO: Implement SOAP execution using Apache CXF or similar
        // Example using HttpClient:
        /*
        CloseableHttpClient httpClient = HttpClients.createDefault();
        HttpPost httpPost = new HttpPost(wsdlUrl);
        httpPost.setHeader("Content-Type", "text/xml; charset=utf-8");
        httpPost.setEntity(new StringEntity(xmlRequest));

        CloseableHttpResponse response = httpClient.execute(httpPost);
        String responseString = EntityUtils.toString(response.getEntity());

        httpClient.close();
        return responseString;
        */
        return "SOAP Response";
    }
}
```

## 4. REST API Controllers

### MappingRepository.java (Database Repository)
```java
package com.example.soap.repository;

import com.example.soap.model.MappingConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface MappingRepository extends JpaRepository<MappingConfigEntity, Long> {
    Optional<MappingConfigEntity> findByProductName(String productName);
}
```

### MappingConfigEntity.java (JPA Entity)

**สำหรับ PostgreSQL:**
```java
package com.example.soap.entity;

import javax.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "mapping_configs")
public class MappingConfigEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_name", unique = true, nullable = false, length = 500)
    private String productName;

    // PostgreSQL: ใช้ TEXT (unlimited size)
    @Lob
    @Column(name = "config_json", columnDefinition = "TEXT")
    private String configJson;

    @Column(name = "wsdl_url", length = 1000)
    private String wsdlUrl;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public String getConfigJson() { return configJson; }
    public void setConfigJson(String configJson) { this.configJson = configJson; }

    public String getWsdlUrl() { return wsdlUrl; }
    public void setWsdlUrl(String wsdlUrl) { this.wsdlUrl = wsdlUrl; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
```

**สำหรับ MySQL (ถ้าใช้):**
```java
package com.example.soap.entity;

import javax.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "mapping_configs")
public class MappingConfigEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_name", unique = true, nullable = false, length = 500)
    private String productName;

    // MySQL: ใช้ LONGTEXT (up to 4GB)
    @Lob
    @Column(name = "config_json", columnDefinition = "LONGTEXT")
    private String configJson;

    @Column(name = "wsdl_url", length = 1000)
    private String wsdlUrl;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // Getters and Setters (same as above)
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public String getConfigJson() { return configJson; }
    public void setConfigJson(String configJson) { this.configJson = configJson; }

    public String getWsdlUrl() { return wsdlUrl; }
    public void setWsdlUrl(String wsdlUrl) { this.wsdlUrl = wsdlUrl; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
```

**สำหรับ H2 (Development/Testing):**
```java
package com.example.soap.entity;

import javax.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "mapping_configs")
public class MappingConfigEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_name", unique = true, nullable = false, length = 500)
    private String productName;

    // H2: ใช้ CLOB
    @Lob
    @Column(name = "config_json", columnDefinition = "CLOB")
    private String configJson;

    @Column(name = "wsdl_url", length = 1000)
    private String wsdlUrl;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // Getters and Setters (same as above)
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public String getConfigJson() { return configJson; }
    public void setConfigJson(String configJson) { this.configJson = configJson; }

    public String getWsdlUrl() { return wsdlUrl; }
    public void setWsdlUrl(String wsdlUrl) { this.wsdlUrl = wsdlUrl; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
```

**สำหรับ PostgreSQL (Production)**, สร้างตารางด้วย SQL:
```sql
CREATE TABLE mapping_configs (
    id BIGSERIAL PRIMARY KEY,
    product_name VARCHAR(500) UNIQUE NOT NULL,
    config_json TEXT,  -- TEXT in PostgreSQL supports unlimited size
    wsdl_url VARCHAR(1000),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for faster lookups
CREATE INDEX idx_product_name ON mapping_configs(product_name);
```

**สำหรับ MySQL (Alternative):**
```sql
CREATE TABLE mapping_configs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_name VARCHAR(500) UNIQUE NOT NULL,
    config_json LONGTEXT,  -- LONGTEXT supports up to 4GB
    wsdl_url VARCHAR(1000),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_product_name (product_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### MappingController.java (REST API)
```java
package com.example.soap.controller;

import com.example.soap.entity.MappingConfigEntity;
import com.example.soap.model.MappingConfig;
import com.example.soap.repository.MappingRepository;
import com.example.soap.service.SoapMappingService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class MappingController {

    @Autowired
    private MappingRepository mappingRepository;

    @Autowired
    private SoapMappingService soapMappingService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * GET /api/products
     * Get list of all product names
     */
    @GetMapping(value = "/products", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> getAllProducts() {
        try {
            List<MappingConfigEntity> entities = mappingRepository.findAll();
            List<Map<String, Object>> products = entities.stream()
                .map(entity -> {
                    Map<String, Object> product = new HashMap<>();
                    product.put("name", entity.getProductName());
                    product.put("wsdlUrl", entity.getWsdlUrl());
                    product.put("updatedAt", entity.getUpdatedAt());
                    return product;
                })
                .collect(java.util.stream.Collectors.toList());

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("products", products);
            response.put("count", products.size());

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            System.err.println("Error fetching products: " + e.getMessage());
            e.printStackTrace();

            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("error", "Failed to fetch products");
            errorResponse.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }

    /**
     * GET /api/products/:name
     * Load mapping configuration for a product
     */
    @GetMapping(value = "/products/{name}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> getProductMapping(@PathVariable String name) {
        try {
            Optional<MappingConfigEntity> entity = mappingRepository.findByProductName(name);

            if (entity.isEmpty()) {
                Map<String, Object> errorResponse = new HashMap<>();
                errorResponse.put("error", "Product not found");
                errorResponse.put("product", name);
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(errorResponse);
            }

            MappingConfigEntity configEntity = entity.get();
            MappingConfig config = objectMapper.readValue(
                configEntity.getConfigJson(),
                MappingConfig.class
            );

            Map<String, Object> response = new HashMap<>();
            response.put("data", config);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("error", "Failed to load mapping");
            errorResponse.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }

    /**
     * POST /api/products/:name
     * Save mapping configuration for a product
     */
    @PostMapping(
        value = "/products/{name}",
        consumes = MediaType.APPLICATION_JSON_VALUE,
        produces = MediaType.APPLICATION_JSON_VALUE
    )
    public ResponseEntity<Map<String, Object>> saveProductMapping(
            @PathVariable String name,
            @RequestBody MappingConfig config) {
        try {
            System.out.println("Received save request for product: " + name);
            System.out.println("Config: " + objectMapper.writeValueAsString(config));

            // Convert to JSON string
            String configJson = objectMapper.writeValueAsString(config);

            // Find or create entity
            MappingConfigEntity entity = mappingRepository
                .findByProductName(name)
                .orElse(new MappingConfigEntity());

            entity.setProductName(name);
            entity.setConfigJson(configJson);
            entity.setWsdlUrl(config.getWsdlUrl());

            mappingRepository.save(entity);

            System.out.println("Mapping saved successfully for product: " + name);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Mapping saved successfully");
            response.put("product", name);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            System.err.println("Error saving mapping: " + e.getMessage());
            e.printStackTrace();

            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("error", "Failed to save mapping");
            errorResponse.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }

    /**
     * PUT /api/products/{oldName}/rename
     * Rename a product (updates product_name in database)
     */
    @PutMapping(
        value = "/products/{oldName}/rename",
        produces = MediaType.APPLICATION_JSON_VALUE
    )
    public ResponseEntity<Map<String, Object>> renameProduct(
            @PathVariable String oldName,
            @RequestBody Map<String, String> requestBody) {
        try {
            String newName = requestBody.get("newName");

            if (newName == null || newName.trim().isEmpty()) {
                Map<String, Object> errorResponse = new HashMap<>();
                errorResponse.put("error", "New name is required");
                return ResponseEntity.badRequest().body(errorResponse);
            }

            // Find entity with old name
            Optional<MappingConfigEntity> entityOpt = mappingRepository.findByProductName(oldName);

            if (entityOpt.isEmpty()) {
                Map<String, Object> errorResponse = new HashMap<>();
                errorResponse.put("error", "Product not found");
                errorResponse.put("product", oldName);
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(errorResponse);
            }

            // Check if new name already exists
            Optional<MappingConfigEntity> existingEntity = mappingRepository.findByProductName(newName);
            if (existingEntity.isPresent()) {
                Map<String, Object> errorResponse = new HashMap<>();
                errorResponse.put("error", "Product name already exists");
                errorResponse.put("product", newName);
                return ResponseEntity.status(HttpStatus.CONFLICT).body(errorResponse);
            }

            // Update product name in entity and config JSON
            MappingConfigEntity entity = entityOpt.get();
            MappingConfig config = objectMapper.readValue(
                entity.getConfigJson(),
                MappingConfig.class
            );

            config.setProduct(newName);
            entity.setProductName(newName);
            entity.setConfigJson(objectMapper.writeValueAsString(config));

            mappingRepository.save(entity);

            System.out.println("Product renamed from '" + oldName + "' to '" + newName + "'");

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Product renamed successfully");
            response.put("oldName", oldName);
            response.put("newName", newName);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            System.err.println("Error renaming product: " + e.getMessage());
            e.printStackTrace();

            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("error", "Failed to rename product");
            errorResponse.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }

    /**
     * POST /api/execute
     * Execute SOAP request with JSON file
     *
     * Request:
     * - productName: string (form-data or multipart)
     * - jsonFile: file (multipart file upload)
     *
     * Response:
     * - soapResponse: string (SOAP response XML)
     */
    @PostMapping("/execute")
    public ResponseEntity<?> executeSoap(
            @RequestParam("productName") String productName,
            @RequestParam("jsonFile") MultipartFile jsonFile) {
        try {
            // Validate file
            if (jsonFile.isEmpty()) {
                return ResponseEntity.badRequest().body(
                    Map.of("error", "JSON file is required")
                );
            }

            // Read JSON file content
            String jsonContent = new String(jsonFile.getBytes(), StandardCharsets.UTF_8);

            // Execute SOAP
            String soapResponse = soapMappingService.processJsonToSoapWithExecution(
                productName,
                jsonContent
            );

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("soapResponse", soapResponse);
            response.put("product", productName);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                Map.of(
                    "error", "Failed to execute SOAP",
                    "message", e.getMessage(),
                    "product", productName
                )
            );
        }
    }

    /**
     * POST /api/execute-json
     * Execute SOAP request with JSON string (alternative)
     */
    @PostMapping("/execute-json")
    public ResponseEntity<?> executeSoapWithJson(@RequestBody Map<String, Object> request) {
        try {
            String productName = (String) request.get("productName");
            String jsonData = objectMapper.writeValueAsString(request.get("jsonData"));

            String soapResponse = soapMappingService.processJsonToSoapWithExecution(
                productName,
                jsonData
            );

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("soapResponse", soapResponse);
            response.put("product", productName);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                Map.of("error", "Failed to execute SOAP", "message", e.getMessage())
            );
        }
    }
}
```

## 5. Updated SOAP Service with Execution

### SoapMappingService.java (Updated with SOAP Execution)
```java
package com.example.soap.service;

import com.example.soap.entity.MappingConfigEntity;
import com.example.soap.model.MappingConfig;
import com.example.soap.repository.MappingRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.http.client.methods.CloseableHttpResponse;
import org.apache.http.client.methods.HttpPost;
import org.apache.http.entity.StringEntity;
import org.apache.http.impl.client.CloseableHttpClient;
import org.apache.http.impl.client.HttpClients;
import org.apache.http.util.EntityUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.w3c.dom.Document;

import java.util.Optional;

@Service
public class SoapMappingService {

    @Autowired
    private MappingRepository mappingRepository;

    private final DynamicXmlMapper xmlMapper = new DynamicXmlMapper();
    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Process JSON to SOAP and execute
     */
    public String processJsonToSoapWithExecution(String productName, String jsonData) throws Exception {
        // 1. Load mapping config from database
        MappingConfig config = loadMappingConfig(productName);

        // 2. Create XML dynamically
        Document xmlDoc = xmlMapper.createXmlFromMapping(jsonData, config);

        // 3. Convert to String
        String xmlString = xmlMapper.documentToString(xmlDoc);

        System.out.println("Generated XML for " + productName + ":");
        System.out.println(xmlString);

        // 4. Execute SOAP
        String response = executeSoap(xmlString, config.getWsdlUrl());

        return response;
    }

    /**
     * Load mapping configuration from database
     */
    private MappingConfig loadMappingConfig(String productName) throws Exception {
        Optional<MappingConfigEntity> entity = mappingRepository.findByProductName(productName);

        if (entity.isEmpty()) {
            throw new Exception("Product mapping not found: " + productName);
        }

        MappingConfigEntity configEntity = entity.get();
        return objectMapper.readValue(configEntity.getConfigJson(), MappingConfig.class);
    }

    /**
     * Execute SOAP request using Apache HttpClient
     */
    private String executeSoap(String xmlRequest, String wsdlUrl) throws Exception {
        CloseableHttpClient httpClient = HttpClients.createDefault();

        try {
            // Extract endpoint URL from WSDL URL (or use configured endpoint)
            String soapEndpoint = extractSoapEndpoint(wsdlUrl);

            HttpPost httpPost = new HttpPost(soapEndpoint);
            httpPost.setHeader("Content-Type", "text/xml; charset=utf-8");
            httpPost.setHeader("SOAPAction", ""); // Set SOAPAction if needed

            httpPost.setEntity(new StringEntity(xmlRequest, "UTF-8"));

            CloseableHttpResponse response = httpClient.execute(httpPost);
            String responseString = EntityUtils.toString(response.getEntity());

            int statusCode = response.getStatusLine().getStatusCode();
            response.close();

            if (statusCode >= 200 && statusCode < 300) {
                return responseString;
            } else {
                throw new Exception("SOAP execution failed with status: " + statusCode + "\n" + responseString);
            }

        } finally {
            httpClient.close();
        }
    }

    /**
     * Extract SOAP endpoint from WSDL URL
     * Example: http://example.com/service.wsdl -> http://example.com/service
     */
    private String extractSoapEndpoint(String wsdlUrl) {
        if (wsdlUrl.endsWith(".wsdl")) {
            return wsdlUrl.substring(0, wsdlUrl.length() - 5);
        }
        return wsdlUrl;
    }
}
```

## 6. Spring Boot Configuration

### application.properties

**For PostgreSQL (Production):**
```properties
# Server Configuration
server.port=8085
server.servlet.context-path=/stgbpm

# Database Configuration (PostgreSQL)
# สำหรับ Development: ปิด SSL ชั่วคราว
spring.datasource.url=jdbc:postgresql://localhost:5432/your_database?sslmode=disable

# สำหรับ Production: เปิด SSL
# spring.datasource.url=jdbc:postgresql://localhost:5432/your_database?ssl=true&sslmode=require

spring.datasource.driverClassName=org.postgresql.Driver
spring.datasource.username=your_username
spring.datasource.password=your_password

# JPA Configuration
spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=false
spring.jpa.properties.hibernate.format_sql=true

# สำหรับข้อมูลขนาดใหญ่ (Large JSON/CLOB)
spring.jpa.properties.hibernate.jdbc.lob.non_contextual_creation=true
spring.jpa.properties.hibernate.jdbc.batch_size=20
spring.jpa.properties.hibernate.order_inserts=true
spring.jpa.properties.hibernate.order_updates=true

# HikariCP Connection Pool Settings
spring.datasource.hikari.maximum-pool-size=10
spring.datasource.hikari.minimum-idle=5
spring.datasource.hikari.connection-timeout=30000
spring.datasource.hikari.idle-timeout=600000
spring.datasource.hikari.max-lifetime=1800000
spring.datasource.hikari.auto-commit=true

# HikariCP Connection Test
spring.datasource.hikari.connection-test-query=SELECT 1
spring.datasource.hikari.validation-timeout=5000

# PostgreSQL specific settings
spring.datasource.hikari.data-source-properties.tcpKeepAlive=true
spring.datasource.hikari.data-source-properties.socketTimeout=30

# Leak detection (for troubleshooting)
spring.datasource.hikari.leak-detection-threshold=60000

# File Upload Configuration - เพิ่มขนาดรองรับไฟล์ใหญ่
spring.servlet.multipart.max-file-size=50MB
spring.servlet.multipart.max-request-size=50MB

# HTTP Request/Response Configuration
server.tomcat.max-swallow-size=50MB
server.tomcat.max-http-post-size=50MB

# CORS Configuration
spring.web.cors.allowed-origins=http://localhost:3000
spring.web.cors.allowed-methods=GET,POST,PUT,DELETE,OPTIONS
spring.web.cors.allowed-headers=*

# Logging
logging.level.root=INFO
logging.level.com.example.soap=DEBUG
logging.level.org.hibernate.SQL=DEBUG
logging.level.org.hibernate.type.descriptor.sql.BasicBinder=TRACE
```

**For H2 (Development/Testing):**
```properties
# Server Configuration
server.port=8085
server.servlet.context-path=/stgbpm

# Database Configuration (H2 for development)
spring.datasource.url=jdbc:h2:file:./data/mappingdb
spring.datasource.driverClassName=org.h2.Driver
spring.datasource.username=sa
spring.datasource.password=

# JPA Configuration
spring.jpa.database-platform=org.hibernate.dialect.H2Dialect
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true

# H2 Console (for development)
spring.h2.console.enabled=true
spring.h2.console.path=/h2-console

# File Upload Configuration
spring.servlet.multipart.max-file-size=10MB
spring.servlet.multipart.max-request-size=10MB

# CORS Configuration
spring.web.cors.allowed-origins=http://localhost:3000
spring.web.cors.allowed-methods=GET,POST,PUT,DELETE,OPTIONS
spring.web.cors.allowed-headers=*
```

### pom.xml (Additional Dependencies)
```xml
<dependencies>
    <!-- Spring Boot Web (includes Jackson for JSON) -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
        <version>2.7.14</version>
    </dependency>

    <!-- Spring Boot Data JPA -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
        <version>2.7.14</version>
    </dependency>

    <!-- PostgreSQL Driver (Production) -->
    <dependency>
        <groupId>org.postgresql</groupId>
        <artifactId>postgresql</artifactId>
        <version>42.6.0</version>
        <scope>runtime</scope>
    </dependency>

    <!-- H2 Database (Development/Testing) -->
    <dependency>
        <groupId>com.h2database</groupId>
        <artifactId>h2</artifactId>
        <version>2.1.214</version>
        <scope>runtime</scope>
    </dependency>

    <!-- Apache HttpClient for SOAP -->
    <dependency>
        <groupId>org.apache.httpcomponents</groupId>
        <artifactId>httpclient</artifactId>
        <version>4.5.14</version>
    </dependency>

    <!-- Jackson for JSON (usually included with spring-boot-starter-web) -->
    <dependency>
        <groupId>com.fasterxml.jackson.core</groupId>
        <artifactId>jackson-databind</artifactId>
        <version>2.15.2</version>
    </dependency>

    <dependency>
        <groupId>com.fasterxml.jackson.core</groupId>
        <artifactId>jackson-core</artifactId>
        <version>2.15.2</version>
    </dependency>

    <dependency>
        <groupId>com.fasterxml.jackson.core</groupId>
        <artifactId>jackson-annotations</artifactId>
        <version>2.15.2</version>
    </dependency>
</dependencies>
```

### WebConfig.java (Configuration Class)

สร้างไฟล์นี้เพื่อให้แน่ใจว่า Spring Boot ใช้ JSON เป็น default:

```java
package com.example.soap.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.web.servlet.config.annotation.ContentNegotiationConfigurer;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;
import java.util.List;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void configureContentNegotiation(ContentNegotiationConfigurer configurer) {
        // Force JSON as default content type
        configurer
            .favorParameter(false)
            .ignoreAcceptHeader(false)
            .defaultContentType(MediaType.APPLICATION_JSON)
            .mediaType("json", MediaType.APPLICATION_JSON)
            .mediaType("xml", MediaType.APPLICATION_XML);
    }

    @Override
    public void extendMessageConverters(List<HttpMessageConverter<?>> converters) {
        // Ensure JSON converter is first (highest priority)
        converters.stream()
            .filter(converter -> converter instanceof MappingJackson2HttpMessageConverter)
            .findFirst()
            .ifPresent(jsonConverter -> {
                MappingJackson2HttpMessageConverter jacksonConverter =
                    (MappingJackson2HttpMessageConverter) jsonConverter;
                jacksonConverter.setSupportedMediaTypes(
                    Arrays.asList(
                        MediaType.APPLICATION_JSON,
                        MediaType.valueOf("application/*+json")
                    )
                );
            });
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
            .allowedOrigins("http://localhost:3000")
            .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
            .allowedHeaders("*")
            .allowCredentials(true);
    }
}
```

## 7. Example Usage

### API Testing with cURL

**Save Mapping:**
```bash
curl -X POST http://localhost:3000/api/products/Product1 \
  -H "Content-Type: application/json" \
  -d '{
    "product": "Product1",
    "wsdlUrl": "http://example.com/service.wsdl",
    "sourceData": {},
    "structure": [...],
    "mapping": [...]
  }'
```

**Load Mapping:**
```bash
curl http://localhost:3000/api/products/Product1
```

**Execute SOAP with File Upload:**
```bash
curl -X POST http://localhost:3000/api/execute \
  -F "productName=Product1" \
  -F "jsonFile=@input.json"
```

**Execute SOAP with JSON:**
```bash
curl -X POST http://localhost:3000/api/execute-json \
  -H "Content-Type: application/json" \
  -d '{
    "productName": "Product1",
    "jsonData": {
      "customer": {
        "name": "John Doe",
        "age": 30
      }
    }
  }'
```

## 8. Example Input/Output

### Input JSON (`data/input.json`)
```json
{
  "customer": {
    "name": "John Doe",
    "age": 30
  }
}
```

### Mapping Config (from API/Database)
```json
{
  "product": "Product 1",
  "wsdlUrl": "http://example.com/service.wsdl",
  "structure": [
    {"path": "Envelope", "type": "complexType", "name": "Envelope", "parent": null},
    {"path": "Envelope.Body", "type": "complexType", "name": "Body", "parent": "Envelope"},
    {"path": "Envelope.Body.Request", "type": "complexType", "name": "Request", "parent": "Envelope.Body"},
    {"path": "Envelope.Body.Request.CustomerName", "type": "string", "name": "CustomerName", "parent": "Envelope.Body.Request"},
    {"path": "Envelope.Body.Request.Age", "type": "int", "name": "Age", "parent": "Envelope.Body.Request"}
  ],
  "mapping": [
    {"source": ["customer.name"], "destination": "Envelope.Body.Request.CustomerName"},
    {"source": ["customer.age"], "destination": "Envelope.Body.Request.Age"}
  ]
}
```

### Output XML
```xml
<?xml version="1.0" encoding="UTF-8"?>
<Envelope>
  <Body>
    <Request>
      <CustomerName>John Doe</CustomerName>
      <Age>30</Age>
    </Request>
  </Body>
</Envelope>
```

## Summary

This implementation allows you to:

1. **Avoid WSDL recompilation** - No need to regenerate Java objects when WSDL changes
2. **Configuration-driven** - All mappings are controlled through database/JSON config
3. **Dynamic field handling** - Automatically supports new fields when you sync WSDL in UI
4. **Flexible transformations** - Supports all function types defined in the UI

### When WSDL Changes

Simply:
1. Sync WSDL in the UI
2. Update mappings if needed
3. Save to API
4. Java backend automatically uses new structure - **no code changes required!**

## Project Structure

```
src/
├── main/
│   ├── java/
│   │   └── com/
│   │       └── example/
│   │           └── soap/
│   │               ├── SoapMappingApplication.java      # Spring Boot Main
│   │               ├── controller/
│   │               │   └── MappingController.java       # REST API
│   │               ├── entity/
│   │               │   └── MappingConfigEntity.java     # JPA Entity
│   │               ├── model/
│   │               │   ├── MappingConfig.java
│   │               │   ├── StructureField.java
│   │               │   └── Mapping.java
│   │               ├── repository/
│   │               │   └── MappingRepository.java       # JPA Repository
│   │               └── service/
│   │                   ├── DynamicXmlMapper.java
│   │                   └── SoapMappingService.java
│   └── resources/
│       └── application.properties                        # Spring Boot Config
└── data/
    └── mappingdb.mv.db                                   # H2 Database File
```

## API Endpoints Summary

### Mapping Management APIs
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products/:name` | Load mapping configuration |
| POST | `/api/products/:name` | Save mapping configuration |

### SOAP Execution APIs
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/execute` | Execute SOAP with file upload (multipart) |
| POST | `/api/execute-json` | Execute SOAP with JSON body |

## Notes

- **Database**: Using H2 in-memory database for development. For production, switch to MySQL/PostgreSQL
- **SOAP Endpoint**: Automatically extracts endpoint from WSDL URL (removes `.wsdl` extension)
- **Error Handling**: Returns proper HTTP status codes (200, 404, 500) with error messages
- **CORS**: Enabled for `http://localhost:3000` (React frontend)
- **File Upload**: Supports up to 10MB JSON files
- **Date Conversion**: Customize `convertDateFormat()` based on requirements
- **SOAPAction Header**: Set in `executeSoap()` method if required by SOAP service
- **Production**: Add authentication, rate limiting, and comprehensive logging

---

## 9. Troubleshooting Common Errors

### Error 1: "Unexpected token '<', '<HashMap><'... is not valid JSON"

**ปัญหา:** Backend ส่ง XML กลับมาแทน JSON

**สาเหตุ:**
1. Spring Boot serializes HashMap เป็น XML แทน JSON
2. ไม่มี Jackson JSON converter configuration
3. Missing `produces = MediaType.APPLICATION_JSON_VALUE` ใน Controller

**วิธีแก้:**

1. **Update Controller** - เพิ่ม `produces` และ `consumes`:
```java
@PostMapping(
    value = "/products/{name}",
    consumes = MediaType.APPLICATION_JSON_VALUE,
    produces = MediaType.APPLICATION_JSON_VALUE  // ← สำคัญ!
)
public ResponseEntity<Map<String, Object>> saveProductMapping(...)
```

2. **สร้าง WebConfig.java** (ดูด้านบน) เพื่อ force JSON

3. **ตรวจสอบ dependencies** - ต้องมี:
```xml
<dependency>
    <groupId>com.fasterxml.jackson.core</groupId>
    <artifactId>jackson-databind</artifactId>
</dependency>
```

4. **Restart Spring Boot Application**

5. **Test ด้วย curl:**
```bash
curl -X POST http://localhost:8085/stgbpm/api/products/TestProduct \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"product":"Test","wsdlUrl":"","sourceData":{},"structure":[],"mapping":[]}'
```

**Expected Response (JSON):**
```json
{
  "success": true,
  "message": "Mapping saved successfully",
  "product": "TestProduct"
}
```

**Wrong Response (XML):**
```xml
<HashMap><success>true</success>...</HashMap>
```

---

### Error 2: SSL Record Overflow Error

If you encounter `javax.net.ssl.SSLException: Received fatal alert: record_overflow`, this indicates SSL/TLS handshake issues.

**Common Causes:**
1. PostgreSQL SSL configuration mismatch
2. SOAP endpoint SSL certificate issues
3. Proxy or firewall intercepting SSL traffic
4. Java keystore/truststore misconfiguration

### Solution 1: Disable PostgreSQL SSL (Development Only)

Add `sslmode=disable` to your PostgreSQL connection string:

```properties
# application.properties
spring.datasource.url=jdbc:postgresql://localhost:5432/your_database?sslmode=disable
```

**⚠️ WARNING**: Only use `sslmode=disable` in development. For production, configure SSL properly.

### Solution 2: Configure PostgreSQL SSL Properly (Production)

If you need SSL for PostgreSQL:

```properties
# application.properties
spring.datasource.url=jdbc:postgresql://localhost:5432/your_database?ssl=true&sslmode=require
spring.datasource.hikari.data-source-properties.sslmode=require
spring.datasource.hikari.data-source-properties.sslcert=/path/to/client-cert.pem
spring.datasource.hikari.data-source-properties.sslkey=/path/to/client-key.pem
spring.datasource.hikari.data-source-properties.sslrootcert=/path/to/server-ca.pem
```

### Solution 3: Configure Java SSL for SOAP Endpoints

If the SSL error occurs when calling SOAP endpoints, configure SSL trust:

**Option A: Trust All Certificates (Development Only)**

Add this to your `SoapMappingService.java` before calling `executeSoap()`:

```java
import javax.net.ssl.*;
import java.security.cert.X509Certificate;

private void disableSSLVerification() throws Exception {
    TrustManager[] trustAllCerts = new TrustManager[]{
        new X509TrustManager() {
            public X509Certificate[] getAcceptedIssuers() { return null; }
            public void checkClientTrusted(X509Certificate[] certs, String authType) {}
            public void checkServerTrusted(X509Certificate[] certs, String authType) {}
        }
    };

    SSLContext sc = SSLContext.getInstance("SSL");
    sc.init(null, trustAllCerts, new java.security.SecureRandom());
    HttpsURLConnection.setDefaultSSLSocketFactory(sc.getSocketFactory());

    HostnameVerifier allHostsValid = (hostname, session) -> true;
    HttpsURLConnection.setDefaultHostnameVerifier(allHostsValid);
}
```

**⚠️ WARNING**: Never use this in production! Only for development/testing.

**Option B: Add Certificate to Java Truststore (Production)**

```bash
# Import the SOAP server certificate
keytool -import -alias soap-server -file server-cert.pem -keystore $JAVA_HOME/lib/security/cacerts -storepass changeit

# Or create custom truststore
keytool -import -alias soap-server -file server-cert.pem -keystore custom-truststore.jks -storepass yourpassword
```

Then configure in `application.properties`:

```properties
# Custom truststore
server.ssl.trust-store=classpath:custom-truststore.jks
server.ssl.trust-store-password=yourpassword
server.ssl.trust-store-type=JKS
```

### Solution 4: Use Apache HttpClient with Custom SSL (Recommended for Production)

Update `SoapMappingService.java` to use custom SSL configuration:

```java
import org.apache.http.conn.ssl.SSLConnectionSocketFactory;
import org.apache.http.conn.ssl.TrustSelfSignedStrategy;
import org.apache.http.ssl.SSLContextBuilder;

private String executeSoap(String xmlRequest, String wsdlUrl) throws Exception {
    // Build SSL context
    SSLContext sslContext = new SSLContextBuilder()
        .loadTrustMaterial(null, new TrustSelfSignedStrategy())
        .build();

    SSLConnectionSocketFactory sslsf = new SSLConnectionSocketFactory(
        sslContext,
        new String[]{"TLSv1.2", "TLSv1.3"},
        null,
        SSLConnectionSocketFactory.getDefaultHostnameVerifier()
    );

    CloseableHttpClient httpClient = HttpClients.custom()
        .setSSLSocketFactory(sslsf)
        .build();

    try {
        String soapEndpoint = extractSoapEndpoint(wsdlUrl);
        HttpPost httpPost = new HttpPost(soapEndpoint);
        httpPost.setHeader("Content-Type", "text/xml; charset=utf-8");
        httpPost.setHeader("SOAPAction", "");
        httpPost.setEntity(new StringEntity(xmlRequest, "UTF-8"));

        CloseableHttpResponse response = httpClient.execute(httpPost);
        String responseString = EntityUtils.toString(response.getEntity());

        int statusCode = response.getStatusLine().getStatusCode();
        response.close();

        if (statusCode >= 200 && statusCode < 300) {
            return responseString;
        } else {
            throw new Exception("SOAP execution failed with status: " + statusCode + "\n" + responseString);
        }
    } finally {
        httpClient.close();
    }
}
```

Add dependency to `pom.xml`:

```xml
<dependency>
    <groupId>org.apache.httpcomponents</groupId>
    <artifactId>httpclient</artifactId>
    <version>4.5.14</version>
</dependency>
```

### Solution 5: Check for Proxy Issues

If behind a corporate proxy:

```properties
# application.properties
http.proxyHost=proxy.company.com
http.proxyPort=8080
https.proxyHost=proxy.company.com
https.proxyPort=8080
http.nonProxyHosts=localhost|127.0.0.1
```

Or set JVM arguments:

```bash
java -Dhttps.proxyHost=proxy.company.com -Dhttps.proxyPort=8080 -jar your-app.jar
```

### Debugging SSL Issues

Enable SSL debugging:

```bash
# Add to JVM arguments
-Djavax.net.debug=ssl:handshake:verbose
```

Or in `application.properties`:

```properties
logging.level.org.apache.http=DEBUG
logging.level.org.apache.http.wire=DEBUG
logging.level.com.zaxxer.hikari=DEBUG
```

### Quick Diagnosis Steps

1. **Identify where SSL error occurs**:
   - Check stack trace for PostgreSQL driver (database connection)
   - Check for HttpClient/SOAP execution (SOAP endpoint)

2. **Test database connection separately**:
   ```bash
   psql "postgresql://localhost:5432/your_database?sslmode=disable"
   ```

3. **Test SOAP endpoint with curl**:
   ```bash
   curl -k -X POST https://soap-endpoint.com/service \
     -H "Content-Type: text/xml" \
     -d '<soap>...</soap>'
   ```

4. **Check Java version and TLS support**:
   ```bash
   java -version
   # Ensure Java 8+ with TLS 1.2/1.3 support
   ```

### Recommended Production Configuration

**For PostgreSQL with SSL:**
```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/db?ssl=true&sslmode=require
spring.datasource.hikari.data-source-properties.sslmode=require
```

**For SOAP with Self-Signed Certificates:**
- Import certificates to Java truststore (Solution 4, Option B)
- Use Apache HttpClient with custom SSL context (Solution 4)

**Never in Production:**
- ❌ `sslmode=disable`
- ❌ Trust all certificates
- ❌ Disable hostname verification

## Complete Flow

1. **UI**: User creates mapping in React UI → Saves to API
2. **Backend**: Spring Boot saves mapping config to H2 database
3. **Execution**: User uploads JSON file → Backend:
   - Loads mapping from database
   - Creates XML dynamically using DynamicXmlMapper
   - Executes SOAP request via HttpClient
   - Returns SOAP response to client

## Testing

**Start Application:**
```bash
mvn spring-boot:run
```

**Access H2 Console:** http://localhost:3000/h2-console
- JDBC URL: `jdbc:h2:file:./data/mappingdb`
- Username: `sa`
- Password: (empty)

---

## Execute SOAP Endpoint

Add this endpoint to your `MappingController.java` to execute SOAP requests with JSON data:

```java
/**
 * POST /api/execute
 * Execute SOAP request with uploaded JSON data
 * Returns both request and response XML
 */
@PostMapping(value = "/execute", produces = MediaType.TEXT_XML_VALUE)
public ResponseEntity<String> executeSoap(
        @RequestParam("productName") String productName,
        @RequestParam("jsonFile") MultipartFile jsonFile) {

    try {
        // 1. Load mapping configuration from database
        Optional<MappingConfigEntity> entityOpt = mappingRepository.findByProductName(productName);
        if (entityOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body("<error>Mapping configuration not found for product: " + productName + "</error>");
        }

        MappingConfigEntity entity = entityOpt.get();
        MappingConfig config = objectMapper.readValue(entity.getConfigJson(), MappingConfig.class);

        // 2. Parse JSON file
        Map<String, Object> jsonData = objectMapper.readValue(
            jsonFile.getInputStream(),
            new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() {}
        );

        // 3. Execute SOAP request and get both request & response
        Map<String, String> result = soapMappingService.executeSoapRequestWithDetails(config, jsonData);

        // 4. Build combined XML response showing both request and response
        String combinedXml = buildCombinedResponse(
            result.get("request"),
            result.get("response"),
            result.get("endpoint")
        );

        return ResponseEntity.ok()
            .contentType(new MediaType("text", "xml", StandardCharsets.UTF_8))
            .body(combinedXml);

    } catch (Exception e) {
        String errorXml = "<error>" +
            "<message>" + escapeXml(e.getMessage()) + "</message>" +
            "<type>" + e.getClass().getSimpleName() + "</type>" +
            "<stackTrace>" + escapeXml(getStackTraceAsString(e)) + "</stackTrace>" +
            "</error>";
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(errorXml);
    }
}

/**
 * Build combined XML showing both request and response
 */
private String buildCombinedResponse(String requestXml, String responseXml, String endpoint) {
    StringBuilder combined = new StringBuilder();
    combined.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
    combined.append("<SoapExecutionResult>\n");
    combined.append("  <Endpoint>").append(escapeXml(endpoint)).append("</Endpoint>\n");
    combined.append("  <Request><![CDATA[\n");
    combined.append(requestXml);
    combined.append("\n  ]]></Request>\n");
    combined.append("  <Response><![CDATA[\n");
    combined.append(responseXml);
    combined.append("\n  ]]></Response>\n");
    combined.append("</SoapExecutionResult>");
    return combined.toString();
}

// Helper method to escape XML special characters
private String escapeXml(String text) {
    if (text == null) return "";
    return text.replace("&", "&amp;")
               .replace("<", "&lt;")
               .replace(">", "&gt;")
               .replace("\"", "&quot;")
               .replace("'", "&apos;");
}

// Helper method to get stack trace as string
private String getStackTraceAsString(Exception e) {
    StringWriter sw = new StringWriter();
    PrintWriter pw = new PrintWriter(sw);
    e.printStackTrace(pw);
    return sw.toString();
}
```

Add these imports to `MappingController.java`:
```java
import java.io.StringWriter;
import java.io.PrintWriter;
```

### Add to SoapMappingService.java

Add the `executeSoapRequest` method to execute the SOAP call:

```java
/**
 * Execute SOAP request with mapping configuration and JSON data
 * Returns Map with "request", "response", and "endpoint" keys
 */
public Map<String, String> executeSoapRequestWithDetails(MappingConfig config, Map<String, Object> jsonData) throws Exception {
    // 1. Create XML from JSON using mapping
    String requestXml = createSoapXml(config, jsonData);

    // 2. Extract endpoint
    String endpoint = extractEndpointFromWsdlUrl(config.getWsdlUrl());

    // 3. Send SOAP request to endpoint
    String responseXml = sendSoapRequest(config.getWsdlUrl(), requestXml);

    // 4. Return both request and response
    Map<String, String> result = new HashMap<>();
    result.put("request", requestXml);
    result.put("response", responseXml);
    result.put("endpoint", endpoint);

    return result;
}

/**
 * Create SOAP XML from JSON data and mapping config
 */
private String createSoapXml(MappingConfig config, Map<String, Object> jsonData) throws Exception {
    DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
    DocumentBuilder builder = factory.newDocumentBuilder();
    Document document = builder.newDocument();

    // Create SOAP Envelope
    Element envelope = document.createElement("soap:Envelope");
    envelope.setAttribute("xmlns:soap", "http://schemas.xmlsoap.org/soap/envelope/");
    document.appendChild(envelope);

    Element body = document.createElement("soap:Body");
    envelope.appendChild(body);

    // Create root element (from first structure item or default)
    String rootName = "Request";
    if (!config.getStructure().isEmpty()) {
        String firstPath = config.getStructure().get(0).getPath();
        rootName = firstPath.split("\\.")[0];
    }
    Element root = document.createElement("ns3:" + rootName);
    root.setAttribute("xmlns:ns2", "http://www.csc.smart/msp/schemas/MSPContext");
    root.setAttribute("xmlns:ns3", "http://www.csc.smart/bo/schemas/POLNBCRTI");
    body.appendChild(root);

    // Add MSPContext if soapAuth is provided
    if (config.getSoapAuth() != null) {
        Element mspContext = document.createElement("ns2:MSPContext");

        Element userId = document.createElement("ns2:UserId");
        userId.setTextContent(config.getSoapAuth().getUserId() != null ? config.getSoapAuth().getUserId() : "");
        mspContext.appendChild(userId);

        Element userPassword = document.createElement("ns2:UserPassword");
        userPassword.setTextContent(config.getSoapAuth().getUserPassword() != null ? config.getSoapAuth().getUserPassword() : "");
        mspContext.appendChild(userPassword);

        Element requestParameters = document.createElement("ns2:RequestParameters");
        mspContext.appendChild(requestParameters);

        root.appendChild(mspContext);
    }

    // Step 1: Create all fields from structure with default values based on type
    for (StructureField field : config.getStructure()) {
        // Skip root element and parent container elements
        if (field.getPath() != null && !field.getPath().equals(rootName)) {
            String[] parts = field.getPath().split("\\.");
            // Only process leaf fields (fields without children)
            boolean isLeaf = true;
            for (StructureField other : config.getStructure()) {
                if (other.getParent() != null && other.getParent().equals(field.getPath())) {
                    isLeaf = false;
                    break;
                }
            }

            if (isLeaf && parts.length > 1) {
                // Get default value based on field type
                String defaultValue = getDefaultValueForType(field.getType());
                setXmlValue(root, field.getPath(), defaultValue);
            }
        }
    }

    // Step 2: Override with mapped values
    for (MappingConfig.Mapping mapping : config.getMapping()) {
        // Check condition first (if exists)
        if (mapping.getCondition() != null) {
            String conditionField = mapping.getCondition().getField();
            String conditionValue = mapping.getCondition().getEquals();

            // Get the value of condition field from JSON
            Object conditionFieldValue = getValueFromPath(jsonData, conditionField);

            // Skip this mapping if condition is not met
            if (conditionFieldValue == null || !conditionFieldValue.toString().trim().equals(conditionValue)) {
                // Condition not met - set empty string or skip
                setXmlValue(root, mapping.getDestination(), "");
                continue;
            }
        }

        // Get source value(s) - handle both List and single String
        List<String> sources = new ArrayList<>();
        Object sourceObj = mapping.getSource();

        if (sourceObj instanceof List) {
            // It's already a List
            List<?> sourceList = (List<?>) sourceObj;
            for (Object item : sourceList) {
                if (item instanceof String) {
                    sources.add((String) item);
                }
            }
        } else if (sourceObj instanceof String) {
            // It's a single String
            sources.add((String) sourceObj);
        }

        // Get values from JSON
        List<Object> values = new ArrayList<>();
        for (String source : sources) {
            Object v = getValueFromPath(jsonData, source);
            if (v != null) {
                values.add(v);
            }
        }

        // Apply transformation function if exists
        Object value = null;
        if (mapping.getFunction() != null && !mapping.getFunction().isEmpty()) {
            // Pass all values to function for processing (e.g., CONCAT)
            value = applyFunction(mapping.getFunction(), values);
        } else if (!values.isEmpty()) {
            // No function - use first value
            value = values.get(0);
        }

        // If no value from source and defaultValue exists, use defaultValue
        if (value == null && mapping.getDefaultValue() != null && !mapping.getDefaultValue().isEmpty()) {
            value = mapping.getDefaultValue();
        }

        // Set value in XML at destination path (replace empty string with actual value)
        if (value != null) {
            setXmlValue(root, mapping.getDestination(), value);
        }
    }

    // Convert Document to String
    return documentToString(document);
}

/**
 * Set value in XML document at specified path
 * This will update existing element or create new one
 */
private void setXmlValue(Element root, String path, Object value) {
    String[] parts = path.split("\\.");
    Element current = root;

    // Navigate/create path (skip root element name)
    for (int i = 1; i < parts.length - 1; i++) {
        String part = parts[i];

        // Handle array notation (e.g., "items.0")
        if (part.matches("\\d+")) {
            continue; // Skip array indices for now
        }

        // Find or create child element
        Element child = findOrCreateChild(current, part);
        current = child;
    }

    // Set final value (will update if element exists, create if not)
    String fieldName = parts[parts.length - 1];
    Element field = findOrCreateChild(current, fieldName);
    field.setTextContent(value != null ? value.toString() : "");
}

private Element findOrCreateChild(Element parent, String name) {
    NodeList children = parent.getElementsByTagName(name);
    if (children.getLength() > 0) {
        return (Element) children.item(0);
    }

    Element child = parent.getOwnerDocument().createElement(name);
    parent.appendChild(child);
    return child;
}

/**
 * Send SOAP request using HTTP client
 */
private String sendSoapRequest(String wsdlUrl, String soapXml) throws Exception {
    // Convert WSDL URL to SOAP endpoint
    // Example: http://host:port/service/WEB-INF/wsdl/Service.wsdl -> http://host:port/service
    String endpoint = extractEndpointFromWsdlUrl(wsdlUrl);

    HttpPost httpPost = new HttpPost(endpoint);
    httpPost.setHeader("Content-Type", "text/xml; charset=utf-8");
    httpPost.setHeader("SOAPAction", ""); // Set appropriate SOAPAction if needed

    StringEntity entity = new StringEntity(soapXml, StandardCharsets.UTF_8);
    httpPost.setEntity(entity);

    try (CloseableHttpClient httpClient = HttpClients.createDefault()) {
        HttpResponse response = httpClient.execute(httpPost);

        // Read response
        HttpEntity responseEntity = response.getEntity();
        String responseXml = EntityUtils.toString(responseEntity, StandardCharsets.UTF_8);

        return responseXml;
    }
}

/**
 * Extract SOAP endpoint from WSDL URL
 * Examples:
 *   http://host:port/service?wsdl -> http://host:port/service
 *   http://host:port/service/WEB-INF/wsdl/Service.wsdl -> http://host:port/service
 *   http://192.168.0.210:9081/POLNBAACTService/POLNBService/WEB-INF/wsdl/POLNBService.wsdl
 *     -> http://192.168.0.210:9081/POLNBAACTService/POLNBService
 */
private String extractEndpointFromWsdlUrl(String wsdlUrl) {
    String endpoint = wsdlUrl;

    // Remove ?wsdl or ?WSDL query parameter
    if (endpoint.contains("?wsdl") || endpoint.contains("?WSDL")) {
        endpoint = endpoint.substring(0, endpoint.indexOf("?"));
    }

    // Remove /WEB-INF/wsdl/xxx.wsdl path
    if (endpoint.contains("/WEB-INF/wsdl/")) {
        endpoint = endpoint.substring(0, endpoint.indexOf("/WEB-INF/wsdl/"));
    }

    // Remove trailing .wsdl file if exists
    if (endpoint.endsWith(".wsdl") || endpoint.endsWith(".WSDL")) {
        int lastSlash = endpoint.lastIndexOf("/");
        if (lastSlash > 0) {
            endpoint = endpoint.substring(0, lastSlash);
        }
    }

    return endpoint;
}

/**
 * Convert XML Document to String
 */
private String documentToString(Document document) throws Exception {
    TransformerFactory tf = TransformerFactory.newInstance();
    Transformer transformer = tf.newTransformer();
    transformer.setOutputProperty(OutputKeys.INDENT, "yes");
    transformer.setOutputProperty(OutputKeys.ENCODING, "UTF-8");
    transformer.setOutputProperty("{http://xml.apache.org/xslt}indent-amount", "2");

    StringWriter writer = new StringWriter();
    transformer.transform(new DOMSource(document), new StreamResult(writer));

    return writer.toString();
}

/**
 * Get value from JSON data using dot notation path
 * Example: "customer.address.city" -> jsonData.get("customer").get("address").get("city")
 */
private Object getValueFromPath(Map<String, Object> jsonData, String path) {
    if (path == null || path.isEmpty()) {
        return null;
    }

    String[] parts = path.split("\\.");
    Object current = jsonData;

    for (String part : parts) {
        if (current == null) {
            return null;
        }

        // Handle array index notation (e.g., "items.0")
        if (part.matches("\\d+")) {
            if (current instanceof List) {
                int index = Integer.parseInt(part);
                List<?> list = (List<?>) current;
                if (index >= 0 && index < list.size()) {
                    current = list.get(index);
                } else {
                    return null;
                }
            } else {
                return null;
            }
        }
        // Handle map/object notation
        else if (current instanceof Map) {
            Map<?, ?> map = (Map<?, ?>) current;
            current = map.get(part);
        } else {
            return null;
        }
    }

    return current;
}

/**
 * Apply transformation function to multiple values
 * Uses the same logic as DynamicXmlMapper.applyFunction
 * Supports CONCAT, CONDITION_MULTIPLE, DATE, etc.
 */
private Object applyFunction(String function, List<Object> values) {
    if (function == null || function.isEmpty() || values == null || values.isEmpty()) {
        return values.isEmpty() ? null : values.get(0);
    }

    String[] parts = function.split(":");
    String funcType = parts[0].toUpperCase();
    Object sourceValue = values.get(0);

    switch (funcType) {
        case "CONDITION":
            if (parts.length >= 3 && parts[2].equals("NOTEMPTY")) {
                return (sourceValue != null && !sourceValue.toString().isEmpty()) ? sourceValue : null;
            } else if (parts.length >= 3 && parts[2].equals("EMPTY")) {
                return (sourceValue == null || sourceValue.toString().isEmpty()) ? sourceValue : null;
            } else if (parts.length >= 5) {
                String checkValue = parts[2];
                String trueValue = parts[3];
                String falseValue = parts[4];
                return sourceValue.toString().trim().equals(checkValue) ? trueValue : falseValue;
            }
            break;

        case "CONDITION_MULTIPLE":
            if (parts.length >= 4) {
                String inputValue = sourceValue.toString().trim();
                for (int i = 2; i < parts.length - 1; i += 2) {
                    String checkValue = parts[i];
                    String resultValue = parts[i + 1];
                    if (inputValue.equals(checkValue)) {
                        return resultValue;
                    }
                }
                if (parts.length % 2 == 0) {
                    return parts[parts.length - 1];
                }
            }
            break;

        case "CONDITION_MULTIPLE_IGNORECASE":
            if (parts.length >= 4) {
                String inputValue = sourceValue.toString().trim().toLowerCase();
                for (int i = 2; i < parts.length - 1; i += 2) {
                    String checkValue = parts[i].toLowerCase();
                    String resultValue = parts[i + 1];
                    if (inputValue.equals(checkValue)) {
                        return resultValue;
                    }
                }
                if (parts.length % 2 == 0) {
                    return parts[parts.length - 1];
                }
            }
            break;

        case "CONCAT":
            if (parts.length >= 3) {
                String separator = parts[2];
                return values.stream()
                    .map(Object::toString)
                    .collect(java.util.stream.Collectors.joining(separator));
            }
            break;

        case "CONCAT_NOTEMPTY_SUBSTRING":
            if (parts.length >= 5) {
                String separator = parts[2];
                int start = Integer.parseInt(parts[3]);
                int length = Integer.parseInt(parts[4]);

                String concatenated = values.stream()
                    .filter(v -> v != null && !v.toString().trim().isEmpty())
                    .map(Object::toString)
                    .collect(java.util.stream.Collectors.joining(separator));

                if (concatenated.length() > 0) {
                    if (start >= concatenated.length()) {
                        return "";
                    }
                    int endIndex = Math.min(start + length, concatenated.length());
                    return concatenated.substring(start, endIndex);
                }
                return "";
            }
            break;

        case "DATE":
            if (parts.length >= 4) {
                String inputFormat = parts[2];
                String outputFormat = parts[3];
                return convertDateFormat(sourceValue.toString(), inputFormat, outputFormat);
            }
            break;

        case "NUMBER":
            if (parts.length >= 3) {
                int decimalPlaces = Integer.parseInt(parts[2]);
                return String.format("%." + decimalPlaces + "f", Double.parseDouble(sourceValue.toString()));
            }
            break;

        case "UPPER":
            return sourceValue.toString().toUpperCase();

        case "LOWER":
            return sourceValue.toString().toLowerCase();

        case "TRIM":
            return sourceValue.toString().trim();

        case "SUBSTRING":
            if (parts.length >= 4) {
                int start = Integer.parseInt(parts[2]);
                int length = Integer.parseInt(parts[3]);
                String str = sourceValue.toString();

                if (start >= str.length()) {
                    return "";
                }
                int endIndex = Math.min(start + length, str.length());
                return str.substring(start, endIndex);
            }
            break;

        case "DEFAULT":
            if (parts.length >= 3) {
                String defaultValue = parts[2];
                return (sourceValue == null || sourceValue.toString().isEmpty()) ? defaultValue : sourceValue;
            }
            break;

        case "SPLIT_LINE":
            // Format: SPLIT_LINE:source:lineNumber:lineLength
            // Example: SPLIT_LINE:source:1:60 (get first 60 chars)
            //          SPLIT_LINE:source:2:60 (get chars 60-120)
            if (parts.length >= 4) {
                int lineNumber = Integer.parseInt(parts[2]);
                int lineLength = Integer.parseInt(parts[3]);
                String text = sourceValue.toString();

                if (lineNumber < 1) {
                    return "";
                }

                int startPos = (lineNumber - 1) * lineLength;

                // Check if start position is beyond text length
                if (startPos >= text.length()) {
                    return "";
                }

                // Calculate end position safely
                int endPos = Math.min(startPos + lineLength, text.length());
                return text.substring(startPos, endPos);
            }
            break;
    }

    return sourceValue;
}

/**
 * Converts date format using SimpleDateFormat
 */
private String convertDateFormat(String dateValue, String inputFormat, String outputFormat) {
    if (dateValue == null || dateValue.trim().isEmpty()) {
        return "";
    }

    try {
        String inputPattern = convertToSimpleDateFormat(inputFormat);
        String outputPattern = convertToSimpleDateFormat(outputFormat);

        java.text.SimpleDateFormat inputFormatter = new java.text.SimpleDateFormat(inputPattern);
        inputFormatter.setLenient(false);
        java.util.Date date = inputFormatter.parse(dateValue.trim());

        java.text.SimpleDateFormat outputFormatter = new java.text.SimpleDateFormat(outputPattern);
        return outputFormatter.format(date);
    } catch (java.text.ParseException e) {
        System.err.println("Error converting date '" + dateValue + "': " + e.getMessage());
        return dateValue;
    }
}

/**
 * Convert custom format notation to SimpleDateFormat pattern
 */
private String convertToSimpleDateFormat(String format) {
    if (format == null || format.isEmpty()) {
        return "yyyy-MM-dd";
    }

    return format
        .replace("CCYY", "yyyy")
        .replace("YYYY", "yyyy")
        .replace("YY", "yy")
        .replace("DD", "dd")
        .replace("D", "d");
}

/**
 * OLD METHOD - Apply transformation function to a single value
 * Supports basic JavaScript-like functions
 * @deprecated Use applyFunction(String function, List<Object> values) instead
 */
@Deprecated
private Object applyFunctionOld(String function, Object value) {
    if (function == null || function.isEmpty() || value == null) {
        return value;
    }

    try {
        // Remove whitespace
        String func = function.trim();

        // Check for common transformations
        if (func.equals("toUpperCase()") || func.equals("value.toUpperCase()")) {
            return value.toString().toUpperCase();
        } else if (func.equals("toLowerCase()") || func.equals("value.toLowerCase()")) {
            return value.toString().toLowerCase();
        } else if (func.equals("trim()") || func.equals("value.trim()")) {
            return value.toString().trim();
        } else if (func.startsWith("substring(") || func.startsWith("value.substring(")) {
            // Extract substring arguments
            String argsStr = func.substring(func.indexOf("(") + 1, func.lastIndexOf(")"));
            String[] args = argsStr.split(",");

            if (args.length == 1) {
                int start = Integer.parseInt(args[0].trim());
                return value.toString().substring(start);
            } else if (args.length == 2) {
                int start = Integer.parseInt(args[0].trim());
                int end = Integer.parseInt(args[1].trim());
                return value.toString().substring(start, end);
            }
        } else if (func.startsWith("replace(") || func.startsWith("value.replace(")) {
            // Extract replace arguments: replace('old', 'new')
            String argsStr = func.substring(func.indexOf("(") + 1, func.lastIndexOf(")"));
            // Simple parsing for quoted strings
            String[] args = argsStr.split(",");
            if (args.length == 2) {
                String oldStr = args[0].trim().replaceAll("^['\"]|['\"]$", "");
                String newStr = args[1].trim().replaceAll("^['\"]|['\"]$", "");
                return value.toString().replace(oldStr, newStr);
            }
        } else if (func.contains("+")) {
            // String concatenation: value + ' suffix' or 'prefix ' + value
            String result = func
                .replace("value", value.toString())
                .replaceAll("'([^']*)'", "$1")  // Remove quotes
                .replaceAll("\"([^\"]*)\"", "$1")
                .replace("+", "")
                .trim();
            return result;
        } else if (func.matches(".*\\?.*:.*")) {
            // Ternary operator: value === 'something' ? 'yes' : 'no'
            // Simple evaluation (you may want to use a proper expression evaluator)
            String condition = func.substring(0, func.indexOf("?")).trim();
            String truePart = func.substring(func.indexOf("?") + 1, func.indexOf(":")).trim();
            String falsePart = func.substring(func.indexOf(":") + 1).trim();

            // Very basic condition evaluation
            boolean conditionResult = evaluateSimpleCondition(condition, value);

            String result = conditionResult ? truePart : falsePart;
            return result.replaceAll("^['\"]|['\"]$", ""); // Remove quotes
        }

        // If function not recognized, return original value
        return value;

    } catch (Exception e) {
        // If function application fails, return original value
        System.err.println("Error applying function '" + function + "': " + e.getMessage());
        return value;
    }
}

/**
 * Evaluate simple conditions like "value === 'text'" or "value !== ''"
 */
private boolean evaluateSimpleCondition(String condition, Object value) {
    condition = condition.replace("value", "").trim();

    if (condition.startsWith("===")) {
        String compareValue = condition.substring(3).trim().replaceAll("^['\"]|['\"]$", "");
        return value.toString().equals(compareValue);
    } else if (condition.startsWith("!==")) {
        String compareValue = condition.substring(3).trim().replaceAll("^['\"]|['\"]$", "");
        return !value.toString().equals(compareValue);
    } else if (condition.startsWith("==")) {
        String compareValue = condition.substring(2).trim().replaceAll("^['\"]|['\"]$", "");
        return value.toString().equals(compareValue);
    } else if (condition.startsWith("!=")) {
        String compareValue = condition.substring(2).trim().replaceAll("^['\"]|['\"]$", "");
        return !value.toString().equals(compareValue);
    }

    // Default to true if condition not recognized
    return true;
}

/**
 * Get default value based on XSD type
 * Used for unmapped fields to provide appropriate empty values
 */
private String getDefaultValueForType(String xsdType) {
    if (xsdType == null || xsdType.isEmpty() || xsdType.equals("complexType")) {
        return "";
    }

    String normalizedType = xsdType.toLowerCase();

    // String types
    if (normalizedType.contains("string")) {
        return "";
    }

    // Numeric types
    if (normalizedType.contains("decimal") || normalizedType.contains("double") ||
        normalizedType.contains("float")) {
        return "0.00";
    }

    if (normalizedType.contains("integer") || normalizedType.contains("int") ||
        normalizedType.contains("long") || normalizedType.contains("short")) {
        return "0";
    }

    // Date types (CCYY-MM-DD format)
    if (normalizedType.contains("date")) {
        return "9999-99-99";
    }

    // Boolean
    if (normalizedType.contains("boolean")) {
        return "false";
    }

    // Default
    return "";
}

/**
 * Parse XML structure and extract field types from XSD
 * This method reads an XML sample and infers types from the schema or content
 */
public List<StructureField> parseXmlStructure(String xmlContent) throws Exception {
    List<StructureField> fields = new ArrayList<>();

    DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
    factory.setNamespaceAware(true);
    DocumentBuilder builder = factory.newDocumentBuilder();
    Document document = builder.parse(new InputSource(new StringReader(xmlContent)));

    Element root = document.getDocumentElement();
    parseElement(root, null, "", fields);

    return fields;
}

/**
 * Recursively parse XML elements to build structure with types
 */
private void parseElement(Element element, String parentPath, String currentPath, List<StructureField> fields) {
    String elementName = element.getLocalName() != null ? element.getLocalName() : element.getNodeName();
    String fullPath = currentPath.isEmpty() ? elementName : currentPath + "." + elementName;

    NodeList children = element.getChildNodes();
    boolean hasChildElements = false;

    // Check if element has child elements
    for (int i = 0; i < children.getLength(); i++) {
        if (children.item(i) instanceof Element) {
            hasChildElements = true;
            break;
        }
    }

    if (hasChildElements) {
        // Complex type - has child elements
        StructureField field = new StructureField();
        field.setPath(fullPath);
        field.setName(elementName);
        field.setType("complexType");
        field.setParent(parentPath);
        fields.add(field);

        // Recursively parse children
        for (int i = 0; i < children.getLength(); i++) {
            if (children.item(i) instanceof Element) {
                parseElement((Element) children.item(i), fullPath, fullPath, fields);
            }
        }
    } else {
        // Leaf element - infer type from content or XSD type attribute
        String xsdType = element.getAttribute("type");
        if (xsdType == null || xsdType.isEmpty()) {
            // Try to infer from content
            String textContent = element.getTextContent();
            xsdType = inferTypeFromContent(textContent);
        } else {
            // Clean up XSD namespace prefix (xsd:string -> string)
            xsdType = xsdType.replaceAll("^[a-zA-Z]+:", "");
        }

        StructureField field = new StructureField();
        field.setPath(fullPath);
        field.setName(elementName);
        field.setType(xsdType);
        field.setParent(parentPath);
        fields.add(field);
    }
}

/**
 * Infer XSD type from element content
 */
private String inferTypeFromContent(String content) {
    if (content == null || content.trim().isEmpty()) {
        return "string"; // Default to string for empty content
    }

    content = content.trim();

    // Try to detect numeric types
    if (content.matches("^-?\\d+$")) {
        // Check if it fits in different integer types
        try {
            Long.parseLong(content);
            return "integer";
        } catch (NumberFormatException e) {
            return "string";
        }
    }

    if (content.matches("^-?\\d+\\.\\d+$")) {
        return "decimal";
    }

    // Try to detect date (YYYY-MM-DD or variations)
    if (content.matches("^\\d{4}-\\d{2}-\\d{2}.*")) {
        return "date";
    }

    // Try to detect boolean
    if (content.equalsIgnoreCase("true") || content.equalsIgnoreCase("false")) {
        return "boolean";
    }

    // Default to string
    return "string";
}
```

### Required Imports for SoapMappingService.java

Add these imports to your `SoapMappingService.java`:

```java
import org.apache.http.HttpEntity;
import org.apache.http.HttpResponse;
import org.apache.http.client.methods.HttpPost;
import org.apache.http.entity.StringEntity;
import org.apache.http.impl.client.CloseableHttpClient;
import org.apache.http.impl.client.HttpClients;
import org.apache.http.util.EntityUtils;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import org.xml.sax.InputSource;

import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.transform.OutputKeys;
import javax.xml.transform.Transformer;
import javax.xml.transform.TransformerFactory;
import javax.xml.transform.dom.DOMSource;
import javax.xml.transform.stream.StreamResult;
import java.io.StringReader;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
```

### Usage from UI

The React UI will call this endpoint when user clicks "Execute SOAP" button:

```javascript
// In apiService.js
export const executeSoap = async (productName, jsonData) => {
  const formData = new FormData();
  const jsonBlob = new Blob([JSON.stringify(jsonData, null, 2)], {
    type: 'application/json'
  });
  formData.append('jsonFile', jsonBlob, 'data.json');

  const response = await fetch(
    `${API_BASE_URL}/execute?productName=${encodeURIComponent(productName)}`,
    {
      method: 'POST',
      body: formData,
    }
  );

  return await response.text();
};
```

### Testing Execute Endpoint

```bash
# Create test JSON file
cat > test.json << 'EOF'
{
  "policyNumber": "POL123456",
  "customerName": "John Doe",
  "premium": 1500.00
}
EOF

# Execute SOAP request
curl -X POST "http://localhost:8085/stgbpm/api/execute?productName=Product%201" \
  -F "jsonFile=@test.json"
```

Expected Response:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <Response>
      <status>Success</status>
      <policyId>12345</policyId>
    </Response>
  </soap:Body>
</soap:Envelope>
```
