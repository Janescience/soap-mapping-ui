import React, { useState } from 'react';
import { Plus, X, Copy, Edit2 } from 'lucide-react';

const ProductTabs = ({ products, activeProduct, onProductChange, onAddProduct, onCopyProduct, onDeleteProduct, onRenameProduct, hasUnsavedChanges }) => {
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');

  const handleStartEdit = (product, e) => {
    e.stopPropagation();
    setEditingId(product.id);
    setEditingName(product.name);
  };

  const handleSaveEdit = (productId) => {
    if (editingName.trim()) {
      onRenameProduct(productId, editingName.trim());
    }
    setEditingId(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingName('');
  };

  const handleKeyDown = (e, productId) => {
    if (e.key === 'Enter') {
      handleSaveEdit(productId);
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  return (
    <div className="flex items-center gap-1 bg-white border-b border-gray-200 px-4">
      {products.map((product) => (
        <div
          key={product.id}
          className={`
            flex items-center gap-2 px-4 py-3 border-b-2 transition-colors
            ${activeProduct === product.id
              ? 'border-black bg-gray-50'
              : 'border-transparent hover:bg-gray-50'
            }
          `}
        >
          {editingId === product.id ? (
            <input
              type="text"
              value={editingName}
              onChange={(e) => setEditingName(e.target.value)}
              onBlur={() => handleSaveEdit(product.id)}
              onKeyDown={(e) => handleKeyDown(e, product.id)}
              className="px-2 py-1 text-sm border border-gray-300 rounded"
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div className="flex items-center gap-2">
              <span
                onClick={() => onProductChange(product.id)}
                className="font-medium text-sm cursor-pointer"
              >
                {product.name}
              </span>
              {activeProduct === product.id && hasUnsavedChanges && (
                <span
                  className="flex h-2 w-2"
                  title="Unsaved changes"
                >
                  <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-orange-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                </span>
              )}
            </div>
          )}
          <div className="flex items-center gap-1">
            {editingId !== product.id && (
              <button
                onClick={(e) => handleStartEdit(product, e)}
                className="p-1 hover:bg-gray-200 rounded"
                title="Rename product"
              >
                <Edit2 size={14} />
              </button>
            )}
            <button
              onClick={() => onCopyProduct(product.id)}
              className="p-1 hover:bg-gray-200 rounded"
              title="Copy product"
            >
              <Copy size={14} />
            </button>
            {products.length > 1 && (
              <button
                onClick={() => onDeleteProduct(product.id)}
                className="p-1 hover:bg-gray-200 rounded"
                title="Delete product"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      ))}
      <button
        onClick={onAddProduct}
        className="flex items-center gap-2 px-4 py-3 text-sm hover:bg-gray-50 transition-colors"
      >
        <Plus size={16} />
        New Product
      </button>
    </div>
  );
};

export default ProductTabs;
