import { XMLParser } from 'fast-xml-parser';

export const parseWSDL = async (wsdlUrl) => {
  try {
    // Check if we should use proxy (for development with CORS issues)
    const USE_PROXY = true; // Set to false if CORS is configured on server
    const PROXY_URL = 'http://localhost:3001?url=';

    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      removeNSPrefix: false, // Keep namespaces for import detection
    });

    const baseUrl = wsdlUrl.substring(0, wsdlUrl.lastIndexOf('/') + 1);
    const fetchedUrls = new Set(); // Track fetched URLs to avoid duplicates

    const allTypeDefinitions = {}; // Collect all type definitions across all XSDs
    const allElements = {}; // Collect all top-level elements

    // Recursive function to fetch XSD and all its imports
    const fetchXSDRecursively = async (xsdUrl) => {
      if (fetchedUrls.has(xsdUrl)) {
        console.log('Already fetched:', xsdUrl);
        return;
      }

      fetchedUrls.add(xsdUrl);
      console.log('Fetching XSD:', xsdUrl);

      try {
        const xsdFetchUrl = USE_PROXY ? PROXY_URL + encodeURIComponent(xsdUrl) : xsdUrl;
        const xsdResponse = await fetch(xsdFetchUrl, {
          headers: { 'Accept': 'application/xml, text/xml, */*' },
        });

        if (!xsdResponse.ok) {
          throw new Error(`HTTP ${xsdResponse.status}`);
        }

        const xsdText = await xsdResponse.text();
        const xsdParsed = parser.parse(xsdText);
        console.log('Parsed XSD:', xsdUrl);

        // Collect type definitions and elements
        collectTypesAndElements(xsdParsed, allTypeDefinitions, allElements);

        // Find imports in this XSD
        const xsdImports = findXSDImportsInSchema(xsdParsed);
        console.log(`Found ${xsdImports.length} imports in XSD:`, xsdUrl);

        // Recursively fetch all imports
        for (const imp of xsdImports) {
          const importUrl = resolveUrl(baseUrl, imp.schemaLocation);
          await fetchXSDRecursively(importUrl);
        }
      } catch (error) {
        console.warn('Failed to fetch XSD:', xsdUrl, error.message);
      }
    };

    // Fetch main WSDL
    const fetchUrl = USE_PROXY ? PROXY_URL + encodeURIComponent(wsdlUrl) : wsdlUrl;
    const response = await fetch(fetchUrl, {
      headers: { 'Accept': 'application/xml, text/xml, */*' },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const xmlText = await response.text();
    const parsed = parser.parse(xmlText);

    console.log('Parsed WSDL:', parsed);

    // Get imports from WSDL
    const wsdlImports = findXSDImports(parsed);
    console.log('Found XSD imports in WSDL:', wsdlImports);

    // Fetch all imports recursively
    for (const importItem of wsdlImports) {
      const xsdUrl = resolveUrl(baseUrl, importItem.schemaLocation);
      await fetchXSDRecursively(xsdUrl);
    }

    // Find SOAP operations and get request message elements
    const requestElements = findRequestElements(parsed);
    console.log('Request elements from WSDL operations:', requestElements);

    // Build structure ONLY for request elements
    const allStructures = [];
    for (const requestElement of requestElements) {
      const structures = buildStructureFromElement(requestElement, allTypeDefinitions, allElements);
      allStructures.push(...structures);
    }

    console.log('Total structures found:', allStructures.length);
    console.log('Combined structure:', allStructures);

    return allStructures;
  } catch (error) {
    console.error('Error parsing WSDL:', error);
    throw error;
  }
};

// Helper to resolve relative URLs
const resolveUrl = (baseUrl, relativePath) => {
  if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
    return relativePath;
  }
  return baseUrl + relativePath;
};

