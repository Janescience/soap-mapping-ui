import React, { useState, useEffect, useRef } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { Save, Edit2, X as XIcon, Play } from 'lucide-react';
import ProductTabs from './components/ProductTabs';
import SourcePanel from './components/SourcePanel';
import DestinationPanel from './components/DestinationPanel';
import FunctionEditor from './components/FunctionEditor';
import MappingListView from './components/MappingListView';
import ConfirmModal from './components/ConfirmModal';
import SoapResultModal from './components/SoapResultModal';
import { parseWSDL, parseXMLStructure } from './services/wsdlParser';
import { getAllProducts, getProductMapping, saveProductMapping, renameProduct, executeSoap } from './services/apiService';

function App() {
  const [products, setProducts] = useState([]);
  const [activeProductId, setActiveProductId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editingMapping, setEditingMapping] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);
  // Each product has its own view mode state
  const [productViewModes, setProductViewModes] = useState({}); // { productId: 'view' | 'edit' }

  // Track if there are unsaved changes
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // SOAP execution result modal
  const [showSoapResult, setShowSoapResult] = useState(false);
  const [soapResult, setSoapResult] = useState('');
  const [executingSOAP, setExecutingSOAP] = useState(false);

  // Store original data when entering EDIT mode
  const originalDataRef = useRef(null);

  const activeProduct = products.find((p) => p.id === activeProductId);

  // Get current view mode for active product (default to 'view')
  const currentViewMode = productViewModes[activeProductId] || 'view';

  // Function to set view mode for current product
  const setViewMode = (mode) => {
    setProductViewModes(prev => ({
      ...prev,
      [activeProductId]: mode
    }));

    // When entering EDIT mode, save original data
    if (mode === 'edit' && activeProduct) {
      originalDataRef.current = {
        wsdlUrl: activeProduct.wsdlUrl,
        sourceData: JSON.stringify(activeProduct.sourceData),
        structure: JSON.stringify(activeProduct.structure),
        mappings: JSON.stringify(activeProduct.mappings),
      };
      setHasUnsavedChanges(false);
    }

    // When exiting EDIT mode, clear tracking
    if (mode === 'view') {
      originalDataRef.current = null;
      setHasUnsavedChanges(false);
    }
  };

  // Load all products from API on mount
  useEffect(() => {
    const loadAllProducts = async () => {
      setInitialLoading(true);
      try {
        const productsFromAPI = await getAllProducts();

        if (productsFromAPI.length > 0) {
          // Convert API products to app format
          const formattedProducts = productsFromAPI.map((p, index) => ({
            id: index + 1,
            name: p.name,
            wsdlUrl: '',
            structure: [],
            sourceData: {},
            mappings: [],
            soapAuth: { userId: '', userPassword: '' },
          }));

          setProducts(formattedProducts);
          setActiveProductId(formattedProducts[0].id);
        } else {
          // No products in database, create default
          const defaultProduct = {
            id: 1,
            name: 'Product 1',
            wsdlUrl: '',
            structure: [],
            sourceData: {},
            mappings: [],
            soapAuth: { userId: '', userPassword: '' },
          };
          setProducts([defaultProduct]);
          setActiveProductId(1);
        }
      } catch (error) {
        console.error('Error loading products:', error);
        // On error, create default product
        const defaultProduct = {
          id: 1,
          name: 'Product 1',
          wsdlUrl: '',
          structure: [],
          sourceData: {},
          mappings: [],
          soapAuth: { userId: '', userPassword: '' },
        };
        setProducts([defaultProduct]);
        setActiveProductId(1);
      } finally {
        setInitialLoading(false);
      }
    };

    loadAllProducts();
  }, []); // Run only once on mount

  // Load product mapping from API when switching tabs
  useEffect(() => {
    const loadProductData = async () => {
      if (!activeProduct || initialLoading) return;

      setLoading(true);
      try {
        const data = await getProductMapping(activeProduct.name);

        if (data) {
          // Update product with data from API
          updateProduct(activeProductId, {
            wsdlUrl: data.wsdlUrl || '',
            sourceData: data.sourceData || {},
            structure: data.structure || [],
            mappings: data.mapping || [],
            soapAuth: data.soapAuth || { userId: '', userPassword: '' },
          });
        }
      } catch (error) {
        console.error('Error loading product data:', error);
        // Don't show alert - just keep empty state for new products
      } finally {
        setLoading(false);
      }
    };

    loadProductData();
  }, [activeProductId]); // Load when switching product tabs

  // Detect changes in EDIT mode
  useEffect(() => {
    if (currentViewMode === 'edit' && activeProduct && originalDataRef.current) {
      const currentData = {
        wsdlUrl: activeProduct.wsdlUrl,
        sourceData: JSON.stringify(activeProduct.sourceData),
        structure: JSON.stringify(activeProduct.structure),
        mappings: JSON.stringify(activeProduct.mappings),
      };

      const hasChanges =
        currentData.wsdlUrl !== originalDataRef.current.wsdlUrl ||
        currentData.sourceData !== originalDataRef.current.sourceData ||
        currentData.structure !== originalDataRef.current.structure ||
        currentData.mappings !== originalDataRef.current.mappings;

      setHasUnsavedChanges(hasChanges);
    }
  }, [activeProduct, currentViewMode]);

  // Prevent browser close/refresh if there are unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = ''; // Chrome requires returnValue to be set
        return ''; // Some browsers show this message
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const updateProduct = (id, updates) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
  };

  // Generic function to check unsaved changes before action
  const checkUnsavedChanges = (callback) => {
    if (hasUnsavedChanges) {
      setShowConfirmModal(true);
      // Store callback to execute after confirmation
      window.pendingAction = callback;
    } else {
      callback();
    }
  };

  const handleAddProduct = () => {
    checkUnsavedChanges(() => {
      const newId = Math.max(...products.map((p) => p.id)) + 1;
      const newProduct = {
        id: newId,
        name: `Product ${newId}`,
        wsdlUrl: '',
        structure: [],
        sourceData: {},
        mappings: [],
        soapAuth: { userId: '', userPassword: '' },
      };
      setProducts([...products, newProduct]);
      setActiveProductId(newId);
    });
  };

  const handleCopyProduct = (id) => {
    checkUnsavedChanges(() => {
      const productToCopy = products.find((p) => p.id === id);
      const newId = Math.max(...products.map((p) => p.id)) + 1;
      const newProduct = {
        ...productToCopy,
        id: newId,
        name: `${productToCopy.name} (Copy)`,
      };
      setProducts([...products, newProduct]);
      setActiveProductId(newId);
    });
  };

  const handleDeleteProduct = (id) => {
    checkUnsavedChanges(() => {
      if (products.length === 1) return;
      const newProducts = products.filter((p) => p.id !== id);
      setProducts(newProducts);
      if (activeProductId === id) {
        setActiveProductId(newProducts[0].id);
      }
    });
  };

  const handleRenameProduct = async (id, newName) => {
    checkUnsavedChanges(async () => {
      const product = products.find((p) => p.id === id);
      if (!product) return;

      const oldName = product.name;

      // Optimistically update UI first
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, name: newName } : p))
      );

      try {
        // Call API to rename in database
        await renameProduct(oldName, newName);
        console.log(`Product renamed from "${oldName}" to "${newName}"`);
      } catch (error) {
        console.error('Error renaming product:', error);
        // Revert on error
        setProducts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, name: oldName } : p))
        );
        alert('Error renaming product: ' + error.message);
      }
    });
  };

  const handleSyncWSDL = async () => {
    if (!activeProduct.wsdlUrl) {
      alert('Please enter a WSDL URL');
      return;
    }

    setLoading(true);
    try {
      const newStructure = await parseWSDL(activeProduct.wsdlUrl);

      // Merge with existing structure to preserve fields that mappings reference
      // This prevents mappings from breaking when syncing WSDL
      const existingStructure = activeProduct.structure || [];

      // Create a map of existing fields by path
      const existingFieldsMap = {};
      existingStructure.forEach(field => {
        existingFieldsMap[field.path] = field;
      });

      // Merge: Use new structure, but preserve any fields not in new structure
      // that are referenced by existing mappings
      const existingMappings = activeProduct.mappings || [];
      const mappedDestinationPaths = new Set(
        existingMappings.map(m => m.destination)
      );

      // Start with new structure
      const mergedStructure = [...newStructure];

      // Add old fields that are mapped but not in new structure
      existingStructure.forEach(oldField => {
        const existsInNew = newStructure.some(f => f.path === oldField.path);
        const isMapped = mappedDestinationPaths.has(oldField.path);

        if (!existsInNew && isMapped) {
          // Field was removed from WSDL but still has mappings - keep it
          console.log('Preserving mapped field not in new WSDL:', oldField.path);
          mergedStructure.push(oldField);
        }
      });

      updateProduct(activeProductId, { structure: mergedStructure });
    } catch (error) {
      alert('Error loading WSDL: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePasteXML = (xmlText) => {
    try {
      const newStructure = parseXMLStructure(xmlText);

      // Merge with existing structure (same logic as handleSyncWSDL)
      const existingStructure = activeProduct.structure || [];
      const existingMappings = activeProduct.mappings || [];
      const mappedDestinationPaths = new Set(
        existingMappings.map(m => m.destination)
      );

      // Start with new structure
      const mergedStructure = [...newStructure];

      // Add old fields that are mapped but not in new structure
      existingStructure.forEach(oldField => {
        const existsInNew = newStructure.some(f => f.path === oldField.path);
        const isMapped = mappedDestinationPaths.has(oldField.path);

        if (!existsInNew && isMapped) {
          console.log('Preserving mapped field not in pasted XML:', oldField.path);
          mergedStructure.push(oldField);
        }
      });

      updateProduct(activeProductId, { structure: mergedStructure });
    } catch (error) {
      alert('Error parsing XML: ' + error.message);
    }
  };

  const handleDrop = (sourceItem, destinationField) => {
    // Use functional update to get the latest state
    setProducts((prevProducts) => {
      const product = prevProducts.find((p) => p.id === activeProductId);
      if (!product) return prevProducts;

      const existingMapping = product.mappings.find(
        (m) => m.destination === destinationField.path
      );

      console.log('handleDrop - existingMapping:', existingMapping);
      console.log('handleDrop - sourceItem.path:', sourceItem.path);

      let updatedMappings;

      if (existingMapping) {
        // Update existing mapping - add source to sources array if not already there
        const currentSources = Array.isArray(existingMapping.source)
          ? existingMapping.source
          : [existingMapping.source];

        console.log('handleDrop - currentSources:', currentSources);

        // Check if this source already exists
        if (currentSources.includes(sourceItem.path)) {
          console.log('handleDrop - source already exists, skipping');
          return prevProducts; // No change needed
        }

        const newSources = [...currentSources, sourceItem.path];
        console.log('handleDrop - newSources:', newSources);

        updatedMappings = product.mappings.map((m) =>
          m.destination === destinationField.path
            ? { ...m, source: newSources }
            : m
        );
      } else {
        // Create new mapping with single source (as array for consistency)
        const newMapping = {
          source: [sourceItem.path],
          destination: destinationField.path,
          function: undefined,
        };
        console.log('handleDrop - newMapping:', newMapping);
        updatedMappings = [...product.mappings, newMapping];
      }

      console.log('handleDrop - updatedMappings:', updatedMappings);

      return prevProducts.map((p) =>
        p.id === activeProductId ? { ...p, mappings: updatedMappings } : p
      );
    });
  };

  const handleRemoveMapping = (mapping) => {
    const updatedMappings = activeProduct.mappings.filter(
      (m) => m.destination !== mapping.destination
    );
    updateProduct(activeProductId, { mappings: updatedMappings });
  };

  const handleRemoveSource = (mapping, sourceToRemove) => {
    const currentSources = Array.isArray(mapping.source)
      ? mapping.source
      : [mapping.source];

    const updatedSources = currentSources.filter(s => s !== sourceToRemove);

    if (updatedSources.length === 0) {
      // If no sources left, remove the entire mapping
      handleRemoveMapping(mapping);
    } else {
      // Update mapping with remaining sources
      const updatedMappings = activeProduct.mappings.map((m) =>
        m.destination === mapping.destination
          ? { ...m, source: updatedSources }
          : m
      );
      updateProduct(activeProductId, { mappings: updatedMappings });
    }
  };

  const handleDefaultValueChange = (destinationPath, defaultValue) => {
    setProducts((prevProducts) => {
      const product = prevProducts.find((p) => p.id === activeProductId);
      if (!product) return prevProducts;

      const existingMapping = product.mappings.find(
        (m) => m.destination === destinationPath
      );

      let updatedMappings;

      if (existingMapping) {
        // Update existing mapping
        updatedMappings = product.mappings.map((m) =>
          m.destination === destinationPath
            ? { ...m, defaultValue: defaultValue }
            : m
        );
      } else {
        // Create new mapping with only defaultValue (no source)
        const newMapping = {
          source: [],
          destination: destinationPath,
          function: undefined,
          defaultValue: defaultValue,
        };
        updatedMappings = [...product.mappings, newMapping];
      }

      return prevProducts.map((p) =>
        p.id === activeProductId ? { ...p, mappings: updatedMappings } : p
      );
    });
  };

  const handleEditFunction = (mapping) => {
    setEditingMapping(mapping);
  };

  const handleSaveFunction = (updatedMapping) => {
    const updatedMappings = activeProduct.mappings.map((m) =>
      m.destination === updatedMapping.destination ? updatedMapping : m
    );
    updateProduct(activeProductId, { mappings: updatedMappings });
    setEditingMapping(null);
  };

  const handleEditFromView = (mapping) => {
    // Switch to EDIT mode and open the function editor
    setViewMode('edit');
    setEditingMapping(mapping);
  };

  const handleCancelEdit = () => {
    // Check if there are unsaved changes
    if (hasUnsavedChanges) {
      setShowConfirmModal(true);
    } else {
      // No changes, just switch back to VIEW mode
      setViewMode('view');
    }
  };

  const handleConfirmCancel = () => {
    // Restore original data
    if (originalDataRef.current) {
      updateProduct(activeProductId, {
        wsdlUrl: originalDataRef.current.wsdlUrl,
        sourceData: JSON.parse(originalDataRef.current.sourceData),
        structure: JSON.parse(originalDataRef.current.structure),
        mappings: JSON.parse(originalDataRef.current.mappings),
      });
    }
    setShowConfirmModal(false);
    setViewMode('view');

    // Execute pending action if exists
    if (window.pendingAction) {
      window.pendingAction();
      window.pendingAction = null;
    }
  };

  const handleProductChange = (productId) => {
    checkUnsavedChanges(() => {
      setActiveProductId(productId);
    });
  };

  const handleSave = async () => {
    const output = {
      product: activeProduct.name,
      wsdlUrl: activeProduct.wsdlUrl,
      sourceData: activeProduct.sourceData,
      structure: activeProduct.structure,
      soapAuth: activeProduct.soapAuth || { userId: '', userPassword: '' },
      mapping: activeProduct.mappings.map((m) => ({
        source: m.source,
        destination: m.destination,
        ...(m.function && { function: m.function }),
        ...(m.defaultValue && { defaultValue: m.defaultValue }),
      })),
    };

    try {
      console.log('Saving mapping to API:', output);

      // Save to API
      await saveProductMapping(activeProduct.name, output);

      alert('Mapping saved successfully!');

      // After successful save, switch back to VIEW mode
      setViewMode('view');
    } catch (error) {
      console.error('Error saving mapping:', error);
      alert('Error saving mapping: ' + error.message);
    }
  };

  const handleExecuteSOAP = async () => {
    // Check if source data is available
    if (!activeProduct.sourceData || Object.keys(activeProduct.sourceData).length === 0) {
      alert('Please import JSON data in the Source panel first');
      return;
    }

    setExecutingSOAP(true);
    try {
      console.log('Executing SOAP with data:', activeProduct.sourceData);

      const result = await executeSoap(activeProduct.name, activeProduct.sourceData);

      console.log('SOAP execution result:', result);
      setSoapResult(result);
      setShowSoapResult(true);
    } catch (error) {
      console.error('Error executing SOAP:', error);
      alert('Error executing SOAP: ' + error.message);
    } finally {
      setExecutingSOAP(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mb-4"></div>
          <p className="text-gray-600">Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="h-screen flex flex-col bg-white">
        <div className="bg-black text-white px-6 py-4">
          <h1 className="text-xl font-semibold">SOAP Mapping UI</h1>
        </div>

        <ProductTabs
          products={products}
          activeProduct={activeProductId}
          onProductChange={handleProductChange}
          onAddProduct={handleAddProduct}
          onCopyProduct={handleCopyProduct}
          onDeleteProduct={handleDeleteProduct}
          onRenameProduct={handleRenameProduct}
          hasUnsavedChanges={hasUnsavedChanges}
        />

        {currentViewMode === 'view' ? (
          // VIEW MODE: Show mapping list (full screen)
          <div className="flex-1 overflow-hidden">
            <MappingListView
              mappings={activeProduct.mappings}
            />
          </div>
        ) : (
          // EDIT MODE: Show two panels
          <div className="flex-1 flex overflow-hidden">
            <div className="w-1/2 border-r border-gray-200">
              <SourcePanel
                sourceData={activeProduct.sourceData}
                onSourceDataChange={(data) =>
                  updateProduct(activeProductId, { sourceData: data })
                }
              />
            </div>

            <div className="w-1/2">
              <DestinationPanel
                wsdlUrl={activeProduct.wsdlUrl}
                onWsdlUrlChange={(url) =>
                  updateProduct(activeProductId, { wsdlUrl: url })
                }
                soapAuth={activeProduct.soapAuth || { userId: '', userPassword: '' }}
                onSoapAuthChange={(auth) =>
                  updateProduct(activeProductId, { soapAuth: auth })
                }
                onSync={handleSyncWSDL}
                structure={activeProduct.structure}
                loading={loading}
                mappings={activeProduct.mappings}
                onDrop={handleDrop}
                onRemoveMapping={handleRemoveMapping}
                onEditFunction={handleEditFunction}
                onPasteXML={handlePasteXML}
                onRemoveSource={handleRemoveSource}
                onDefaultValueChange={handleDefaultValueChange}
              />
            </div>
          </div>
        )}

        <div className="border-t border-gray-200 px-6 py-4 bg-white flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-600">
              {activeProduct.mappings.length} mapping(s) configured
            </div>
            <button
              onClick={handleExecuteSOAP}
              disabled={executingSOAP}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              title="Execute SOAP request with source data"
            >
              {executingSOAP ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  <span>Executing...</span>
                </>
              ) : (
                <>
                  <Play size={16} />
                  <span>Execute SOAP</span>
                </>
              )}
            </button>
          </div>
          <div className="flex gap-2">
            {currentViewMode === 'view' ? (
              <button
                onClick={() => setViewMode('edit')}
                className="flex items-center gap-2 px-6 py-2 bg-black text-white rounded hover:bg-gray-800"
              >
                <Edit2 size={16} />
                Edit
              </button>
            ) : (
              <>
                <button
                  onClick={handleCancelEdit}
                  className="flex items-center gap-2 px-6 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
                >
                  <XIcon size={16} />
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 px-6 py-2 bg-black text-white rounded hover:bg-gray-800"
                >
                  <Save size={16} />
                  Save
                </button>
              </>
            )}
          </div>
        </div>

        {editingMapping && (
          <FunctionEditor
            mapping={editingMapping}
            onSave={handleSaveFunction}
            onClose={() => setEditingMapping(null)}
          />
        )}

        <ConfirmModal
          isOpen={showConfirmModal}
          onConfirm={handleConfirmCancel}
          onCancel={() => setShowConfirmModal(false)}
          title="คุณมีการแก้ไขที่ยังไม่ได้บันทึก"
          message="คุณต้องการออกโดยไม่บันทึกการแก้ไขใช่หรือไม่? การเปลี่ยนแปลงทั้งหมดจะถูกยกเลิก"
        />

        <SoapResultModal
          isOpen={showSoapResult}
          onClose={() => setShowSoapResult(false)}
          result={soapResult}
          productName={activeProduct?.name}
        />
      </div>
    </DndProvider>
  );
}

export default App;
