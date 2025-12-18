import React, { useState } from 'react';
import { RefreshCw, ChevronDown, ChevronRight, FileText, Search, X as XIcon } from 'lucide-react';
import { useDrop } from 'react-dnd';

const DestinationField = ({ field, mappings, onDrop, onRemoveMapping, onEditFunction, onRemoveSource, onDefaultValueChange, searchTerm, isHighlighted }) => {
  const mapping = mappings.find(m => m.destination === field.path);

  const [{ isOver }, drop] = useDrop(() => ({
    accept: 'SOURCE_FIELD',
    drop: (item) => onDrop(item, field),
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  }));

  const sources = mapping ? (Array.isArray(mapping.source) ? mapping.source : [mapping.source]) : [];
  const hasSourceMapping = mapping && sources.length > 0 && sources[0] !== null && sources[0] !== '';

  return (
    <div
      ref={drop}
      className={`
        p-2 border rounded transition-colors
        ${mapping ? 'bg-green-50 border-green-300' : 'bg-white border-gray-200'}
        ${isOver ? 'border-black border-2' : ''}
        ${isHighlighted ? 'ring-2 ring-yellow-400 bg-yellow-50' : ''}
      `}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="text-xs font-medium text-gray-700">{field.path}</div>
          <div className="text-xs text-gray-500">{field.type}</div>

          {/* Source mappings */}
          {hasSourceMapping && (
            <div className="mt-1 space-y-1">
              {sources.map((src, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="text-xs text-green-700 font-medium flex-1">
                    ← {src}
                  </div>
                  {sources.length > 1 && (
                    <button
                      onClick={() => onRemoveSource(mapping, src)}
                      className="px-1 py-0.5 text-xs text-red-600 hover:bg-red-100 rounded"
                      title="Remove this source"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              {mapping.function && (
                <div className="text-xs text-blue-600">
                  ƒ {mapping.function}
                </div>
              )}
            </div>
          )}

          {/* Default value input */}
          <div className="mt-2">
            <input
              type="text"
              placeholder="Default value..."
              value={mapping?.defaultValue || ''}
              onChange={(e) => onDefaultValueChange(field.path, e.target.value)}
              className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
              title="Set a default value for this field"
            />
            {mapping?.defaultValue && (
              <div className="text-xs text-purple-600 mt-0.5">
                Default: {mapping.defaultValue}
              </div>
            )}
          </div>
        </div>
        {mapping && hasSourceMapping && (
          <div className="flex gap-1">
            <button
              onClick={() => onEditFunction(mapping)}
              className="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Edit
            </button>
            <button
              onClick={() => onRemoveMapping(mapping)}
              className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
            >
              Remove
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const TreeNode = ({ node, level = 0, mappings, onDrop, onRemoveMapping, onEditFunction, onRemoveSource, onDefaultValueChange, searchTerm, highlightedPaths }) => {
  const [expanded, setExpanded] = useState(level < 2);

  const isHighlighted = highlightedPaths.has(node.path);

  if (node.fields && node.fields.length > 0) {
    return (
      <div className="ml-4">
        <div
          className={`flex items-center gap-2 py-1 cursor-pointer hover:bg-gray-100 px-2 rounded ${isHighlighted ? 'bg-yellow-100' : ''}`}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          <span className="text-sm font-medium">{node.name}</span>
          <span className="text-xs text-gray-500">({node.type})</span>
        </div>
        {expanded && (
          <div className="ml-2 space-y-2 mt-2">
            {node.fields.map((field, idx) => (
              <TreeNode
                key={idx}
                node={field}
                level={level + 1}
                mappings={mappings}
                onDrop={onDrop}
                onRemoveMapping={onRemoveMapping}
                onEditFunction={onEditFunction}
                onRemoveSource={onRemoveSource}
                onDefaultValueChange={onDefaultValueChange}
                searchTerm={searchTerm}
                highlightedPaths={highlightedPaths}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="ml-4">
      <DestinationField
        field={node}
        mappings={mappings}
        onDrop={onDrop}
        onRemoveMapping={onRemoveMapping}
        onEditFunction={onEditFunction}
        onRemoveSource={onRemoveSource}
        onDefaultValueChange={onDefaultValueChange}
        searchTerm={searchTerm}
        isHighlighted={isHighlighted}
      />
    </div>
  );
};

const DestinationPanel = ({
  wsdlUrl,
  onWsdlUrlChange,
  soapAuth,
  onSoapAuthChange,
  onSync,
  structure,
  loading,
  mappings,
  onDrop,
  onRemoveMapping,
  onEditFunction,
  onPasteXML,
  onRemoveSource,
  onDefaultValueChange
}) => {
  const [showPasteDialog, setShowPasteDialog] = useState(false);
  const [xmlText, setXmlText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchMode, setSearchMode] = useState('all'); // 'all' or 'mapped'

  const buildTree = (flatStructure) => {
    const tree = [];
    const map = {};

    console.log('Total flat structures:', flatStructure.length);

    // Count items by parent status
    const rootItems = flatStructure.filter(item => !item.parent || item.parent === null);
    const childItems = flatStructure.filter(item => item.parent && item.parent !== null);
    console.log('Root items (parent is null/undefined):', rootItems.length);
    console.log('Child items (has parent):', childItems.length);
    console.log('Sample root items:', rootItems.slice(0, 5).map(i => ({ path: i.path, parent: i.parent })));
    console.log('Sample child items:', childItems.slice(0, 5).map(i => ({ path: i.path, parent: i.parent })));

    // First pass: create all nodes (merge duplicates)
    flatStructure.forEach(item => {
      if (!map[item.path]) {
        map[item.path] = { ...item, fields: [] };
      }
    });

    console.log('Total nodes in map:', Object.keys(map).length);

    // Second pass: build parent-child relationships
    flatStructure.forEach(item => {
      const node = map[item.path];

      if (item.parent && map[item.parent]) {
        // Add to parent's fields if not already there
        if (!map[item.parent].fields.some(f => f.path === item.path)) {
          map[item.parent].fields.push(node);
        }
      } else if (!item.parent || item.parent === null) {
        // Root level - add if not already there
        if (!tree.some(t => t.path === item.path)) {
          tree.push(node);
        }
      } else {
        // Orphaned item (parent doesn't exist in map)
        console.log('Orphaned item (parent not found):', { path: item.path, parent: item.parent });
      }
    });

    console.log('Built tree (root nodes only):', tree.length, tree.map(t => t.path));
    return tree;
  };

  const handlePasteXML = () => {
    if (xmlText.trim()) {
      onPasteXML(xmlText);
      setXmlText('');
      setShowPasteDialog(false);
    }
  };

  // Get highlighted paths based on search
  const getHighlightedPaths = () => {
    const highlighted = new Set();

    if (!searchTerm.trim()) {
      return highlighted;
    }

    const searchLower = searchTerm.toLowerCase();

    // Helper function to check if path matches search term
    const pathMatches = (path) => {
      const pathLower = path.toLowerCase();

      // 1. Check if path contains search term
      if (pathLower.includes(searchLower)) {
        return true;
      }

      // 2. Check each part of the path (split by .)
      const pathParts = path.split('.');
      for (const part of pathParts) {
        if (part.toLowerCase().includes(searchLower)) {
          return true;
        }
      }

      // 3. Check if last part of path matches (most specific match)
      const lastPart = pathParts[pathParts.length - 1];
      if (lastPart.toLowerCase().includes(searchLower)) {
        return true;
      }

      return false;
    };

    if (searchMode === 'mapped') {
      // Search only in mapped fields (source paths)
      mappings.forEach(mapping => {
        const sources = Array.isArray(mapping.source) ? mapping.source : [mapping.source];

        // Check if any source matches the search term
        const matchesSource = sources.some(src => pathMatches(src));

        // Check if destination matches
        const matchesDestination = pathMatches(mapping.destination);

        if (matchesSource || matchesDestination) {
          highlighted.add(mapping.destination);
        }
      });
    } else {
      // Search all fields
      structure.forEach(field => {
        if (pathMatches(field.path) ||
            field.name.toLowerCase().includes(searchLower) ||
            field.type.toLowerCase().includes(searchLower)) {
          highlighted.add(field.path);
        }
      });
    }

    return highlighted;
  };

  const highlightedPaths = getHighlightedPaths();
  const tree = buildTree(structure);

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <div className="p-4 bg-white border-b border-gray-200">
        <h2 className="text-lg font-semibold mb-4">Destination (WSDL)</h2>

        <div className="flex gap-2 mb-2">
          <input
            type="text"
            placeholder="WSDL URL"
            value={wsdlUrl}
            onChange={(e) => onWsdlUrlChange(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm"
          />
          <button
            onClick={onSync}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded hover:bg-gray-800 disabled:bg-gray-400 text-sm"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Sync
          </button>
        </div>

        <div className="flex gap-2 mb-2">
          <input
            type="text"
            placeholder="SOAP User ID"
            value={soapAuth?.userId || ''}
            onChange={(e) => onSoapAuthChange({ ...soapAuth, userId: e.target.value })}
            className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm"
          />
          <input
            type="password"
            placeholder="SOAP Password"
            value={soapAuth?.userPassword || ''}
            onChange={(e) => onSoapAuthChange({ ...soapAuth, userPassword: e.target.value })}
            className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm"
          />
        </div>

        <button
          onClick={() => setShowPasteDialog(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 text-sm mb-3"
        >
          <FileText size={16} />
          Paste XML Structure
        </button>

        {/* Search Box */}
        <div className="space-y-2">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search fields..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-9 py-2 border border-gray-300 rounded text-sm"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded"
              >
                <XIcon size={14} className="text-gray-400" />
              </button>
            )}
          </div>

          {/* Search Mode Toggle */}
          <div className="flex gap-2">
            <button
              onClick={() => setSearchMode('all')}
              className={`flex-1 px-3 py-1.5 text-xs rounded ${
                searchMode === 'all'
                  ? 'bg-black text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Fields
            </button>
            <button
              onClick={() => setSearchMode('mapped')}
              className={`flex-1 px-3 py-1.5 text-xs rounded ${
                searchMode === 'mapped'
                  ? 'bg-black text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Mapped Only
            </button>
          </div>

          {/* Search Results Count */}
          {searchTerm && (
            <div className="text-xs text-gray-600">
              {highlightedPaths.size} field(s) found
            </div>
          )}
        </div>
      </div>

      {showPasteDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold">Paste XML Structure</h3>
              <p className="text-xs text-gray-500 mt-1">
                Paste SOAP request/response XML to extract structure
              </p>
            </div>
            <div className="p-4">
              <textarea
                value={xmlText}
                onChange={(e) => setXmlText(e.target.value)}
                placeholder="<soapenv:Envelope>&#10;  <soapenv:Body>&#10;    <pol:POLNBCRTI_REC>&#10;      <S2465>&#10;        <CLTSEX>?</CLTSEX>&#10;      </S2465>&#10;    </pol:POLNBCRTI_REC>&#10;  </soapenv:Body>&#10;</soapenv:Envelope>"
                className="w-full h-96 px-3 py-2 border border-gray-300 rounded text-xs font-mono"
              />
            </div>
            <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200">
              <button
                onClick={() => {
                  setShowPasteDialog(false);
                  setXmlText('');
                }}
                className="px-4 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handlePasteXML}
                className="px-4 py-2 text-sm bg-black text-white rounded hover:bg-gray-800"
              >
                Parse XML
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4">
        {loading && (
          <div className="text-center text-gray-500 py-8">Loading WSDL structure...</div>
        )}
        {!loading && structure.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            Enter WSDL URL and click Sync to load structure
          </div>
        )}
        {!loading && tree.length > 0 && (
          <div className="space-y-2">
            {tree.map((node, idx) => (
              <TreeNode
                key={idx}
                node={node}
                mappings={mappings}
                onDrop={onDrop}
                onRemoveMapping={onRemoveMapping}
                onEditFunction={onEditFunction}
                onRemoveSource={onRemoveSource}
                onDefaultValueChange={onDefaultValueChange}
                searchTerm={searchTerm}
                highlightedPaths={highlightedPaths}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DestinationPanel;