// Collect types and elements from XSD schema
const collectTypesAndElements = (xsdParsed, typeDefinitions, elements) => {
  const schema = xsdParsed.schema || xsdParsed['xsd:schema'] || xsdParsed['xs:schema'];
  if (!schema) return;

  // Collect complex types
  const complexTypes = Array.isArray(schema.complexType || schema['xsd:complexType'])
    ? (schema.complexType || schema['xsd:complexType'])
    : schema.complexType || schema['xsd:complexType'] ? [schema.complexType || schema['xsd:complexType']] : [];

  complexTypes.forEach(type => {
    const typeName = type['@_name'] || type['@_xsd:name'];
    if (typeName) {
      typeDefinitions[typeName] = type;
    }
  });

  // Collect top-level elements
  const schemaElements = Array.isArray(schema.element || schema['xsd:element'])
    ? (schema.element || schema['xsd:element'])
    : schema.element || schema['xsd:element'] ? [schema.element || schema['xsd:element']] : [];

  schemaElements.forEach(el => {
    const elName = el['@_name'] || el['@_xsd:name'];
    if (elName) {
      elements[elName] = el;
    }
  });
};

// Find request elements from WSDL operations
const findRequestElements = (parsed) => {
  const definitions = parsed.definitions || parsed['wsdl:definitions'];
  if (!definitions) return [];

  const portTypes = Array.isArray(definitions.portType || definitions['wsdl:portType'])
    ? (definitions.portType || definitions['wsdl:portType'])
    : definitions.portType || definitions['wsdl:portType'] ? [definitions.portType || definitions['wsdl:portType']] : [];

  const messages = Array.isArray(definitions.message || definitions['wsdl:message'])
    ? (definitions.message || definitions['wsdl:message'])
    : definitions.message || definitions['wsdl:message'] ? [definitions.message || definitions['wsdl:message']] : [];

  const requestElementNames = [];

  // Find operations and their input messages
  portTypes.forEach(portType => {
    const operations = Array.isArray(portType.operation || portType['wsdl:operation'])
      ? (portType.operation || portType['wsdl:operation'])
      : portType.operation || portType['wsdl:operation'] ? [portType.operation || portType['wsdl:operation']] : [];

    operations.forEach(op => {
      const input = op.input || op['wsdl:input'];
      if (input) {
        const inputMessage = input['@_message'] || input['@_wsdl:message'];
        if (inputMessage) {
          // Remove namespace prefix
          const messageName = extractType(inputMessage);

          // Find the message definition
          const message = messages.find(m =>
            (m['@_name'] || m['@_wsdl:name']) === messageName
          );

          if (message) {
            const part = message.part || message['wsdl:part'];
            if (part) {
              const parts = Array.isArray(part) ? part : [part];
              parts.forEach(p => {
                const elementName = p['@_element'] || p['@_wsdl:element'];
                if (elementName) {
                  requestElementNames.push(extractType(elementName));
                }
              });
            }
          }
        }
      }
    });
  });

  console.log('Found request element names:', requestElementNames);
  return requestElementNames;
};

// Build structure from a specific element
const buildStructureFromElement = (elementName, typeDefinitions, elements) => {
  const element = elements[elementName];
  if (!element) {
    console.warn('Element not found:', elementName);
    return [];
  }

  const structures = [];
  const elType = element['@_type'] || element['@_xsd:type'];

  // Add the root element
  structures.push({
    path: elementName,
    type: elType ? extractType(elType) : 'complexType',
    name: elementName,
    parent: null,
  });

  // Expand its structure
  if (element.complexType || element['xsd:complexType']) {
    const inlineFields = expandInlineComplexTypeNew(element, elementName, typeDefinitions);
    structures.push(...inlineFields);
  } else if (elType) {
    const nestedFields = expandTypeNew(elType, elementName, typeDefinitions);
    structures.push(...nestedFields);
  }

  return structures;
};

