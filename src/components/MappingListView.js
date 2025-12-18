import { useState } from 'react';
import { Search, X as XIcon } from 'lucide-react';

const MappingListView = ({ mappings }) => {
  const [searchTerm, setSearchTerm] = useState('');

  // Filter mappings based on search term
  const filteredMappings = mappings.filter(mapping => {
    if (!searchTerm.trim()) return true;

    const searchLower = searchTerm.toLowerCase();
    const sources = Array.isArray(mapping.source) ? mapping.source : [mapping.source];

    // Check if any source matches
    const matchesSource = sources.some(src =>
      src.toLowerCase().includes(searchLower)
    );

    // Check if destination matches
    const matchesDestination = mapping.destination.toLowerCase().includes(searchLower);

    // Check if function matches
    const matchesFunction = mapping.function &&
      mapping.function.toLowerCase().includes(searchLower);

    return matchesSource || matchesDestination || matchesFunction;
  });

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <div className="p-4 bg-white border-b border-gray-200">
        <h2 className="text-lg font-semibold mb-4">Mapping View</h2>

        {/* Search Box */}
        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search mappings..."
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

        {/* Results Count */}
        <div className="text-sm text-gray-600">
          {filteredMappings.length} mapping(s) {searchTerm && `found`}
        </div>
      </div>

      {/* Mappings Table */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredMappings.length === 0 && !searchTerm && (
          <div className="text-center text-gray-500 py-8">
            No mappings configured yet. Switch to Edit mode to create mappings.
          </div>
        )}

        {filteredMappings.length === 0 && searchTerm && (
          <div className="text-center text-gray-500 py-8">
            No mappings found matching "{searchTerm}"
          </div>
        )}

        {filteredMappings.length > 0 && (
          <div className="space-y-3">
            {filteredMappings.map((mapping, idx) => {
              const sources = Array.isArray(mapping.source)
                ? mapping.source
                : [mapping.source];

              return (
                <div
                  key={idx}
                  className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      {/* Source Fields */}
                      <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase mb-1">
                          Source Field{sources.length > 1 ? 's' : ''}
                        </div>
                        <div className="space-y-1">
                          {sources.map((src, srcIdx) => (
                            <div
                              key={srcIdx}
                              className="text-sm font-medium text-blue-700 bg-blue-50 px-3 py-1 rounded"
                            >
                              {src}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Arrow */}
                      <div className="text-gray-400 text-sm">↓</div>

                      {/* Destination Field */}
                      <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase mb-1">
                          Destination Field
                        </div>
                        <div className="text-sm font-medium text-green-700 bg-green-50 px-3 py-1 rounded">
                          {mapping.destination}
                        </div>
                      </div>

                      {/* Function/Condition */}
                      {mapping.function && (
                        <div>
                          <div className="text-xs font-semibold text-gray-500 uppercase mb-1">
                            Transformation Function
                          </div>
                          <div className="text-sm font-mono text-purple-700 bg-purple-50 px-3 py-1 rounded">
                            {mapping.function}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MappingListView;
