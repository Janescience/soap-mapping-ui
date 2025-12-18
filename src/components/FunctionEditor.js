import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

const FUNCTION_TYPES = {
  NONE: { label: 'None', template: '' },
  CONDITION_VALUE: {
    label: 'Condition: Value Mapping',
    template: 'CONDITION:source:VALUE1:RESULT1:RESULT2',
    description: 'Map source value to different output. Example: CONDITION:source:MALE:M:F',
    fields: [
      { name: 'sourceValue', label: 'Source Value', placeholder: 'MALE' },
      { name: 'trueResult', label: 'If Match', placeholder: 'M' },
      { name: 'falseResult', label: 'If Not Match', placeholder: 'F' },
    ],
  },
  CONDITION_MULTIPLE: {
    label: 'Condition: Multiple Values',
    template: 'CONDITION_MULTIPLE:source:VALUE1:RESULT1:VALUE2:RESULT2:DEFAULT',
    description: 'Map multiple values (case-sensitive). Example: MALE→M, FEMALE→F, others→? Format: VALUE1:RESULT1:VALUE2:RESULT2:...:DEFAULT',
    fields: [
      { name: 'mappings', label: 'Value Mappings (VALUE:RESULT pairs, separated by colon)', placeholder: 'MALE:M:FEMALE:F' },
      { name: 'defaultResult', label: 'Default Result (if no match)', placeholder: '?' },
    ],
  },
  CONDITION_MULTIPLE_IGNORECASE: {
    label: 'Condition: Multiple Values (Ignore Case)',
    template: 'CONDITION_MULTIPLE_IGNORECASE:source:VALUE1:RESULT1:VALUE2:RESULT2:DEFAULT',
    description: 'Map multiple values (case-insensitive). Example: male/MALE/Male→M, female→F, others→?',
    fields: [
      { name: 'mappings', label: 'Value Mappings (VALUE:RESULT pairs, separated by colon)', placeholder: 'male:M:female:F' },
      { name: 'defaultResult', label: 'Default Result (if no match)', placeholder: '?' },
    ],
  },
  CONDITION_NOTEMPTY: {
    label: 'Condition: Not Empty',
    template: 'CONDITION:source:NOTEMPTY',
    description: 'Only use value if source is not empty',
    fields: [],
  },
  CONDITION_EMPTY: {
    label: 'Condition: Is Empty',
    template: 'CONDITION:source:EMPTY',
    description: 'Only use value if source is empty',
    fields: [],
  },
  DATE_FORMAT: {
    label: 'Date Format Conversion',
    template: 'DATE:source:FROM_FORMAT:TO_FORMAT',
    description: 'Convert date format. Example: DATE:source:YYYY-MM-DD:CCYYMMDD',
    fields: [
      { name: 'fromFormat', label: 'From Format', placeholder: 'YYYY-MM-DD' },
      { name: 'toFormat', label: 'To Format', placeholder: 'CCYYMMDD' },
    ],
  },
  NUMBER_FORMAT: {
    label: 'Number Format',
    template: 'NUMBER:source:DECIMAL_PLACES',
    description: 'Format number with specific decimal places',
    fields: [
      { name: 'decimals', label: 'Decimal Places', placeholder: '2' },
    ],
  },
  STRING_UPPER: {
    label: 'Uppercase',
    template: 'UPPER:source',
    description: 'Convert string to uppercase',
    fields: [],
  },
  STRING_LOWER: {
    label: 'Lowercase',
    template: 'LOWER:source',
    description: 'Convert string to lowercase',
    fields: [],
  },
  STRING_TRIM: {
    label: 'Trim',
    template: 'TRIM:source',
    description: 'Remove leading and trailing whitespace',
    fields: [],
  },
  STRING_SUBSTRING: {
    label: 'Substring',
    template: 'SUBSTRING:source:START:LENGTH',
    description: 'Extract substring from position',
    fields: [
      { name: 'start', label: 'Start Position', placeholder: '0' },
      { name: 'length', label: 'Length', placeholder: '10' },
    ],
  },
  CONFIG: {
    label: 'Config',
    template: 'CONFIG:source:KEY',
    description: 'Get value map from config key',
    fields: [
      { name: 'key', label: 'Key for find config', placeholder: '0' }
    ],
  },
  DEFAULT_VALUE: {
    label: 'Default Value',
    template: 'DEFAULT:source:DEFAULT_VALUE',
    description: 'Use default value if source is empty',
    fields: [
      { name: 'defaultValue', label: 'Default Value', placeholder: 'N/A' },
    ],
  },
  CONCAT: {
    label: 'Concatenate',
    template: 'CONCAT:source:SEPARATOR:FIELDS',
    description: 'Combine multiple fields with separator',
    fields: [
      { name: 'separator', label: 'Separator', placeholder: ' ' },
      { name: 'fields', label: 'Additional Fields (comma-separated)', placeholder: 'field1,field2' },
    ],
  },
  CONCAT_NOTEMPTY_SUBSTRING: {
    label: 'Concat Non-Empty + Substring',
    template: 'CONCAT_NOTEMPTY_SUBSTRING:source:SEPARATOR:FIELDS:START:LENGTH',
    description: 'Combine non-empty fields with separator, then substring. Example: field1,field2,field3 → "value1 value2 value3" → substring(0, 30)',
    fields: [
      { name: 'separator', label: 'Separator', placeholder: ' ' },
      { name: 'fields', label: 'Additional Fields (comma-separated)', placeholder: 'field1,field2,field3,field4' },
      { name: 'start', label: 'Substring Start', placeholder: '0' },
      { name: 'length', label: 'Substring Length', placeholder: '30' },
    ],
  },
  SPLIT_LINE: {
    label: 'Split Line by Length',
    template: 'SPLIT_LINE:source:LINE_NUMBER:LINE_LENGTH',
    description: 'Split text into lines of fixed length. LINE_NUMBER: 1=first line, 2=second line, etc. Example: 120 chars → Line1(60), Line2(60)',
    fields: [
      { name: 'lineNumber', label: 'Line Number (1, 2, 3...)', placeholder: '1' },
      { name: 'lineLength', label: 'Length per Line', placeholder: '60' },
    ],
  },
  CONDITION_CHECK: {
    label: 'Conditional Processing',
    template: 'CONDITION_CHECK:source:CHECK_FIELD:CHECK_VALUE:NESTED_FUNCTION',
    description: 'Process source ONLY if CHECK_FIELD equals CHECK_VALUE. Example: Process firstName only if ownerType=C',
    fields: [
      { name: 'checkField', label: 'Field to Check (JSON path)', placeholder: 'payer.ownerType' },
      { name: 'checkValue', label: 'Expected Value', placeholder: 'C' },
      { name: 'nestedFunction', label: 'Function to Apply (if match)', placeholder: 'SPLIT_LINE:source:1:60' },
    ],
  },
};