// Expand type (without field filtering)
const expandTypeNew = (typeName, parentPath, typeDefinitions, depth = 0, visited = new Set()) => {
  if (depth > 10) return [];
  if (visited.has(typeName)) return [];

  visited.add(typeName);

  const typeNameWithoutNs = extractType(typeName);
  const typeDef = typeDefinitions[typeNameWithoutNs];

  if (!typeDef) return [];

  const fields = [];
  const sequence = typeDef.sequence || typeDef['xsd:sequence'];
  const all = typeDef.all || typeDef['xsd:all'];
  const choice = typeDef.choice || typeDef['xsd:choice'];

  [sequence, all, choice].forEach(group => {
    if (!group) return;

    const groupElements = Array.isArray(group.element || group['xsd:element'])
      ? (group.element || group['xsd:element'])
      : group.element || group['xsd:element'] ? [group.element || group['xsd:element']] : [];

    groupElements.forEach(el => {
      const elName = el['@_name'] || el['@_xsd:name'];
      const elType = el['@_type'] || el['@_xsd:type'];

      // Skip if no element name
      if (!elName) return;

      const currentPath = parentPath ? `${parentPath}.${elName}` : elName;

      fields.push({
        path: currentPath,
        type: elType ? extractType(elType) : 'string',
        name: elName,
        parent: parentPath,
      });

      // Recursively expand
      if (elType) {
        const nestedFields = expandTypeNew(elType, currentPath, typeDefinitions, depth + 1, new Set(visited));
        fields.push(...nestedFields);
      }
    });
  });

  return fields;
};

// Expand inline complexType (without field filtering)
const expandInlineComplexTypeNew = (element, parentPath, typeDefinitions, depth = 0) => {
  if (depth > 10) return [];

  const fields = [];
  const complexType = element.complexType || element['xsd:complexType'];

  if (complexType) {
    const sequence = complexType.sequence || complexType['xsd:sequence'];
    const all = complexType.all || complexType['xsd:all'];
    const choice = complexType.choice || complexType['xsd:choice'];

    [sequence, all, choice].forEach(group => {
      if (!group) return;

      const groupElements = Array.isArray(group.element || group['xsd:element'])
        ? (group.element || group['xsd:element'])
        : group.element || group['xsd:element'] ? [group.element || group['xsd:element']] : [];

      groupElements.forEach(el => {
        const elName = el['@_name'] || el['@_xsd:name'];
        const elType = el['@_type'] || el['@_xsd:type'];

        // Skip if no element name
        if (!elName) return;

        const currentPath = parentPath ? `${parentPath}.${elName}` : elName;

        fields.push({
          path: currentPath,
          type: elType ? extractType(elType) : 'complexType',
          name: elName,
          parent: parentPath,
        });

        // Recursively expand
        if (el.complexType || el['xsd:complexType']) {
          const inlineFields = expandInlineComplexTypeNew(el, currentPath, typeDefinitions, depth + 1);
          fields.push(...inlineFields);
        } else if (elType) {
          const typeFields = expandTypeNew(elType, currentPath, typeDefinitions, depth + 1);
          fields.push(...typeFields);
        }
      });
    });
  }

  return fields;
};

// Find XSD import statements in WSDL
const findXSDImports = (parsed) => {
  const imports = [];
  const definitions = parsed.definitions || parsed['wsdl:definitions'];

  if (!definitions) return imports;

  const types = definitions.types || definitions['wsdl:types'];
  if (!types) return imports;

  const schemas = Array.isArray(types.schema || types['xsd:schema'])
    ? (types.schema || types['xsd:schema'])
    : [(types.schema || types['xsd:schema'])];

  schemas.forEach(schema => {
    if (!schema) return;

    const schemaImports = Array.isArray(schema.import || schema['xsd:import'])
      ? (schema.import || schema['xsd:import'])
      : [(schema.import || schema['xsd:import'])];

    schemaImports.forEach(imp => {
      if (imp && (imp['@_schemaLocation'] || imp['@_xsd:schemaLocation'])) {
        imports.push({
          namespace: imp['@_namespace'] || imp['@_xsd:namespace'],
          schemaLocation: imp['@_schemaLocation'] || imp['@_xsd:schemaLocation'],
        });
      }
    });
  });

  return imports;
};

