import { X as XIcon, Copy, CheckCircle } from 'lucide-react';
import { useState } from 'react';

const SoapResultModal = ({ isOpen, onClose, result, productName }) => {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState('response'); // 'request' or 'response'

  if (!isOpen) return null;

  // Parse the combined XML result
  const parsedResult = parseExecutionResult(result);

  const handleCopy = (content) => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const currentContent = activeTab === 'request'
    ? parsedResult.request
    : parsedResult.response;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                SOAP Execution Result
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Product: <span className="font-medium">{productName}</span>
                {parsedResult.endpoint && (
                  <span className="ml-3">
                    Endpoint: <span className="font-medium text-blue-600">{parsedResult.endpoint}</span>
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(currentContent)}
                className="flex items-center gap-2 px-3 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                title="Copy current tab content"
              >
                {copied ? (
                  <>
                    <CheckCircle size={16} className="text-green-600" />
                    <span className="text-sm">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={16} />
                    <span className="text-sm">Copy</span>
                  </>
                )}
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded transition-colors"
              >
                <XIcon size={20} />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 border-b border-gray-200">
            <button
              onClick={() => setActiveTab('request')}
              className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 ${
                activeTab === 'request'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Request XML
            </button>
            <button
              onClick={() => setActiveTab('response')}
              className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 ${
                activeTab === 'response'
                  ? 'border-green-600 text-green-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Response XML
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4">
          <pre className="bg-gray-50 p-4 rounded border border-gray-200 text-xs font-mono overflow-x-auto whitespace-pre-wrap">
            {currentContent}
          </pre>
        </div>

        <div className="p-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// Parse the combined XML result from backend
const parseExecutionResult = (xmlString) => {
  if (!xmlString) {
    return { endpoint: '', request: '', response: '' };
  }

  try {
    // Extract endpoint
    const endpointMatch = xmlString.match(/<Endpoint>(.*?)<\/Endpoint>/s);
    const endpoint = endpointMatch ? endpointMatch[1] : '';

    // Extract request CDATA
    const requestMatch = xmlString.match(/<Request><!\[CDATA\[(.*?)\]\]><\/Request>/s);
    const request = requestMatch ? requestMatch[1].trim() : '';

    // Extract response CDATA
    const responseMatch = xmlString.match(/<Response><!\[CDATA\[(.*?)\]\]><\/Response>/s);
    const response = responseMatch ? responseMatch[1].trim() : '';

    return {
      endpoint: endpoint,
      request: request || 'No request data available',
      response: response || 'No response data available'
    };
  } catch (e) {
    console.error('Error parsing execution result:', e);
    return {
      endpoint: '',
      request: 'Error parsing request',
      response: xmlString
    };
  }
};

export default SoapResultModal;