const FunctionEditor = ({ mapping, onSave, onClose }) => {
  const [functionType, setFunctionType] = useState('NONE');
  const [functionParams, setFunctionParams] = useState({});
  const [customFunction, setCustomFunction] = useState('');

  useEffect(() => {
    if (mapping?.function) {
      const func = mapping.function;
      const matched = Object.entries(FUNCTION_TYPES).find(([key, config]) => {
        if (key === 'NONE') return false;
        return func.startsWith(key.replace(/_/g, ':').split(':')[0]);
      });

      if (matched) {
        const [key] = matched;
        setFunctionType(key);
        parseFunctionParams(func, key);
      } else {
        setCustomFunction(func);
      }
    }
  }, [mapping]);

  const parseFunctionParams = (funcString, type) => {
    const parts = funcString.split(':');
    const config = FUNCTION_TYPES[type];
    const params = {};

    if (config.fields) {
      config.fields.forEach((field, idx) => {
        params[field.name] = parts[idx + 2] || '';
      });
    }

    setFunctionParams(params);
  };

  const buildFunctionString = () => {
    if (functionType === 'NONE') return '';

    const config = FUNCTION_TYPES[functionType];
    let func = config.template.split(':')[0] + ':source';

    if (config.fields && config.fields.length > 0) {
      config.fields.forEach(field => {
        const value = functionParams[field.name] || '';
        func += ':' + value;
      });
    }

    return func;
  };

  const handleSave = () => {
    const functionString = customFunction || buildFunctionString();
    onSave({
      ...mapping,
      function: functionString || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold">Edit Function / Transformation</h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <div className="text-sm font-medium mb-2">Mapping</div>
            <div className="p-3 bg-gray-50 rounded text-sm">
              <div className="flex items-center gap-2">
                <span className="font-medium">{mapping?.source}</span>
                <span>→</span>
                <span className="font-medium">{mapping?.destination}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Function Type
            </label>
            <select
              value={functionType}
              onChange={(e) => {
                setFunctionType(e.target.value);
                setFunctionParams({});
                setCustomFunction('');
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
            >
              {Object.entries(FUNCTION_TYPES).map(([key, config]) => (
                <option key={key} value={key}>
                  {config.label}
                </option>
              ))}
            </select>
            {FUNCTION_TYPES[functionType].description && (
              <p className="text-xs text-gray-500 mt-1">
                {FUNCTION_TYPES[functionType].description}
              </p>
            )}
          </div>

          {functionType !== 'NONE' && FUNCTION_TYPES[functionType].fields && (
            <div className="space-y-3">
              {FUNCTION_TYPES[functionType].fields.map((field) => (
                <div key={field.name}>
                  <label className="block text-sm font-medium mb-1">
                    {field.label}
                  </label>
                  <input
                    type="text"
                    placeholder={field.placeholder}
                    value={functionParams[field.name] || ''}
                    onChange={(e) =>
                      setFunctionParams({
                        ...functionParams,
                        [field.name]: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                  />
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">
              Custom Function (Advanced)
            </label>
            <input
              type="text"
              placeholder="Enter custom function string"
              value={customFunction}
              onChange={(e) => {
                setCustomFunction(e.target.value);
                setFunctionType('NONE');
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm font-mono"
            />
            <p className="text-xs text-gray-500 mt-1">
              Override with custom function string if needed
            </p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded p-3">
            <div className="text-xs font-medium text-blue-800 mb-1">
              Generated Function:
            </div>
            <code className="text-xs text-blue-900 break-all">
              {customFunction || buildFunctionString() || 'None'}
            </code>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-sm bg-black text-white rounded hover:bg-gray-800"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default FunctionEditor;