// Find XSD import statements within an XSD schema file
const findXSDImportsInSchema = (xsdParsed) => {
  const imports = [];
  const schema = xsdParsed.schema || xsdParsed['xsd:schema'] || xsdParsed['xs:schema'];

  if (!schema) return imports;

  // Handle both single import and array of imports
  const schemaImports = Array.isArray(schema.import || schema['xsd:import'] || schema['xs:import'])
    ? (schema.import || schema['xsd:import'] || schema['xs:import'])
    : (schema.import || schema['xsd:import'] || schema['xs:import'])
      ? [schema.import || schema['xsd:import'] || schema['xs:import']]
      : [];

  schemaImports.forEach(imp => {
    if (imp && (imp['@_schemaLocation'] || imp['@_xsd:schemaLocation'] || imp['@_xs:schemaLocation'])) {
      imports.push({
        namespace: imp['@_namespace'] || imp['@_xsd:namespace'] || imp['@_xs:namespace'],
        schemaLocation: imp['@_schemaLocation'] || imp['@_xsd:schemaLocation'] || imp['@_xs:schemaLocation'],
      });
    }
  });

  return imports;
};

// Extract structure from XSD schema (with nested expansion)
const extractFromXSDSchema = (xsdParsed, sharedTypeDefinitions = {}) => {
  const schema = xsdParsed.schema || xsdParsed['xsd:schema'] || xsdParsed['xs:schema'];
  if (!schema) {
    console.warn('No schema found in XSD');
    return { structures: [], typeDefinitions: {} };
  }

  console.log('Extracting from XSD schema:', schema);

  // Extract complex types as type definitions (not as structures yet)
  const complexTypes = Array.isArray(schema.complexType || schema['xsd:complexType'])
    ? (schema.complexType || schema['xsd:complexType'])
    : schema.complexType || schema['xsd:complexType'] ? [schema.complexType || schema['xsd:complexType']] : [];

  const typeDefinitions = {};

  complexTypes.forEach(type => {
    const typeName = type['@_name'] || type['@_xsd:name'];
    typeDefinitions[typeName] = type;
  });

  // Extract top-level elements (these are the root elements like POLNBCRTI_REC)
  const elements = Array.isArray(schema.element || schema['xsd:element'])
    ? (schema.element || schema['xsd:element'])
    : schema.element || schema['xsd:element'] ? [schema.element || schema['xsd:element']] : [];

  const structures = [];

  // List of field names to skip (common error/metadata fields)
  const skipFieldNames = [
    'STATUS', 'OBJECT_ID', 'VERB_ID', 'PROGRAM', 'ENTITY', 'ENTITY_ID',
    'HTTP_STATUS', 'REASON', 'ERROR_DESC', 'ERROR_EROR', 'ERROR_FIELD',
    'ERROR_OCCUR', 'FIELD'
  ];

  // Recursive function to expand a type into fields
  const expandType = (typeName, parentPath = null, depth = 0, visited = new Set()) => {
    if (depth > 10) return []; // Prevent infinite recursion
    if (visited.has(typeName)) return []; // Prevent circular references

    visited.add(typeName);

    const typeNameWithoutNs = extractType(typeName);

    // Look in both local and shared type definitions
    const typeDef = typeDefinitions[typeNameWithoutNs] || sharedTypeDefinitions[typeNameWithoutNs];

    if (!typeDef) {
      // It's a primitive type or not found
      return [];
    }

    const fields = [];
    const sequence = typeDef.sequence || typeDef['xsd:sequence'];
    const all = typeDef.all || typeDef['xsd:all'];
    const choice = typeDef.choice || typeDef['xsd:choice'];

    [sequence, all, choice].forEach(group => {
      if (!group) return;

      const groupElements = Array.isArray(group.element || group['xsd:element'])
        ? (group.element || group['xsd:element'])
        : group.element || group['xsd:element'] ? [group.element || group['xsd:element']] : [];

      groupElements.forEach(el => {
        const elName = el['@_name'] || el['@_xsd:name'];
        const elType = el['@_type'] || el['@_xsd:type'];
        const currentPath = parentPath ? `${parentPath}.${elName}` : elName;

        // Skip common error/metadata fields
        if (skipFieldNames.includes(elName)) {
          console.log('Skipping field:', currentPath);
          return;
        }

        fields.push({
          path: currentPath,
          type: extractType(elType),
          name: elName,
          parent: parentPath,
        });

        // Recursively expand if this element has a complex type
        const nestedFields = expandType(elType, currentPath, depth + 1, new Set(visited));
        fields.push(...nestedFields);
      });
    });

    return fields;
  };

  // Recursive function to expand inline complexType
  const expandInlineComplexType = (element, parentPath = null, depth = 0) => {
    if (depth > 10) return [];

    const fields = [];
    const complexType = element.complexType || element['xsd:complexType'];

    if (complexType) {
      const sequence = complexType.sequence || complexType['xsd:sequence'];
      const all = complexType.all || complexType['xsd:all'];
      const choice = complexType.choice || complexType['xsd:choice'];

      [sequence, all, choice].forEach(group => {
        if (!group) return;

        const groupElements = Array.isArray(group.element || group['xsd:element'])
          ? (group.element || group['xsd:element'])
          : group.element || group['xsd:element'] ? [group.element || group['xsd:element']] : [];

        groupElements.forEach(el => {
          const elName = el['@_name'] || el['@_xsd:name'];
          const elType = el['@_type'] || el['@_xsd:type'];
          const elRef = el['@_ref'] || el['@_xsd:ref'];
          const currentPath = parentPath ? `${parentPath}.${elName || extractType(elRef)}` : (elName || extractType(elRef));

          // Skip common error/metadata fields
          if (skipFieldNames.includes(elName)) {
            console.log('Skipping inline field:', currentPath);
            return;
          }

          fields.push({
            path: currentPath,
            type: elType ? extractType(elType) : 'complexType',
            name: elName || extractType(elRef),
            parent: parentPath,
          });

          // Check if this element has inline complexType
          if (el.complexType || el['xsd:complexType']) {
            const inlineFields = expandInlineComplexType(el, currentPath, depth + 1);
            fields.push(...inlineFields);
          } else if (elType) {
            // It has a type reference - try to expand it
            const typeFields = expandType(elType, currentPath, depth + 1);
            fields.push(...typeFields);
          }
        });
      });
    }

    return fields;
  };

  // Filter out standalone/shared elements - we only want actual message structures
  // Heuristic: Skip elements that are likely shared types (common error fields, etc.)
  const skipNames = [
    'RequestParameter', 'RequestParameters', 'UserId', 'UserPassword',
    'ERROR_DESC', 'ERROR_EROR', 'FIELD', 'STATUS', 'OBJECT_ID', 'VERB_ID',
    'PROGRAM', 'ENTITY', 'ENTITY_ID', 'HTTP_STATUS', 'REASON',
    'ERROR_FIELD', 'ERROR_OCCUR', 'MSPContext', 'Header', 'Headers'
  ];

  // Process only top-level elements (root elements)
  // Filter to keep only elements that look like actual SOAP message types
  const filteredElements = elements.filter(el => {
    const elName = el['@_name'] || el['@_xsd:name'];

    // Skip common shared types
    if (skipNames.includes(elName)) {
      console.log('Skipping shared type element:', elName);
      return false;
    }

    // Keep elements that end with common SOAP message suffixes
    const keepSuffixes = ['_REC', '_RECORD', 'Request', 'Response', 'Message', 'Type'];
    const hasValidSuffix = keepSuffixes.some(suffix => elName.endsWith(suffix));

    // Or keep if it has a type reference (likely a proper message structure)
    const hasTypeRef = !!(el['@_type'] || el['@_xsd:type'] || el.complexType || el['xsd:complexType']);

    return hasValidSuffix || hasTypeRef;
  });

  console.log('Filtered elements:', filteredElements.map(el => el['@_name'] || el['@_xsd:name']));

  filteredElements.forEach(el => {
    const elName = el['@_name'] || el['@_xsd:name'];
    const elType = el['@_type'] || el['@_xsd:type'];

    // Add the root element
    structures.push({
      path: elName,
      type: elType ? extractType(elType) : 'complexType',
      name: elName,
      parent: null,
    });

    // Check if element has inline complexType
    if (el.complexType || el['xsd:complexType']) {
      const inlineFields = expandInlineComplexType(el, elName);
      structures.push(...inlineFields);
    } else if (elType) {
      // Expand its nested structure by type reference
      const nestedFields = expandType(elType, elName);
      structures.push(...nestedFields);
    }
  });

  console.log('Extracted XSD structures:', structures);
  return { structures, typeDefinitions };
};

