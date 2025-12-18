# SOAP Mapping UI

A React-based visual interface for mapping JSON data to SOAP/WSDL XML structures with drag-and-drop functionality.

## Features

- **Product Tab Management**: Create, copy, and manage multiple product mappings
- **WSDL Integration**: Automatically parse WSDL structure from URL
- **JSON Import**: Drag & drop JSON files to populate source data
- **Visual Mapping**: Drag fields from source to destination to create mappings
- **Function Transformations**: Support for various data transformations including:
  - Conditional value mapping (e.g., MALE → M, FEMALE → F)
  - Date format conversions
  - String manipulations (uppercase, lowercase, trim, substring)
  - Number formatting
  - Default values
  - Concatenation
  - Empty/not-empty checks
- **API Integration**: Save and load mappings from backend API
- **Multiple Sources**: Support mapping multiple source fields to single destination

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

The application will open at [http://localhost:3000](http://localhost:3000)

## Usage

### 1. Create a Product Tab
- Click "+ New Product" to create a new mapping configuration
- Double-click or click edit icon to rename a product
- Use the copy icon to duplicate an existing product
- Click X to delete a product (minimum 1 required)

### 2. Load Source Data
**Left Panel - Source Data:**
- Drag and drop a JSON file onto the upload area
- OR manually add fields using the key/value inputs
- Fields will be displayed as draggable items
- Example JSON structure:
```json
{
  "Insured": {
    "Gender": "MALE",
    "CitizenId": "1234567890123",
    "PassportNo": ""
  }
}
```

### 3. Load WSDL Structure
**Right Panel - Destination:**
- Enter WSDL URL (e.g., `http://192.168.0.210:9081/POLNBAACTService/POLNBService/WEB-INF/wsdl/POLNBService.wsdl`)
- Click "Sync" to load the XML structure
- OR click "Paste XML Structure" to manually paste SOAP XML
- The tree structure will display all available fields with their types

### 4. Create Mappings
- Drag a field from the left panel
- Drop it onto a destination field on the right panel
- The mapping will be highlighted in green
- You can drag multiple sources to the same destination
- Click "Edit" to add transformation functions
- Click "Remove" to delete a mapping
- Click "×" next to a source to remove just that source (when multiple sources exist)

### 5. Add Transformations
Click "Edit" on any mapping to open the function editor:

**Available Functions:**
- **Condition: Value Mapping** - Map specific values
  - Example: `CONDITION:source:MALE:M:F`
  - If source = "MALE" → "M", else → "F"

- **Condition: Not Empty** - Only use if value exists
  - Example: `CONDITION:source:NOTEMPTY`

- **Date Format** - Convert date formats
  - Example: `DATE:source:YYYY-MM-DD:CCYYMMDD`

- **Number Format** - Format decimal places
  - Example: `NUMBER:source:2`

- **String Operations** - UPPER, LOWER, TRIM, SUBSTRING

- **Default Value** - Provide fallback
  - Example: `DEFAULT:source:N/A`

- **Concatenate** - Combine multiple fields
  - Example: `CONCAT:source: :field1,field2`

### 6. Save Mapping
- Click "Save Mapping" to save to API
- Mapping is automatically loaded when switching product tabs
- The saved format:
```json
{
  "product": "Product 1",
  "wsdlUrl": "http://example.com/service.wsdl",
  "sourceData": {...},
  "structure": [...],
  "mapping": [
    {
      "source": ["Insured.Gender"],
      "destination": "s2465.CLTSEX",
      "function": "CONDITION:source:MALE:M:F"
    },
    {
      "source": ["Insured.CitizenId"],
      "destination": "s2465.SECUITYNO",
      "function": "CONDITION:source:NOTEMPTY"
    }
  ]
}
```

## Tech Stack

- **React.js** - UI framework
- **TailwindCSS** - Styling
- **react-dnd** - Drag and drop functionality
- **fast-xml-parser** - WSDL/XML parsing
- **Lucide React** - Icons
- **Kanit Font** - Typography

## Development

### Project Structure
```
src/
├── components/
│   ├── ProductTabs.js       # Product tab management
│   ├── SourcePanel.js        # Left panel - JSON source
│   ├── DestinationPanel.js   # Right panel - WSDL structure
│   └── FunctionEditor.js     # Transformation function editor
├── services/
│   ├── wsdlParser.js         # WSDL parsing logic
│   └── apiService.js         # API integration
├── App.js                    # Main application
└── index.js                  # Application entry point
```

### Build for Production
```bash
npm run build
```

## API Endpoints

### GET /api/products/:name
Load mapping configuration for a product

**Response:**
```json
{
  "data": {
    "product": "Product 1",
    "wsdlUrl": "http://example.com/service.wsdl",
    "sourceData": {...},
    "structure": [...],
    "mapping": [...]
  }
}
```

### POST /api/products/:name
Save mapping configuration for a product

**Request Body:**
```json
{
  "product": "Product 1",
  "wsdlUrl": "http://example.com/service.wsdl",
  "sourceData": {...},
  "structure": [...],
  "mapping": [...]
}
```

## Java Backend Implementation

For complete Java implementation guide (dynamic XML mapping without WSDL recompilation), see [JAVA_IMPLEMENTATION.md](JAVA_IMPLEMENTATION.md)

## CORS Note

When fetching WSDL from external URLs, ensure the server supports CORS or use a proxy server for development.

## License

MIT
