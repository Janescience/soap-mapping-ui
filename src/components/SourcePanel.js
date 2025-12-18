import React, { useState } from 'react';
import { Upload, Plus, Trash2, Search } from 'lucide-react';
import { useDrag } from 'react-dnd';

const DraggableField = ({ field, path, onUpdate }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'SOURCE_FIELD',
    item: { path, value: field.value, type: 'source' },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  const handleValueChange = (e) => {
    // Basic type inference
    let value = e.target.value;
    if (!isNaN(value) && value.trim() !== '') {
      // It's a number
      value = Number(value);
    } else if (value.toLowerCase() === 'true') {
      value = true;
    } else if (value.toLowerCase() === 'false') {
      value = false;
    }
    onUpdate(path, value);
  };

  return (
    <div
      ref={drag}
      className={`
        p-2 bg-white border border-gray-200 rounded cursor-move hover:bg-gray-50
        ${isDragging ? 'opacity-50' : 'opacity-100'}
      `}
    >
      <div className="text-xs font-medium text-gray-700">{path}</div>
      <input
        type="text"
        value={field.value !== null && field.value !== undefined ? String(field.value) : ''}
        onChange={handleValueChange}
        onMouseDown={(e) => e.stopPropagation()} // Prevent drag from starting on input click
        className="mt-1 w-full text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded px-1 py-0.5"
        placeholder="value"
      />
    </div>
  );
};

const SourcePanel = ({ sourceData, onSourceDataChange }) => {
  const [dragActive, setDragActive] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'application/json') {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const json = JSON.parse(event.target.result);
            onSourceDataChange(json);
          } catch (error) {
            alert('Invalid JSON file');
          }
        };
        reader.readAsText(file);
      } else {
        alert('Please drop a JSON file');
      }
    }
  };

  const parsePath = (path) => {
    // This regex splits a path by dots or by brackets, capturing the content inside brackets.
    // e.g., 'a.b[0].c' becomes ['a', 'b', '0', 'c']
    return path.replace(/\\[(\\d+)\\]/g, '.$1').split('.');
  }

  const updateSourceDataByPath = (operation) => {
    try {
      const newData = JSON.parse(JSON.stringify(sourceData));
      operation(newData);
      onSourceDataChange(newData);
    } catch (e) {
      console.error("Failed to update source data. Ensure it's a valid JSON object.", e);
    }
  };

  const handleAddField = () => {
    if (newKey.trim()) {
      updateSourceDataByPath(newData => {
        const keys = parsePath(newKey);
        let current = newData;
        for (let i = 0; i < keys.length - 1; i++) {
          const key = keys[i];
          const nextKey = keys[i+1];
          const isNextKeyArrayIndex = !isNaN(parseInt(nextKey, 10));

          if (!current[key] || typeof current[key] !== 'object') {
             if (isNextKeyArrayIndex) {
                current[key] = [];
             } else {
                current[key] = {};
             }
          }
          current = current[key];
        }
        current[keys[keys.length - 1]] = newValue;
      });
      setNewKey('');
      setNewValue('');
    }
  };

  const handleDeleteField = (path) => {
    updateSourceDataByPath(newData => {
      const keys = parsePath(path);
      let current = newData;
      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) return; // Path doesn't exist, nothing to delete
        current = current[keys[i]];
      }
      const finalKey = keys[keys.length - 1];
      if (Array.isArray(current)) {
        current.splice(parseInt(finalKey, 10), 1);
      } else {
        delete current[finalKey];
      }
    });
  };

  const handleUpdateField = (path, value) => {
    updateSourceDataByPath(newData => {
      const keys = parsePath(path);
      let current = newData;
      for (let i = 0; i < keys.length - 1; i++) {
         const key = keys[i];
        if (!current[key]) {
          // If path doesn't exist, create it.
          const nextKey = keys[i+1];
          const isNextKeyArrayIndex = !isNaN(parseInt(nextKey, 10));
           if (isNextKeyArrayIndex) {
              current[key] = [];
           } else {
              current[key] = {};
           }
        }
        current = current[key];
      }
      current[keys[keys.length - 1]] = value;
    });
  };

  const flattenObject = (obj, prefix = '') => {
    const flattened = {};
    if (typeof obj !== 'object' || obj === null) return flattened;

    Object.keys(obj).forEach((key) => {
      const path = prefix ? `${prefix}.${key}` : key;
      const value = obj[key];

      if (Array.isArray(value)) {
        if (value.length === 0) {
            flattened[path] = { value: [] };
        } else {
            value.forEach((item, index) => {
                const arrayPath = `${path}.${index}`; // Use dot notation for arrays
                if (typeof item === 'object' && item !== null) {
                    Object.assign(flattened, flattenObject(item, arrayPath));
                }
                else {
                    flattened[arrayPath] = { value: item };
                }
            });
        }
      } else if (typeof value === 'object' && value !== null) {
        const nestedKeys = Object.keys(value);
        if (nestedKeys.length === 0) {
            flattened[path] = { value: {} };
        } else {
            Object.assign(flattened, flattenObject(value, path));
        }
      } else {
        flattened[path] = { value: value };
      }
    });

    return flattened;
  };
  
  const flattenedData = flattenObject(sourceData);

  const filteredPaths = Object.keys(flattenedData).filter((path) =>
    path.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <div className="p-4 bg-white border-b border-gray-200">
        <h2 className="text-lg font-semibold mb-4">Source Data</h2>

        <div
          className={`
            border-2 border-dashed rounded-lg p-8 text-center transition-colors
            ${dragActive ? 'border-black bg-gray-50' : 'border-gray-300'}
          `}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <Upload className="mx-auto mb-2 text-gray-400" size={32} />
          <p className="text-sm text-gray-600">Drag & drop JSON file here</p>
        </div>

        <div className="mt-4 space-y-2">
          <input
            type="text"
            placeholder="Key (e.g., Insured.Gender)"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
          />
          <input
            type="text"
            placeholder="Value"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
          />
          <button
            onClick={handleAddField}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-black text-white rounded hover:bg-gray-800 text-sm"
          >
            <Plus size={16} />
            Add Field
          </button>
        </div>
      </div>
      
      <div className="p-4 border-b border-gray-200 bg-white">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search fields..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-2">
          {filteredPaths.map((path) => (
            <div key={path} className="flex items-center gap-2">
              <div className="flex-1">
                <DraggableField 
                  field={flattenedData[path]} 
                  path={path} 
                  onUpdate={handleUpdateField}
                />
              </div>
              <button
                onClick={() => handleDeleteField(path)}
                className="p-2 hover:bg-gray-200 rounded"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SourcePanel;