const extractStructure = (parsed) => {
  const definitions = parsed.definitions;
  const types = definitions?.types?.schema;

  if (!types) return [];

  const complexTypes = Array.isArray(types.complexType)
    ? types.complexType
    : types.complexType ? [types.complexType] : [];

  const simpleTypes = Array.isArray(types.simpleType)
    ? types.simpleType
    : types.simpleType ? [types.simpleType] : [];

  const elements = Array.isArray(types.element)
    ? types.element
    : types.element ? [types.element] : [];

  const structure = [];

  complexTypes.forEach(type => {
    const typeName = type['@_name'];
    const sequence = type.sequence;

    if (sequence && sequence.element) {
      const elements = Array.isArray(sequence.element)
        ? sequence.element
        : [sequence.element];

      const fields = elements.map(el => ({
        name: el['@_name'],
        type: extractType(el['@_type']),
        minOccurs: el['@_minOccurs'],
        maxOccurs: el['@_maxOccurs'],
        nillable: el['@_nillable'],
      }));

      structure.push({
        name: typeName,
        type: 'complexType',
        fields: fields,
      });
    }
  });

  simpleTypes.forEach(type => {
    const typeName = type['@_name'];
    structure.push({
      name: typeName,
      type: 'simpleType',
      baseType: type.restriction?.['@_base'],
    });
  });

  elements.forEach(el => {
    structure.push({
      name: el['@_name'],
      type: 'element',
      dataType: extractType(el['@_type']),
    });
  });

  return structure;
};

const extractType = (typeString) => {
  if (!typeString) return 'string';
  const parts = typeString.split(':');
  const cleanType = parts.length > 1 ? parts[1] : parts[0];

  // Map XSD types to more specific types
  const typeMapping = {
    'string': 'string',
    'int': 'integer',
    'integer': 'integer',
    'long': 'integer',
    'short': 'integer',
    'byte': 'integer',
    'positiveInteger': 'integer',
    'nonNegativeInteger': 'integer',
    'decimal': 'decimal',
    'float': 'decimal',
    'double': 'decimal',
    'boolean': 'boolean',
    'date': 'date',
    'dateTime': 'date',
    'time': 'time',
  };

  return typeMapping[cleanType] || cleanType;
};

export const flattenStructure = (structure, prefix = '') => {
  const flattened = [];

  structure.forEach(item => {
    if (item.type === 'complexType' && item.fields) {
      item.fields.forEach(field => {
        const fullPath = prefix ? `${prefix}.${field.name}` : field.name;
        flattened.push({
          path: fullPath,
          type: field.type,
          name: field.name,
          parent: prefix || null,
        });

        const nestedType = structure.find(s => s.name === field.type);
        if (nestedType && nestedType.type === 'complexType') {
          flattened.push(...flattenStructure([nestedType], fullPath));
        }
      });
    } else {
      const fullPath = prefix ? `${prefix}.${item.name}` : item.name;
      flattened.push({
        path: fullPath,
        type: item.dataType || item.baseType || 'string',
        name: item.name,
        parent: prefix || null,
      });
    }
  });

  return flattened;
};

// Parse XML structure from SOAP example
export const parseXMLStructure = (xmlText) => {
  try {
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      removeNSPrefix: true,
      commentPropName: '#comment',
      ignoreDeclaration: true,
      trimValues: true,
    });

    const parsed = parser.parse(xmlText);
    console.log('Parsed XML:', parsed);

    // Extract structure from XML
    const structure = extractFromXML(parsed);
    console.log('Extracted XML structure:', structure);

    if (structure.length === 0) {
      throw new Error('No structure found in XML. Please check if XML contains valid elements.');
    }

    return structure;
  } catch (error) {
    console.error('Error parsing XML:', error);

    // Provide more detailed error message
    let errorMessage = 'Failed to parse XML: ';

    if (error.message.includes('InvalidCharacterError')) {
      errorMessage += 'Invalid characters found in XML';
    } else if (error.message.includes('not well-formed')) {
      errorMessage += 'XML is not well-formed. Check for unclosed tags or invalid syntax';
    } else if (error.message.includes('No structure found')) {
      errorMessage += 'No structure found in XML';
    } else {
      errorMessage += error.message || 'Unknown error occurred';
    }

    throw new Error(errorMessage);
  }
};

const extractFromXML = (obj, prefix = '', parentPath = null, maxDepth = 20) => {
  const flattened = [];
  const visited = new Set();

  const processObject = (obj, path, parent, depth = 0) => {
    // Prevent infinite recursion
    if (depth > maxDepth) {
      console.warn('Max depth reached at path:', path);
      return [];
    }

    // Create a unique key for cycle detection
    const objKey = JSON.stringify(obj);
    if (visited.has(objKey)) {
      console.warn('Circular reference detected at:', path);
      return [];
    }
    visited.add(objKey);

    const results = [];

    Object.keys(obj).forEach(key => {
      // Skip XML declaration, attributes, and comments
      if (key.startsWith('@_') || key === '?xml' || key === '#comment') return;

      const currentPath = path ? `${path}.${key}` : key;
      const value = obj[key];

      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        const valueKeys = Object.keys(value).filter(k => !k.startsWith('@_') && k !== '#comment');

        // Check if it's an empty object or only has attributes (represents leaf node)
        if (valueKeys.length === 0) {
          // It's a leaf element - add as field
          results.push({
            path: currentPath,
            type: 'string',
            name: key,
            parent: parent,
          });
        } else {
          // It's a nested object - process recursively
          const nested = processObject(value, currentPath, path || null, depth + 1);
          results.push(...nested);
        }
      } else if (typeof value === 'string' || value === undefined || value === null || value === '') {
        // It's a leaf node (field)
        results.push({
          path: currentPath,
          type: inferType(value),
          name: key,
          parent: parent,
        });
      }
    });

    return results;
  };

  const result = processObject(obj, prefix, parentPath, 0);
  flattened.push(...result);

  return flattened;
};

const inferType = (value) => {
  if (value === undefined || value === null || value === '' || value === '?') {
    return 'string'; // Default to string for empty or placeholder values
  }

  const strValue = String(value).trim();

  // Check for integer
  if (/^-?\d+$/.test(strValue)) {
    return 'integer';
  }

  // Check for decimal
  if (/^-?\d+\.\d+$/.test(strValue)) {
    return 'decimal';
  }

  // Check for boolean
  if (strValue === 'true' || strValue === 'false') {
    return 'boolean';
  }

  // Check for date patterns (YYYY-MM-DD or similar)
  if (/^\d{4}-\d{2}-\d{2}/.test(strValue)) {
    return 'date';
  }

  // Default to string
  return 'string';
};
